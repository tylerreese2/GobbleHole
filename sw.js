// Offline support.
// The game page itself is fetched fresh whenever there's internet, so updates show up the first time the app opens;
// the saved copy is only used when offline (or if the network takes too long).
// Icons and other files: show the saved copy instantly and refresh it quietly in the background.
const C='gobble-hole-v2';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url),page=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('/index.html');
  if(page){
    e.respondWith(caches.open(C).then(async c=>{
      const net=fetch(req,{cache:'no-store'}).then(r=>{if(r&&r.ok){c.put('./index.html',r.clone())}return r});
      const timeout=new Promise(res=>setTimeout(()=>res(null),4000));
      try{const r=await Promise.race([net,timeout]);if(r&&r.ok)return r}catch(_){}
      return (await c.match('./index.html'))||(await c.match('./'))||net;
    }));
    return;
  }
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true});
    const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>hit);
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net;
  }));
});
