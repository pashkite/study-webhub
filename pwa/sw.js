/* 빌드할 때 vite.config.ts가 __VERSION__과 __PRECACHE__를 채웁니다. */
const APP_CACHE = 'study-webhub-app-__VERSION__';
const FONT_CACHE = 'study-webhub-fonts';
const PRECACHE = __PRECACHE__;
const APP_SHELL = '/index.html';
/** 파일 내용은 요청 헤더와 상관없이 같으므로, Vary 헤더 때문에 저장본을 놓치지 않게 합니다. */
const MATCH_OPTIONS = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) =>
        cache.addAll(
          PRECACHE.map((url) => new Request(url, { cache: 'reload' }))
        )
      )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith('study-webhub-app-') && key !== APP_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function openPage(request) {
  const cache = await caches.open(APP_CACHE);
  return (await cache.match(APP_SHELL, MATCH_OPTIONS)) ?? fetch(request);
}

/** 파일 이름에 내용 해시가 들어 있어 한 번 받은 파일은 다시 받지 않아도 됩니다. */
async function openAsset(request, cacheOnFetch) {
  const cache = await caches.open(cacheOnFetch ? FONT_CACHE : APP_CACHE);
  const cached = await cache.match(request, MATCH_OPTIONS);
  if (cached) return cached;
  const response = await fetch(request);
  if (cacheOnFetch && response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      /* Font caching is optional. */
    }
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // 로그인과 동기화 요청(다른 주소)은 건드리지 않습니다.
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (/^\/(auth|rest|storage|functions)\//.test(url.pathname)) return;
  if (url.pathname.startsWith('/rights/') && PRECACHE.includes(url.pathname)) {
    event.respondWith(openAsset(request, false));
  } else if (request.mode === 'navigate') {
    event.respondWith(openPage(request));
  } else if (url.pathname.startsWith('/assets/')) {
    if (url.pathname.startsWith('/assets/lookup-')) {
      event.respondWith(new Response(null, { status: 410 }));
      return;
    }
    event.respondWith(openAsset(request, url.pathname.endsWith('.woff2')));
  } else if (PRECACHE.includes(url.pathname)) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request, MATCH_OPTIONS))
    );
  }
});
