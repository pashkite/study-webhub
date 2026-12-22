/**
 * Capacitor 네이티브 브릿지 래퍼.
 * 웹 환경에서는 안전하게 no-op으로 동작하며, 추후 Capacitor 패키징 시
 * @capacitor/haptics, @capacitor/local-notifications 등을 이 파일 내부에만 연결합니다.
 */

interface CapacitorGlobal {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
}

export function isNativePlatform(): boolean {
  const cap = (globalThis as unknown as CapacitorGlobal).Capacitor;
  if (typeof cap?.isNativePlatform === 'function') {
    return cap.isNativePlatform();
  }
  return false;
}

export function getRuntimePlatform(): 'web' | 'android' | 'ios' {
  const cap = (globalThis as unknown as CapacitorGlobal).Capacitor;
  const platform = typeof cap?.getPlatform === 'function' ? cap.getPlatform() : 'web';
  if (platform === 'android' || platform === 'ios') return platform;
  return 'web';
}

export type HapticStyle = 'light' | 'medium' | 'success';

/**
 * 햅틱 피드백 훅 (추후 Capacitor Haptics.impact 연동 자리)
 */
export async function triggerHaptic(style: HapticStyle = 'light'): Promise<void> {
  if (!isNativePlatform()) {
    // Web fallback: subtle vibration if available, otherwise silent no-op
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && typeof nav.vibrate === 'function') {
      nav.vibrate(style === 'success' ? [12, 24, 12] : style === 'medium' ? 16 : 8);
    }
    return;
  }
  // TODO(capacitor): await Haptics.impact({ style: ... })
}

export interface StudyReminderOptions {
  title: string;
  body: string;
  hour: number;
  minute: number;
}

/**
 * 로컬 학습 리마인더 알림 훅 (추후 Capacitor LocalNotifications 연동 자리)
 */
export async function scheduleStudyReminder(
  _options: StudyReminderOptions
): Promise<{ scheduled: boolean; platform: 'web' | 'android' | 'ios' }> {
  const platform = getRuntimePlatform();
  if (!isNativePlatform()) {
    return { scheduled: false, platform };
  }
  // TODO(capacitor): await LocalNotifications.schedule({ ... })
  return { scheduled: true, platform };
}
