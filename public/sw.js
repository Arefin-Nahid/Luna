// Minimal service worker: lets browsers treat Luna as an installable app.
// It does not cache anything, so users always receive the latest deployed version.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => e.respondWith(fetch(e.request)))
