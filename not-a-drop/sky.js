// Each pair is a position in the sky. Patterns are resolved by the creatures in storm.js.
export const W=400,H=760,TAU=Math.PI*2
export const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const at=(x,y)=>({x,y})
export const tunes=['fields','leaves','embers','stone','palace','sun','river']
const put=(k,...a)=>Array.from({length:a.length/2},(_,i)=>[k,a[2*i],a[2*i+1]])
const arc=(k,x,y,n,r,start=-Math.PI/2,span=TAU)=>Array.from({length:n},(_,i)=>{
  const a=start+i*span/n
  return [k,x+r*Math.cos(a),y+r*Math.sin(a)]
})
const row=(k,y,n,tilt=0)=>Array.from({length:n},(_,i)=>[k,70+260*i/(n-1),y+tilt*i])
const cluster=(x,y)=>[['s',x,y],...arc('f',x,y,4,52)]
const line=(...groups)=>groups.flat()
const wing=(y)=>line(put('b',80,y+54,320,y+54),put('b',142,y,258,y),put('b',200,y-54))
const braid=(flip=1)=>Array.from({length:8},(_,i)=>['f',200+110*Math.sin(i*.92)*flip,175+47*i])
const ring=(k,y,n=5)=>arc(k,200,y,n,110)
const twins=(k,y)=>put(k,108,y,292,y)
const circle=(k,y)=>line([['d',200,y]],ring(k,y))
const pass=(...p)=>line(...p.map(([x,y])=>put('l',x,y)))
// f cinders, s suns, b swifts, l lantern, d drum, w wheel, k carp, v blades,
// p paper cranes, g pots, i ink mirrors, t thunder clouds.
const p=(x,y)=>put('p',x,y)
export const skies=[
{ name:'The dry well',boss:'The Bottomless Toad',cue:'The toad drank the well dry.',hp:16,par:54,
 note:['Dear River,','I made you a boat.'],
 waves:[
   put('f',138,372,200,330,262,288),
   line(put('s',200,356),arc('f',200,356,5,75)),
   line(cluster(128,262),cluster(273,457),p(306,260)),
   braid(),
   line(twins('s',246),put('s',200,464),row('f',350,5),p(108,468)),
   line(put('g',200,244,200,460),ring('f',352,8)),
   line(put('s',115,215,285,215,115,468,285,468),p(200,350),ring('f',350,4)),
   line(put('l',200,318),ring('s',318,3),row('f',503,5))
 ]},
{ name:'The bamboo stairs',boss:'Sister Scissors',cue:'Mind the blades.',hp:20,par:65,
 note:['I climbed all those steps.','You weren’t there.'],
 waves:[
   line(wing(280),row('f',436,5,15)),
   line(put('v',118,228,282,432),braid(-1),p(293,233)),
   line(put('s',200,348),ring('b',348,6)),
   line(twins('v',200),put('g',200,326),twins('v',490)),
   line(wing(432),p(200,221),put('l',111,200,289,200)),
   line(ring('v',315,4),put('g',200,315),row('f',518,5)),
   line(wing(232),twins('s',454),put('v',200,368),p(204,512)),
   line(put('v',296,175,104,490),pass([110,235],[290,423]),braid(1)),
   line(twins('v',348),put('l',200,205,200,492),put('b',95,189,270,512))
 ]},
{ name:'A thousand windows',boss:'The Long Festival',cue:'Find the one with an open eye.',hp:23,par:72,
 note:['They hung up lanterns','to help you find the way.'],
 waves:[
   line(put('l',200,320),arc('g',200,320,5,105)),
   line(pass([110,190],[290,318],[110,446]),put('k',256,220,147,382),p(270,481)),
   line(put('d',200,340),ring('f',340,9)),
   line(twins('d',358),twins('g',198),twins('g',510)),
   line(twins('l',216),twins('l',482),p(200,350),ring('k',350,3)),
   line(put('l',112,330,288,330),arc('g',200,330,6,134),put('v',200,473)),
   line(circle('b',349),put('l',200,176,200,519)),
   line(put('d',122,213,278,483),put('l',122,480,278,210),braid(-1),p(308,360)),
   line(circle('l',340,5),put('k',120,461,280,164))
 ]},
{ name:'The red gorge',boss:'The Mountain That Walks',cue:'Break the hands. Then the face.',hp:22,par:81,
 note:['The river stones are hot.','I had to carry the dog.'],
 waves:[
   line(put('w',200,350),ring('f',350,8)),
   line(twins('w',346),put('g',200,230,200,455),p(98,188)),
   line(put('v',100,188,300,478),ring('k',349,4),put('d',200,343)),
   line(put('w',197,225,197,466),twins('b',345),twins('l',216)),
   line(put('w',98,242,300,430),put('d',300,242,98,430),p(202,344),row('f',350,4)),
   line(ring('w',344,3),put('g',200,343),wing(418)),
   line(put('d',132,220,268,470),put('v',268,220,132,470),twins('k',350)),
   line(put('w',212,225,212,478),put('l',90,336,310,336),p(219,342),twins('v',510)),
   line(circle('v',350),twins('w',228),twins('g',508))
 ]},
{ name:'The upside-down palace',boss:'Lord of High Winds',cue:'Catch him between dives.',hp:28,par:85,
 note:['I told the sky to give you back.','I may have yelled.'],
 waves:[
   line(put('t',200,230),braid()),
   line(twins('t',182),wing(396),p(194,259)),
   line(put('t',100,174,300,476),ring('v',330,4),put('k',196,353)),
   line(ring('b',290,7),put('w',200,376),row('f',507,6)),
   line(twins('d',337),twins('t',494),p(202,334),twins('b',193)),
   line(wing(226),ring('k',428,4),put('v',200,338),twins('g',490)),
   line(put('w',100,221,300,451),put('t',300,221,100,451),put('d',200,329)),
   line(put('w',200,410),p(112,464),twins('v',244),put('t',200,152),wing(374)),
   line(circle('t',330),put('k',110,510,296,478),twins('v',354))
 ]},
{ name:'High noon',boss:'The Sun Itself',cue:'Your shadow remembers every turn.',hp:38,par:102,
 note:['You can have the boat.','Just come home.'],
 waves:[
   line(put('i',200,348),ring('f',348,7)),
   line(put('i',119,241,281,453),twins('l',342),p(126,473)),
   line(ring('i',329,3),put('d',200,329),twins('g',502)),
   line(twins('w',238),twins('t',447),put('k',200,342,180,154)),
   line(twins('v',214),put('i',200,321),twins('w',468),p(301,338),twins('g',306)),
   line(ring('l',328,5),put('w',200,328),twins('k',520)),
   line(wing(398),twins('t',171),put('d',201,316),twins('g',512)),
   line(put('i',200,231,200,474),twins('d',352),p(206,352),twins('v',518)),
   line(circle('w',341,3),twins('i',197),twins('t',473)),
   line(ring('i',334,6),put('g',200,334),ring('f',334,8))
 ]}]
export const traits={
 f:[12,1],s:[18,1],l:[21,2],g:[18,1],d:[24,2],v:[20,1],b:[17,1],
 w:[22,2],k:[17,1],t:[23,2],p:[17,1],i:[19,2],hand:[32,3],fake:[31,1],boss:[45,1]
}
