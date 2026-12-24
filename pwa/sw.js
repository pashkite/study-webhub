/* 빌드할 때 vite.config.ts가 __VERSION__과 __PRECACHE__를 채웁니다. */
const APP_CACHE = 'study-webhub-app-__VERSION__';
const FONT_CACHE = 'study-webhub-fonts';
const PRECACHE = __PRECACHE__;
const APP_SHELL = '/index.html';
/** 연결이 느리면 이 시간 뒤에 저장된 화면을 먼저 보여줍니다. */
const NAVIGATION_TIMEOUT_MS = 4000;
/** 파일 내용은 요청 헤더와 상관없이 같으므로, Vary 헤더 때문에 저장본을 놓치지 않게 합니다. */
const MATCH_OPTIONS = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) =>
        cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('study-webhub-app-') && key !== APP_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/** 항상 최신 버전을 먼저 받고, 오프라인이거나 느리면 저장된 앱을 엽니다. */
async function openPage(request) {
  const fallback = () => caches.match(APP_SHELL, MATCH_OPTIONS);
  const network = fetch(request).then((response) =>
    response.status >= 500 ? Promise.reject(new Error('server error')) : response
  );
  const timeout = new Promise((resolve) => {
    setTimeout(() => fallback().then((page) => page && resolve(page)), NAVIGATION_TIMEOUT_MS);
  });
  try {
    return await Promise.race([network, timeout]);
  } catch {
    return (await fallback()) ?? Response.error();
  }
}

/** 파일 이름에 내용 해시가 들어 있어 한 번 받은 파일은 다시 받지 않아도 됩니다. */
async function openAsset(request, isFont) {
  const cached = await caches.match(request, MATCH_OPTIONS);
  if (cached) return cached;
  const response = await fetch(request);
  if (isFont && response.ok) {
    const cache = await caches.open(FONT_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // 로그인과 동기화 요청(다른 주소)은 건드리지 않습니다.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(openPage(request));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(openAsset(request, url.pathname.endsWith('.woff2')));
  } else if (PRECACHE.includes(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match(request, MATCH_OPTIONS)));
  }
});
