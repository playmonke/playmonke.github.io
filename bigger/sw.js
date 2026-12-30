// bigger app helper: lets the Quest install bigger as an app. Uses the newest version from the web, and the saved copy if the internet is out.
const C='bigger-app-1',SELF=new URL('./',self.location).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','fonts.css','three.min.js','peerjs.min.js','icon-192.png','manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET'||!r.url.startsWith(SELF))return;
  e.respondWith(fetch(r).then(a=>{if(a.ok&&!new URL(r.url).search){const k=a.clone();caches.open(C).then(c=>c.put(r,k)).catch(()=>{})}return a}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||Response.error())))});
