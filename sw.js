// 競輪AI KAI-X Service Worker (Ver.10.7 Tactical Kelly / 統合B型・順延対応)
const CACHE_NAME = 'kaix-cache-v10.7-b4';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// インストール時：基本ファイルを事前キャッシュし即座に待機解除
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

// 有効化時：旧バージョンのキャッシュ（v10.7-b3以前）をすべて削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 通信時：GASプロキシ等の外部通信は完全スルー、自サイトはネットワーク優先（最新コード優先）
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // GASプロキシ経由のKドリームス・AI指数サイト取得はキャッシュせず素通し
  if (url.origin !== self.location.origin) {
    return;
  }

  // 自サイト内ファイルは常に最新を取得し、オフライン時のみキャッシュを返す
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
