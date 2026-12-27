/* Travel Template 서비스 워커 — 설치형 앱(PWA/TWA) 요건 + 오프라인 첫 화면용.
   원칙: 새 버전이 바로 보이도록 같은 출처 요청은 "네트워크 먼저", 실패할 때만 캐시.
   Firebase·구글 폰트 등 다른 출처 요청은 건드리지 않는다(로그인·동기화에 끼어들지 않게).
   앱 셸을 바꿔 배포할 때 CACHE 이름의 날짜를 올리면 옛 캐시가 지워진다. */
const CACHE = 'tt-shell-2026-12-27i';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'pixelroom-logo.js',
  'sky/words.js', 'sky/cities.js', 'sky/stories.js', 'sky/kuri.js', 'sky/faces.js', 'sky/kuri-talk.js', 'sky/city.js', 'sky/store.js', 'sky/album.js', 'sky/trip.js', 'sky/trip-tabs.js', 'sky/dates.js', 'sky/settle.js', 'sky/trip-windows.js', 'sky/asks.js', 'sky/trip.css', 'sky/ad.js', 'sky/daily.js', 'sky/items.js', 'sky/loop.js', 'sky/winging.js', 'sky/sky.js', 'sky/sky.css', 'sky/clouds.webp'];
// 도시 하늘과 풍경 그림은 바뀌지 않는다 — 한 번 받은 것은 다시 받지 않는다(그림을 고치면 이 이름의 숫자를 올린다).
const PICS = 'tt-pics-2';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^tt-(shell|pics)-/.test(k) && k !== CACHE && k !== PICS).map((k) => caches.delete(k))))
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
  if (/^sky\/(city|st|wide|item)\/[a-z0-9-]+\.webp$/.test(rel)) {
    e.respondWith(caches.open(PICS).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) c.put(req, res.clone());
      return res;
    }))));
    return;
  }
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
