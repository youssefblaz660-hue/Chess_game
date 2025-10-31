const CACHE_NAME = 'chess-offline-v1';
const FILES = [
  '/',
  '/index.html',
  '/style.css',
  '/main.js',
  '/sounds/move.mp3',
  '/sounds/capture.mp3',
  '/sounds/gameover.mp3',
  '/vendor/chess.min.js'
];

self.addEventListener('install', (e)=> {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (e)=> {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e)=> {
  e.respondWith(
    caches.match(e.request).then(resp => resp || fetch(e.request).then(r => {
      return caches.open(CACHE_NAME).then(cache => { cache.put(e.request, r.clone()); return r; });
    })).catch(()=> caches.match('/index.html'))
  );
});
