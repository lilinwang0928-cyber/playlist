/* 離線使用：有網路時抓最新版，沒網路或太慢就用存好的版本 */
const PREFIX='medley-'
const CACHE=PREFIX+'v1'
const FILES=['./','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon.png']
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',e=>{
  const r=e.request
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
  if(r.mode!=='navigate'){e.respondWith(caches.match(r).then(h=>h||fetch(r)));return}
  const fresh=fetch(r).then(async res=>{
    if(res.ok)await (await caches.open(CACHE)).put('./',res.clone())
    return res
  })
  e.waitUntil(fresh.catch(()=>{}))
  e.respondWith((async()=>{
    const saved=await caches.match('./')
    if(!saved)return fresh
    const slow=new Promise(ok=>setTimeout(()=>ok(saved),3000))
    return Promise.race([fresh.then(x=>x.ok?x:saved).catch(()=>saved),slow])
  })())
})
