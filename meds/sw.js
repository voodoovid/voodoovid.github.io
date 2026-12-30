// Network first and always checked with the server, so updates arrive at once. The saved copy opens the app
// offline, or when the network takes over 4 seconds.
const C='dose-v1.1.1',F=['./','manifest.webmanifest','icon.png','../lib/update.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('dose-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
  const saved=()=>caches.match(q,{ignoreSearch:true}),net=fetch(q.url,{cache:u.searchParams.has('t')?'no-store':'no-cache'});
  if(q.mode!=='navigate')return e.respondWith(u.searchParams.has('t')?net:net.catch(async()=>await saved()||Response.error()));
  e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,4e3))]).catch(async()=>await saved()||net))});
