// MONKE app helper: lets the Quest install MONKE as an app. Always loads the newest version from the web.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
