const version='workoutapp-ios-v12'
const scope=self.registration.scope
const files=['./',...(location.hostname==='127.0.0.1'?[]:['index.html']),'journal.js','cloud.js','program.js','tempo.css','tempo.js','tempo-body.png','tempo-back.png','manifest.webmanifest','icon.png'].map(file=>new URL(file,scope).href)
self.addEventListener('install',event=>event.waitUntil(
 caches.open(version).then(cache=>cache.addAll(files.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const name of await caches.keys()){
  if(name!==version&&/^(gymtracker-v8|tempo-v2|workoutapp-ios-v\d+)$/.test(name))await caches.delete(name)
 }
})()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 url.search=''
 if(event.request.method!=='GET'||!files.includes(url.href))return
 event.respondWith((async()=>{
  const cache=await caches.open(version)
  try{
   const response=await fetch(event.request,{cache:'no-cache'})
   if(response.ok){await cache.put(url.href,response.clone());return response}
   return await cache.match(url.href)||response
  }catch{return cache.match(url.href)}
 })())
})
