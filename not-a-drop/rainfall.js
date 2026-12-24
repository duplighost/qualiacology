// Scoped to this game. Retain the previous complete version until an upgrade is ready.
const cacheName='not-a-drop-1.0.0'
const files=['./','river.webmanifest','river.css','river.js','view.js','storm.js','sky.js','dragon.js','figures.js','sound.js','rain.js',
 'art/fraunces-italic-latin.woff2','art/space-grotesk-latin-v22.woff2','art/icon.png','art/small.png',
 ...['home','masks','rain','spirits','summit','valley'].map(k=>'art/'+k+'.webp'),
 ...['foley','wild','fields','leaves','embers','stone','palace','sun','river'].map(k=>'sound/'+k+'.mp3')]
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('not-a-drop-')&&k!==cacheName)await caches.delete(k)
 await self.clients.claim()
})()))
async function getFile(request,url){
 const c=await caches.open(cacheName)
 if(request.mode==='navigate')url.pathname=url.pathname.replace(/index\.html$/,'')
 const r=await c.match(url.href,{ignoreSearch:true})
 if(!r)return fetch(request)
 const parts=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range'))
 if(!parts)return r
 const b=await r.arrayBuffer(),start=Number(parts[1]),end=Math.min(b.byteLength,parts[2]?Number(parts[2])+1:b.byteLength)
 if(end<=start)return new Response(null,{status:416})
 return new Response(b.slice(start,end),{status:206,headers:{'Content-Range':'bytes '+start+'-'+(end-1)+'/'+b.byteLength,'Content-Length':String(end-start),'Content-Type':r.headers.get('Content-Type'),'Accept-Ranges':'bytes'}})
}
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method==='GET'&&url.href.startsWith(self.registration.scope))e.respondWith(getFile(e.request,url))
})
