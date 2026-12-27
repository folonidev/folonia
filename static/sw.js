const root=new URL(self.registration.scope)
const prefix='folonia-'+root.pathname+'-'
const cacheName=prefix+'v16'
const assets=['','static/backup.js','static/cloud.js','static/vendor/auth.js','static/theme.js','static/style.css','static/studio.css','static/motion.js','static/folonia.svg','static/192.png','static/512.png','static/app.js','static/voice.js','static/pcm.js','static/manifest.webmanifest']
assets.push(...['Kore','Aoede','Puck','Charon'].map(voice=>'static/voices/'+voice+'.mp3'))
const urls=assets.map(x=>new URL(x,root).href)
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(urls)))
self.onmessage=e=>{if(e.data==='activate')self.skipWaiting()}
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>
 (k.startsWith(prefix)&&k!==cacheName)||(root.pathname==='/'&&/^folonia-v\d+$/.test(k))
).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 if(e.request.method!=='GET'||!urls.includes(e.request.url))return
 e.respondWith(caches.open(cacheName).then(async cache=>{
  if(e.request.mode==='navigate'){
   try{return await fetch(e.request)}catch{return await cache.match(e.request)}
  }
  return await cache.match(e.request)||fetch(e.request)
 }))
}
