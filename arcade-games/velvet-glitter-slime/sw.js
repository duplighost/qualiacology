const CACHE='velvet-garden-v5-recall';
const ASSETS=[
 './','./index.html','./style.css?v=5','./main.js?v=5','./garden.js','./formations.js','./obstacle-geometry.js','./materials.js','./pool-balls.js','./lighting.js','./assets.js','./install.js',
 './slime-physics.js','./slime-surface.js','./slime-material.js','./slime-fx.js','./interaction.js',
 './icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest',
 './vendor/three.module.js','./vendor/addons/objects/MarchingCubes.js',
 './vendor/addons/lights/RectAreaLightUniformsLib.js',
 './vendor/addons/lights/RectAreaLightTexturesLib.js','./vendor/addons/loaders/RGBELoader.js',
 './assets/materials/felt-color.webp','./assets/materials/felt-normal.webp','./assets/materials/felt-roughness.webp',
 './assets/materials/walnut-color.webp','./assets/materials/walnut-normal.webp','./assets/materials/walnut-roughness.webp',
 './assets/environment/studio-small-08-1k.hdr'
];
const urls=new Set(ASSETS.map(path=>new URL(path,self.location.href).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)));
 self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('velvet-garden-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 if(event.request.mode!=='navigate'&&!urls.has(event.request.url))return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(event.request);
   if(response.ok&&!response.redirected){
    try{const cache=await caches.open(CACHE);await cache.put(event.request,response.clone());}catch{}
   }
   return response;
  }catch(error){
   const cached=await caches.match(event.request);
   if(cached)return cached;
   if(event.request.mode==='navigate'){
    const shell=await caches.match(new URL('./index.html',self.location.href).href);
    if(shell)return shell;
   }
   throw error;
  }
 })());
});