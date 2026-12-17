'use strict';
// Deliberately cache only the versioned app shell and factual stop catalogue.
// Never intercept Yandex, GTFS route geometry, audio or photos until their rights are confirmed.
const CACHE_PREFIX = '343e-shell-';
const CACHE = CACHE_PREFIX + 'v42';
const SCOPE = self.registration.scope;
const url = path => new URL(path, SCOPE).href;
const SHELL = ['./index.html','./css/app.css?v=42','./js/theme.js?v=42','./js/stops.js?v=42','./js/app.js?v=42','./js/pwa.js?v=42','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./privacy.html','./terms.html'];
const ALLOWED = new Set(SHELL.map(url));
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL.map(path => new Request(url(path), {cache:'reload'})))));
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || !req.url.startsWith(SCOPE) || req.headers.has('range')) return;
    const target = new URL(req.url);
    const root = new URL(SCOPE);
    const isHome = req.mode === 'navigate' && (target.pathname === root.pathname || target.pathname === new URL('index.html', SCOPE).pathname);
    if (!isHome && !ALLOWED.has(req.url)) return;
    const key = isHome ? url('./index.html') : req.url;
    // Prefer the live version online; a rollback or new release must not be hidden by old HTML.
    // Versioned asset URLs ensure an offline fallback never mixes scripts from different releases.
    event.respondWith((async () => {
        try { return await fetch(req, { cache: 'no-cache' }); }
        catch (error) {
            const cached = await (await caches.open(CACHE)).match(key);
            if (cached) return cached;
            throw error;
        }
    })());
});
