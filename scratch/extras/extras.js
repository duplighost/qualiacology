'use strict';
const $=id=>document.getElementById(id);
const player=$('projector'),start=$('start'),download=$('download'),links=[...document.querySelectorAll('[data-film]')];
let selected=null;
function play(){
 start.hidden=true;
 player.play().catch(error=>{if(error.name!=='AbortError')start.hidden=false})
}
function screen(id,go=false){
 const link=links.find(a=>a.dataset.film===id)||links[0],film=link===links[1];
 if(link!==selected){
  selected=link;player.pause();
  for(const a of links){if(link===a)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')}
  player.poster=film?'film.webp':'trailer.webp';
  player.src=link.getAttribute('href');
  player.setAttribute('aria-label',link.dataset.name);
  download.href=link.href;download.download=film?'CUT ME OFF.mp4':'SCRATCH - Trailer.mp4';
  $('track').innerHTML=film?'Music &nbsp;·&nbsp; <em>CUT ME OFF</em>':'Music &nbsp;·&nbsp; <em>Formal Wear for a Fistfight</em>';
  document.title=link.dataset.name+' | Qualiacology';
  start.setAttribute('aria-label','Play '+link.dataset.name);start.hidden=false
 }
 if(go)play()
}
for(const link of links)link.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button)return;
 e.preventDefault();const id=link.dataset.film;
 if(location.hash!=='#'+id)history.replaceState(null,'','#'+id);
 if(link===selected&&!player.paused)player.pause();else screen(id,true)
});
start.onclick=play;
player.onplay=()=>start.hidden=true;
player.onended=()=>start.hidden=false;
window.addEventListener('hashchange',()=>screen(location.hash.slice(1)));
screen(location.hash.slice(1))
