/* Travel Template 서비스 워커 — 설치형 앱(PWA/TWA) 요건 + 오프라인 첫 화면용.
   원칙: 새 버전이 바로 보이도록 같은 출처 요청은 "네트워크 먼저", 실패할 때만 캐시.
   Firebase·구글 폰트 등 다른 출처 요청은 건드리지 않는다(로그인·동기화에 끼어들지 않게).
   앱 셸을 바꿔 배포할 때 CACHE 이름의 날짜를 올리면 옛 캐시가 지워진다. */
const CACHE = 'tt-shell-2026-12-25';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'pixelroom-logo.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tt-shell-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;
  const rel = url.pathname.slice(scopePath.length);
  // 앱 화면(루트·index.html)만 앱 셸로 취급 — 가이드 등 다른 페이지는 캐시하지 않는다.
  const isApp = req.mode === 'navigate' && (rel === '' || rel === 'index.html');
  const isShellAsset = SHELL.includes(rel) || rel.startsWith('icons/');
  if (!isApp && !isShellAsset) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(isApp ? 'index.html' : req, copy));
        }
        return res;
      })
      .catch(() => caches.match(isApp ? 'index.html' : req).then((hit) => hit || Response.error()))
  );
});
