/** 앱 설치(PWA)와 오프라인 실행 준비 */

/** Chrome 계열 브라우저가 설치할 수 있을 때 보내는 이벤트. 표준 타입에 없어 직접 정의합니다. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallState =
  /** 이미 앱으로 실행 중 */
  | 'installed'
  /** 버튼으로 바로 설치 가능 */
  | 'available'
  /** iPhone·iPad: 공유 메뉴에서 직접 추가해야 함 */
  | 'ios'
  /** 브라우저 메뉴에서 직접 설치해야 하거나 지원하지 않음 */
  | 'manual';

let promptEvent: BeforeInstallPromptEvent | null = null;
let justInstalled = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// 이벤트가 화면보다 먼저 올 수 있어 모듈을 읽을 때 바로 등록합니다.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  promptEvent = event as BeforeInstallPromptEvent;
  notify();
});
window.addEventListener('appinstalled', () => {
  promptEvent = null;
  justInstalled = true;
  notify();
});

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    // iPadOS는 Mac으로 표시되므로 터치 지원으로 구분합니다.
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
  );
}

export function getInstallState(): InstallState {
  if (justInstalled || isStandalone()) return 'installed';
  if (promptEvent) return 'available';
  return isIos() ? 'ios' : 'manual';
}

export function subscribeInstallState(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function promptInstall(): Promise<void> {
  const event = promptEvent;
  if (!event) return;
  // 한 번 사용한 이벤트는 다시 쓸 수 없습니다.
  promptEvent = null;
  await event.prompt();
  notify();
}

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        const notifyUpdate = () => {
          document.documentElement.dataset.updateReady = 'true';
          window.dispatchEvent(new Event('update-ready'));
        };
        if (reg.waiting) notifyUpdate();
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          worker?.addEventListener('statechange', () => {
            if (
              worker.state === 'installed' &&
              navigator.serviceWorker.controller
            )
              notifyUpdate();
          });
        });
      })
      .catch(() => {
        // 오프라인 실행만 안 될 뿐 사이트는 그대로 사용할 수 있습니다.
      });
  });
}
