/* BOUNDARY DISPUTE — original Canvas2D arena renderer.
 * All world positions and boundary targets come from the simulation.  Rendering
 * never changes match state.  The oblique projection has an exact input inverse.
 */

const TAU = Math.PI * 2;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const lerp = (a, b, t) => a + (b - a) * t;
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const FALLBACK = {
  floorA: '#216d83', floorB: '#b9453f', ink: '#111a27',
  accent: '#f7c965', background: '#101624', light: '#f5eeda'
};
// Fictional athletes are distinguished through anatomy, stance and kit shape.
// These are presentation profiles; none changes collision size or racket reach.
const ATHLETES = [
  {height:1.00,width:1.02,stance:.29,crouch:.08,skin:'#bd8663',hair:'#b8b7ad',style:'crop',kit:'band',sleeve:'short',racket:[.25,.31]},
  {height:1.12,width:.87,stance:.32,crouch:.05,skin:'#d5a17a',hair:'#2c2529',style:'tail',kit:'diagonal',sleeve:'short',racket:[.22,.34]},
  {height:1.09,width:1.34,stance:.37,crouch:.04,skin:'#9c664b',hair:'#272326',style:'shaved',kit:'panel',sleeve:'bare',racket:[.30,.33]},
  {height:.98,width:.91,stance:.35,crouch:.15,skin:'#d7a483',hair:'#262831',style:'bob',kit:'side',sleeve:'short',racket:[.22,.28]},
  {height:1.15,width:.91,stance:.28,crouch:.035,skin:'#8d6047',hair:'#b5c0c0',style:'swept',kit:'collar',sleeve:'long',racket:[.25,.35]},
  {height:1.08,width:.98,stance:.34,crouch:.085,skin:'#cb9670',hair:'#22232a',style:'bun',kit:'chevron',sleeve:'short',racket:[.26,.31]}
];

function rgb(hex) {
  if (typeof hex !== 'string') return [24, 31, 43];
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(s => s + s).join('');
  if (!/^[a-f\d]{6}$/i.test(h)) return [24, 31, 43];
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}

function shade(hex, amount) {
  const a = rgb(hex), target = amount > 0 ? 255 : 0, t = Math.abs(amount);
  return `rgb(${a.map(v => Math.round(lerp(v, target, t))).join(',')})`;
}

function rgba(hex, alpha) { return `rgba(${rgb(hex).join(',')},${alpha})`; }
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  if (!ctx) throw new Error('Boundary Dispute requires a Canvas2D context.');
  let g = ctx;
  let w = 1, h = 1, dpr = 1, env = null, envKey = '', surfaces = null, finish = null;
  let projection = { cx: 0, top: 0, height: 1, unit: 1, perspective: .27, skew: 0 };
  let lastMode = '', currentView = {}, currentState = null, lastNow = 0;
  let shake = 0, shakeX = 0, shakeY = 0, clock = 0, destroyed = false;
  let eventSeq = -1, quality = 'high', highCostFrames = 0, lowCostFrames = 0;
  const particles = [], ripples = [], scuffs = [], costs = [], slashes = [];
  const strokes = new Map();
  const seenEvents = new WeakSet();
  const metrics = {
    renderer: 'Canvas2D', width: 0, height: 0, dpr: 1, frames: 0,
    renderMs: 0, averageMs: 0, p95Ms: 0, particles: 0, quality: 'high'
  };

  const grain = document.createElement('canvas');
  grain.width = grain.height = 128;
  const gg = grain.getContext('2d');
  const im = gg.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    const v = Math.floor(hash(i) * 255);
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
    im.data[i * 4 + 3] = 50;
  }
  gg.putImageData(im, 0, 0);
  const surfaceGrain = ctx.createPattern(grain, 'repeat');

  function configureProjection(mode = 'playing') {
    const portrait = w < h * .9;
    const compact = h < 500;
    const top = portrait ? 108 : (compact ? 54 : 92);
    const bottom = portrait ? Math.max(130, h * .16) : (compact ? 54 : 82);
    const courtH = Math.max(150, h - top - bottom);
    const widthLimit = portrait ? w * .82 : w * .57;
    const aspectWidth = courtH * (portrait ? .70 : 1.12);
    let courtW = Math.min(widthLimit, aspectWidth);
    let center = w * .5;
    if (mode === 'menu' && w > 900) { center = w * .66; courtW = Math.min(w * .53, courtH * 1.13); }
    projection = {
      cx: center, top, height: courtH,
      unit: Math.max(6, courtW / 20), perspective: portrait ? .18 : .30,
      skew: portrait ? -courtW * .045 : -courtW * .14
    };
  }

  function project(x, y, z = 0) {
    const v = (y + 15) / 30;
    const den = Math.max(.25, 1 + projection.perspective * (1 - v));
    const scale = projection.unit / den;
    return {
      x: projection.cx + x * scale + projection.skew * (v - .5) + shakeX,
      y: projection.top + projection.height * v / den - z * scale + shakeY,
      scale
    };
  }

  function screenToWorld(x, y) {
    x -= shakeX; y -= shakeY;
    const t = (y - projection.top) / projection.height;
    const v = t * (1 + projection.perspective) / (1 + t * projection.perspective);
    const den = 1 + projection.perspective * (1 - v);
    return {
      x: (x - projection.cx - projection.skew * (v - .5)) * den / projection.unit,
      y: v * 30 - 15
    };
  }

  function screenVectorToWorld(dx, dy) {
    const a = project(0, 6), b = screenToWorld(a.x + dx, a.y + dy);
    return { x: b.x, y: b.y - 6 };
  }

  function polygon(points, fill, stroke, width = 1) {
    if (!points.length) return;
    g.beginPath();
    g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }

  function worldPolygon(points, fill, stroke, width = 1) {
    polygon(points.map(p => project(p[0], p[1], p[2] || 0)), fill, stroke, width);
  }

  function line(points, color, width = 1, dash = null) {
    if (points.length < 2) return;
    g.beginPath(); g.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].y);
    g.strokeStyle = color; g.lineWidth = width;
    if (dash) g.setLineDash(dash);
    g.stroke();
    if (dash) g.setLineDash([]);
  }

  function worldLine(points, color, width = 1, dash = null) {
    line(points.map(p => project(p[0], p[1], p[2] || 0)), color, width, dash);
  }

  function ellipse(p, rx, ry, fill, stroke, sw = 1, angle = 0) {
    if (rx <= 0 || ry <= 0) return;
    g.beginPath(); g.ellipse(p.x, p.y, rx, ry, angle, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = sw; g.stroke(); }
  }

  function floorText(text, x, y, size, color, align = 'center') {
    const p = project(x, y), px = project(x + 1, y), py = project(x, y + 1);
    g.save();
    g.transform(px.x - p.x, px.y - p.y, py.x - p.x, py.y - p.y, p.x, p.y);
    g.fillStyle = color; g.font = `900 ${size}px Arial, sans-serif`;
    g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, 0, 0);
    g.restore();
  }

  function withClip(points, fn) {
    g.save(); polygon(points); g.clip(); fn(); g.restore();
  }

  function drawEnvironment(pal, stage) {
    const venue=Math.floor(clamp(stage,0,5)/2);
    const tiers=[3,4,6][venue];
    const venueName=['NORTH HALL','THE GALLERY','OPEN LINE ARENA'][venue];
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, shade(pal.background, .04));
    bg.addColorStop(.55, pal.background);
    bg.addColorStop(1, '#060a11');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);

    // Roof and side structures create a venue, not an empty floating court.
    if(venue===0) {
      // A low, close club hall: broad wall planes, limited seating, timber ribs.
      polygon([{x:0,y:0},{x:w*.23,y:0},{x:w*.08,y:h},{x:0,y:h}], '#141d28');
      polygon([{x:w*.86,y:0},{x:w,y:0},{x:w,y:h},{x:w*.95,y:h}], '#151e29');
      for(let k=0;k<5;k++) {
        const xx=w*(.027+k*.028);
        line([{x:xx,y:0},{x:xx-w*.09,y:h}], 'rgba(176,157,126,.14)',2);
      }
    } else if(venue===1) {
      // Taller gallery, with a recognizable asymmetric clerestory silhouette.
      polygon([{x:0,y:0},{x:w*.28,y:0},{x:w*.08,y:h*.65},{x:0,y:h*.78}], '#101823');
      polygon([{x:w*.76,y:0},{x:w,y:0},{x:w,y:h*.76},{x:w*.88,y:h*.61}], '#172432');
      for(let k=0;k<4;k++) {
        const yy=h*(.07+k*.16);
        polygon([{x:w*.89,y:yy},{x:w,y:yy-h*.04},{x:w,y:yy+h*.055},{x:w*.87,y:yy+h*.075}], '#394b5a');
        line([{x:w*.89,y:yy},{x:w,y:yy-h*.04}], 'rgba(232,236,219,.48)',1.5);
      }
    } else {
      // Championship bowl: broad stepped silhouette and a closed far-end stand.
      polygon([{x:0,y:0},{x:w*.30,y:0},{x:w*.08,y:h*.78},{x:0,y:h}], '#0b111d');
      polygon([{x:w*.71,y:0},{x:w,y:0},{x:w,y:h},{x:w*.88,y:h*.78}], '#0b111d');
      for(let k=0;k<5;k++) {
        const inset=k*w*.018;
        line([{x:inset,y:h*.12},{x:w*.15+inset*.25,y:0},{x:w*.80-inset*.25,y:0},{x:w-inset,y:h*.12}], 'rgba(178,196,205,.10)',2);
      }
    }
    for (let k = 0; k < 6; k++) {
      const yy = h * .08 + k * h * .07;
      line([{x:0,y:yy},{x:w*.14,y:yy+h*.085}], 'rgba(199,213,218,.045)', 1);
      line([{x:w*.88,y:yy},{x:w,y:yy-h*.025}], 'rgba(199,213,218,.04)', 1);
    }

    // The arena's continuous plinth and outside circulation path.
    worldPolygon([[-17,-19],[17,-19],[18,20],[-18,20]], '#171f2b');
    worldPolygon([[-13,-17],[13,-17],[13,17],[-13,17]], '#26303b');
    worldPolygon([[-11,-16],[11,-16],[11,16],[-11,16]], '#121923');
    worldPolygon([[-10.55,15.6,0],[10.55,15.6,0],[10.55,15.6,-.82],[-10.55,15.6,-.82]], '#070b12');
    worldLine([[-10.55,15.6,-.1],[10.55,15.6,-.1]], 'rgba(203,223,230,.22)', 1.2);
    worldPolygon([[-10.5,-15.5],[10.5,-15.5],[10.5,15.5],[-10.5,15.5]], '#e5dfcb');

    // The end wall changes structure, not merely paint, across the circuit.
    if(venue===0) {
      worldPolygon([[-14,-17.7,0],[14,-17.7,0],[14,-17.7,2.15],[-14,-17.7,2.15]], '#2c333b');
      for(let x=-13;x<13;x+=3.7) {
        worldPolygon([[x,-17.7,.75],[x+3.1,-17.7,.75],[x+3.1,-17.7,1.76],[x,-17.7,1.76]], '#48535c');
        worldLine([[x+1.55,-17.7,.75],[x+1.55,-17.7,1.76]], '#222c38',1.5);
      }
      worldLine([[-14,-17.7,2.2],[14,-17.7,2.2]], '#b8b4a3',2.4);
    } else if(venue===1) {
      worldPolygon([[-15,-18.2,0],[15,-18.2,0],[15,-18.2,4.2],[-15,-18.2,4.2]], '#25323f');
      for(let x=-14;x<14;x+=4) {
        worldPolygon([[x,-18.2,1.0],[x+3.5,-18.2,1.0],[x+3.5,-18.2,3.5],[x,-18.2,2.7]], '#3c505e');
        worldLine([[x,-18.2,1],[x,-18.2,4.2]], '#101c29',3);
        worldLine([[x,-18.2,2.7],[x+3.5,-18.2,3.5]], '#9baeb2',1.4);
      }
    } else {
      for(let row=3;row>=0;row--) {
        const yy=-17.1-row*.7,z=.25+row*.48;
        worldPolygon([[-17,yy,z],[17,yy,z],[17,yy-.65,z],[-17,yy-.65,z]],row%2?'#303b47':'#25303d');
        worldLine([[-17,yy,z],[17,yy,z]],'rgba(206,218,219,.23)',1.2);
        for(let seat=0;seat<31;seat++) {
          if(hash(seat*11+row*53+stage)<.15)continue;
          const p=project(-15.6+seat*1.03,yy-.3,z+.35);
          ellipse(p,p.scale*.15,p.scale*.21,seat%4===0?'#857e70':'#526475');
          ellipse({x:p.x,y:p.y-p.scale*.23},p.scale*.085,p.scale*.105,'#999b92');
        }
      }
      worldPolygon([[-7,-17.25,.55],[7,-17.25,.55],[7,-17.25,2.35],[-7,-17.25,2.35]], '#0a1522','#657987',1);
      worldLine([[-7,-17.25,2.42],[7,-17.25,2.42]],pal.light,2.2);
      for(let x=-15;x<16;x+=5) {
        worldLine([[x,-17.25,.3],[x+2.5,-17.25,2.6],[x+5,-17.25,.3]],'#8b9ba4',1.3);
      }
    }
    for (const side of [-1, 1]) {
      for (let row = tiers-1; row >= 0; row--) {
        const xa = side * (12.25 + row * .83), xb = side * (13.03 + row * .83);
        const z = .28 + row * .48;
        const end=venue===2?15-row*.20:venue===0?11.5:14.5;
        const start=venue===0?-11.5:-15;
        worldPolygon([[xa,start,z],[xb,start,z],[xb,end,z],[xa,end,z]], row % 2 ? '#2a3542' : '#303c49');
        worldLine([[xa,start,z],[xa,end,z]], 'rgba(185,205,215,.16)', 1);
        for (let seat = 0; seat < 15; seat++) {
          const seed = row * 31 + seat * 7 + (side + 1) * 91 + stage * 17;
          if (hash(seed) < (stage===5?.19:.31)) continue;
          const yy = -13.5 + seat * 1.88 + hash(seed + 3) * .25;
          if(yy<start+.35||yy>end-.35)continue;
          const x = (xa + xb) * .5, p = project(x, yy, z + .34);
          const sz = p.scale;
          const shirts = ['#c9c1ae','#516c7c','#c0745b','#a6afb3','#384e62','#818476'];
          const shirt = shade(shirts[Math.floor(hash(seed + 4) * shirts.length)],-.25);
          const lean=(hash(seed+8)-.5)*sz*.12;
          // Seated silhouettes touch their tier: no floating, bright marker rows.
          polygon([
            {x:p.x-sz*.18+lean,y:p.y+sz*.025},
            {x:p.x+sz*.18+lean,y:p.y+sz*.025},
            {x:p.x+sz*.14,y:p.y+sz*.34},
            {x:p.x-sz*.14,y:p.y+sz*.34}
          ],shirt);
          line([{x:p.x-sz*.09,y:p.y+sz*.30},{x:p.x-sz*.10+side*sz*.05,y:p.y+sz*.43}], '#202a36',Math.max(.8,sz*.09));
          line([{x:p.x+sz*.09,y:p.y+sz*.30},{x:p.x+sz*.10+side*sz*.05,y:p.y+sz*.43}], '#202a36',Math.max(.8,sz*.09));
          ellipse({x:p.x+lean,y:p.y-sz*.095},sz*.095,sz*.115,shade(shirt,.14));
        }
      }
      // Slim ivory strip fixtures, mounted on actual long steel rails.
      worldLine([[side*11.7,-16,2.7],[side*11.7,15,2.7]], '#07101b', 7);
      worldLine([[side*11.7,-16,2.7],[side*11.7,15,2.7]], '#e4e5d2', 2.2);
      for (const yy of [-15,-4,7,15]) worldLine([[side*11.7,yy,0],[side*11.7,yy,2.7]], '#182431', 2);
      for (let yy = -13; yy < 15; yy += 2.4) {
        worldLine([[side*10.8,yy],[side*11.35,yy]], 'rgba(213,224,222,.23)', 1);
      }
      if(venue===1) {
        for(const yy of [-12,-1,10]) {
          worldPolygon([[side*16.2,yy,0],[side*16.8,yy,0],[side*16.8,yy,4.8],[side*16.2,yy,4.8]], '#1b2734');
          worldLine([[side*16.2,yy,.1],[side*16.2,yy,4.8]], '#687f8d',1.3);
        }
      }
      if(venue===0) {
        for(const yy of [-13.5,13.5])worldPolygon([[side*12,yy,0],[side*15.2,yy,0],[side*15.2,yy,1.05],[side*12,yy,1.05]],'#343f49');
      }
    }

    if (w > 600) {
    const back = project(0, venue===0?-17.7:-17.25, venue===0?1.5:1.65);
    g.fillStyle = '#e5dfcb'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${clamp(projection.unit*.55, 9, 15)}px Arial, sans-serif`;
    g.fillText(venueName, back.x, back.y);
    const board = project(0,venue===0?-17.7:-17.25,.65);
    g.fillStyle = '#8c9ca9'; g.font = `600 ${clamp(projection.unit*.28, 6, 9)}px Arial, sans-serif`;
    g.fillText(`C I R C U I T   /   ${String(stage + 1).padStart(2,'0')}`,board.x,board.y);
    }

    // Stencilled wayfinding, printed on the apron, not floating UI.
    floorText(String(stage+1).padStart(2,'0'),-12.1,10,1.9,'rgba(225,231,224,.35)');
    floorText('BD',12.1,-9,1.6,'rgba(225,231,224,.28)');
    worldLine([[-12.6,12],[-11.6,12],[-11.6,13]], 'rgba(225,231,224,.36)', 1.5);
    worldLine([[12.6,-12],[11.6,-12],[11.6,-13]], 'rgba(225,231,224,.3)', 1.5);

    // A restrained lighting falloff keeps the far architecture legible.
    const light = g.createRadialGradient(projection.cx,projection.top,0,projection.cx,projection.top,w*.68);
    light.addColorStop(0,'rgba(145,166,181,.055)'); light.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=light;g.fillRect(0,0,w,h);
  }

  function cacheEnvironment(pal, stage, mode) {
    const key = [w,h,dpr,stage,mode,quality,pal.background,pal.floorA,pal.floorB,pal.ink,pal.light].join('|');
    if (key === envKey && env) return;
    envKey = key;
    env = document.createElement('canvas'); env.width = canvas.width; env.height = canvas.height;
    const old = g; g = env.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0);
    const sx=shakeX,sy=shakeY; shakeX=shakeY=0;
    drawEnvironment(pal,stage);
    surfaces=[0,1].map(side=>{
      const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;
      g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);drawCourtSurface(pal,side,stage);
      return c;
    });
    finish=document.createElement('canvas');finish.width=canvas.width;finish.height=canvas.height;
    g=finish.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);drawFinish(pal,{mode},true);
    shakeX=sx;shakeY=sy;g=old;
  }

  function drawCourtSurface(pal,side,stage) {
    const venue=Math.floor(clamp(stage,0,5)/2);
    const top=project(0,-15),bottom=project(0,15);
    const court=[project(-10,-15),project(10,-15),project(10,15),project(-10,15)];
    const color=side===0?pal.floorA:pal.floorB;
    const fill=g.createLinearGradient(top.x,top.y,bottom.x,bottom.y);
    fill.addColorStop(0,shade(color,-.15));fill.addColorStop(.6,color);fill.addColorStop(1,shade(color,-.13));
    polygon(court,fill);
    withClip(court,()=>{
      if(side===1){for(let x=-15;x<16;x+=(quality==='low'?2.3:1.15))worldLine([[x,-15],[x,15]],rgba(pal.light,.055),.65);}
      else {
        for(let y=-15;y<16;y+=(quality==='low'?2.5:1.25))worldLine([[-10,y],[10,y]],rgba(pal.light,.047),.7);
        if(quality!=='low')for(let x=-12;x<13;x+=2.5)worldLine([[x,-15],[x+5,15]],rgba(pal.light,.025),.65);
      }
      if(quality!=='low'){g.globalAlpha=.22;g.fillStyle=surfaceGrain;g.fillRect(0,0,w,h);g.globalAlpha=1;}
      // Long worn strokes and court scuffing are static, seeded, and restrained.
      for(let k=0;k<(quality==='low'?16:44);k++) {
        const x=hash(k+21)*19-9.5,y=hash(k+47)*28-14;
        worldLine([[x,y],[x+.2+hash(k+57)*.55,y+.16]],'rgba(232,237,226,.06)',.65);
      }
      // Real structural grille shadows add scale without concealing the ball.
      if(venue===0)for(let k=0;k<3;k++) {
        const yy=-13+k*8;
        worldPolygon([[-10,yy],[-7.8,yy+.35],[-5.2,yy+4.7],[-5.6,yy+4.7]],'rgba(5,15,25,.075)');
      }
      else if(venue===1)for(let k=0;k<4;k++) {
        const yy=-19+k*8;
        worldPolygon([[10,yy],[10,yy+1.25],[-7,yy+9.2],[-7,yy+8.3]],'rgba(5,15,25,.08)');
        worldLine([[10,yy+1.65],[-7,yy+9.6]],'rgba(239,238,210,.075)',Math.max(1,projection.unit*.11));
      }
      else {
        const wash=g.createRadialGradient((top.x+bottom.x)/2,lerp(top.y,bottom.y,.45),projection.unit*2,(top.x+bottom.x)/2,lerp(top.y,bottom.y,.45),projection.unit*17);
        wash.addColorStop(0,'rgba(255,240,209,.09)');wash.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=wash;g.fillRect(0,0,w,h);
        for(const xx of [-9,9])worldPolygon([[xx,-15],[xx+.28,-15],[xx+2.1,15],[xx+1.8,15]],'rgba(4,11,20,.075)');
      }
      const sheen=g.createLinearGradient(top.x-100,top.y,bottom.x+100,bottom.y);
      sheen.addColorStop(0,'rgba(255,255,255,.025)');sheen.addColorStop(.47,'rgba(255,255,255,.045)');sheen.addColorStop(1,'rgba(0,0,0,.04)');
      g.fillStyle=sheen;g.fillRect(0,0,w,h);
    });
  }

  function drawCourt(state,pal,view) {
    const b=finite(state.boundary?.b),s=finite(state.boundary?.s);
    const north=[[-10,-15],[10,-15],[10,b+s*10],[-10,b-s*10]].map(v=>project(...v));
    const south=[[-10,b-s*10],[10,b+s*10],[10,15],[-10,15]].map(v=>project(...v));
    withClip(north,()=>g.drawImage(surfaces[1],0,0,surfaces[1].width,surfaces[1].height,shakeX,shakeY,w,h));
    withClip(south,()=>g.drawImage(surfaces[0],0,0,surfaces[0].width,surfaces[0].height,shakeX,shakeY,w,h));

    // Conventional painted markings remain static as the legal line moves.
    const mark=rgba(pal.light,.36), thin=clamp(projection.unit*.042,.65,1.15);
    worldLine([[-9.75,-14.8],[9.75,-14.8],[9.75,14.8],[-9.75,14.8],[-9.75,-14.8]],mark,thin);
    worldLine([[-9.75,-10.7],[9.75,-10.7]],rgba(pal.light,.16),thin);
    worldLine([[-9.75,10.7],[9.75,10.7]],rgba(pal.light,.16),thin);
    for(const yy of [-14.7,14.7])worldLine([[0,yy],[0,yy+(yy<0?.48:-.48)]],rgba(pal.light,.45),thin*1.5);
    floorText('DISPUTE',0,-12.65,.94,rgba(pal.light,.2));
    floorText('BOUNDARY',0,12.65,.91,rgba(pal.light,.17));
    floorText('01',-8.2,13.7,.65,rgba(pal.light,.48));
    floorText(String((view.stage||0)+1).padStart(2,'0'),8.2,-13.7,.65,rgba(pal.light,.48));

    for(const item of scuffs) {
      const p1=project(item.x,item.y),p2=project(item.x+item.vx*.045,item.y+item.vy*.045);
      line([p1,p2],rgba(pal.light,.20*clamp(item.life/item.maxLife,0,1)),clamp(p1.scale*.09,1,2));
    }

    const left=project(-10,b-10*s),right=project(10,b+10*s);
    line([left,right],'rgba(6,12,20,.65)',clamp(projection.unit*.32,4,8));
    line([left,right],pal.light,clamp(projection.unit*.16,2.3,4.5));
    // Outside endpoints make the collision boundary unambiguous.
    for(const x of [-10.2,10.2]) {
      const p=project(x,b+s*x);
      ellipse(p,clamp(p.scale*.18,2.5,5),clamp(p.scale*.09,1.5,2.5),pal.light,'#101823',1.2);
    }
    const targetB=finite(state.boundary?.targetB,b),targetS=finite(state.boundary?.targetS,s);
    const pending=Math.abs(targetB-b)+Math.abs(targetS-s)*10>.05;
    if(pending) {
      const a=project(-10,targetB-10*targetS),c=project(10,targetB+10*targetS);
      line([a,c],'rgba(8,15,24,.6)',4,[7,6]);
      line([a,c],rgba(pal.light,.86),1.7,[7,6]);
      for(const x of [-7,0,7]) {
        const from=project(x,b+s*x),to=project(x,targetB+targetS*x);
        line([from,to],rgba(pal.light,.25),1);
      }
    }

    const aim=view.aim;
    if(aim&&state.players?.[0]?.cut&&view.mode==='playing') {
      const p=state.players[0],len=3.0;
      const speed=Math.hypot(finite(aim.vx),finite(aim.vy))||1;
      const ax=finite(aim.vx)/speed,ay=finite(aim.vy,-1)/speed;
      const a=project(p.x,p.y,.03),tip=project(p.x+ax*len,p.y+ay*len,.03);
      line([a,tip],rgba(pal.light,.6),1.5,[3,4]);
      const n=Math.hypot(tip.x-a.x,tip.y-a.y)||1,ux=(tip.x-a.x)/n,uy=(tip.y-a.y)/n;
      line([{x:tip.x-ux*7-uy*4,y:tip.y-uy*7+ux*4},tip,{x:tip.x-ux*7+uy*4,y:tip.y-uy*7-ux*4}],pal.light,1.5);
      if(Number.isFinite(aim.b)&&Number.isFinite(aim.s)) {
        worldLine([[-10,aim.b-10*aim.s],[10,aim.b+10*aim.s]],rgba(pal.light,.23),1,[2,6]);
      }
    }

    // End lines have no vertical collision rail. Side rails alone rebound.
    for(const x of [-10.1,10.1]) {
      worldLine([[x,-15,.07],[x,15,.07]],'#101a25',4);
      worldLine([[x,-15,.12],[x,15,.12]],rgba(pal.light,.66),1.15);
    }
    worldLine([[-10,-15],[10,-15]],pal.light,2);
    worldLine([[-10,15],[10,15]],pal.light,2.5);
  }

  function drawGroundShadow(x,y,scale=1,alpha=.24,z=0) {
    const p=project(x+.38,y+.45,0);
    ellipse(p,p.scale*.75*scale,p.scale*.24*scale,`rgba(4,10,18,${alpha})`,null,1,-.18);
    if(z>0)ellipse(project(x,y),p.scale*.32,p.scale*.11,'rgba(5,10,17,.18)');
  }

  function limb(a,b,color,width,outline=true) {
    g.lineCap='round';g.lineJoin='round';
    if(outline)line([a,b],'rgba(7,13,22,.72)',width+Math.max(1,width*.22));
    line([a,b],color,width);
  }

  function drawAthlete(p,index,state,pal,view) {
    if(!p)return;
    const style=index===0?{...ATHLETES[1],height:1.05,width:1,stance:.29,crouch:.04,style:'player',kit:'band',sleeve:'short'}:ATHLETES[clamp(view.stage||0,0,5)];
    const P=(xx,yy,z=0)=>project(xx,yy,z*style.height);
    const x=finite(p.x),y=finite(p.y),vx=finite(p.vx),vy=finite(p.vy);
    const speed=Math.hypot(vx,vy),swing=clamp(finite(p.swing),0,1);
    const isPlayer=index===0,side=isPlayer?1:-1;
    const dash=finite(p.dashTime)>0;
    const moving=clamp(speed/8,0,1),t=state.time||clock;
    const phase=t*(10+speed*.16)+index*2.4;
    const stride=Math.sin(phase)*moving*.34;
    const strideOther=Math.sin(phase+Math.PI)*moving*.34;
    const bounce=Math.abs(Math.sin(phase))*moving*.035;
    const ball=state.ball||{x:0,y:0};
    const remembered=strokes.get(p.side);
    const shot=remembered&&state.time-remembered.time>=-.02&&state.time-remembered.time<.35&&swing>0?remembered:null;
    const isCut=shot?shot.mode==='cut':!!p.cut;
    const racketSide=shot?(shot.x-x<-.1?-1:1):(ball.x-x<-.6?-1:1);
    const approaching=finite(ball.vy)*side>0&&state.phase==='rally';
    const anticipation=approaching&&swing<=0?clamp((5.2-Math.hypot(ball.x-x,ball.y-y))/3.5,0,1):0;
    const crouch=style.crouch+anticipation*.08+(isCut?swing*.12:0);
    const width=style.width,stance=style.stance+anticipation*.05;
    const turn=clamp((ball.x-x)*.065,-.15,.15)+racketSide*(anticipation*.22-swing*(isCut?.31:.48));
    const leanX=clamp(vx*.027,-.36,.36)*(dash?1.5:1)+racketSide*swing*.10;
    const leanY=clamp(vy*.020,-.30,.30)*(dash?1.7:1)-side*(anticipation*.06+swing*.13);
    const hip={x:x+leanX*.38,y:y+leanY*.4,z:.83-crouch+bounce};
    const shoulder={x:x+leanX,y:y+leanY,z:1.53-crouch+bounce};
    const kit=isPlayer?pal.light:shade(pal.floorB,-.48);
    const kitDark=isPlayer?shade(pal.light,-.18):shade(pal.floorB,-.64);
    const trim=isPlayer?pal.floorA:pal.floorB;
    const skin=style.skin;
    const sock=isPlayer?'#dde2db':'#818d98';
    const size=P(x,y).scale;

    drawGroundShadow(x,y,dash?1.16:1,.28);
    if(dash&&!view.reducedMotion) {
      for(let k=1;k<4;k++) {
        const a=P(x-vx*.018*k,y-vy*.018*k,.1);
        const b=P(x-vx*.018*(k+1),y-vy*.018*(k+1),.1);
        line([a,b],rgba(pal.light,.12*(4-k)),clamp(size*.12,1.5,3));
      }
    }
    const base=P(x,y);
    if(isPlayer) {
      const r=clamp(size*.71,5,18);
      g.beginPath();g.ellipse(base.x,base.y,r,r*.30,-.05,.1*Math.PI,.9*Math.PI);
      g.strokeStyle=rgba(pal.light,.7);g.lineWidth=1.4;g.stroke();
    }

    const plant=swing*side*(isCut?.08:.20);
    const leftFoot={x:x-stance+leanX*.1,y:y+stride-plant*racketSide,z:.08+Math.max(0,-Math.cos(phase))*moving*.12};
    const rightFoot={x:x+stance+leanX*.1,y:y+strideOther+plant*racketSide,z:.08+Math.max(0,Math.cos(phase))*moving*.12};
    const leftKnee={x:x-stance+leanX*.28,y:y+stride*.62-side*crouch*.4,z:.43-crouch*.35+bounce};
    const rightKnee={x:x+stance+leanX*.28,y:y+strideOther*.62-side*crouch*.4,z:.43-crouch*.35+bounce};
    const lf=P(leftFoot.x,leftFoot.y,leftFoot.z),rf=P(rightFoot.x,rightFoot.y,rightFoot.z);
    const lk=P(leftKnee.x,leftKnee.y,leftKnee.z),rk=P(rightKnee.x,rightKnee.y,rightKnee.z);
    const lh=P(hip.x-.22*width,hip.y,hip.z),rh=P(hip.x+.22*width,hip.y,hip.z);
    limb(lh,lk,skin,size*.20*width);limb(rh,rk,skin,size*.20*width);
    limb(lk,lf,sock,size*.15);limb(rk,rf,sock,size*.15);
    ellipse({x:lf.x+size*.06,y:lf.y},size*.23,size*.095,'#111c28',pal.light,.6,-.15);
    ellipse({x:rf.x+size*.06,y:rf.y},size*.23,size*.095,'#111c28',pal.light,.6,-.15);
    line([{x:lf.x-size*.13,y:lf.y+size*.05},{x:lf.x+size*.22,y:lf.y+size*.01}],pal.light,.8);
    line([{x:rf.x-size*.13,y:rf.y+size*.05},{x:rf.x+size*.22,y:rf.y+size*.01}],pal.light,.8);

    // A connected torso silhouette with an actual neck, sleeves and shorts.
    const sl=P(shoulder.x-.36*width,shoulder.y+turn,shoulder.z),sr=P(shoulder.x+.36*width,shoulder.y-turn,shoulder.z);
    const bl=P(hip.x-.28*width,hip.y+.02,hip.z),br=P(hip.x+.28*width,hip.y+.02,hip.z);
    const bottomL=P(hip.x-.30*width,hip.y,.61-crouch*.6),bottomR=P(hip.x+.30*width,hip.y,.61-crouch*.6);
    polygon([bl,br,bottomR,P(hip.x,hip.y,.64-crouch*.6),bottomL],'#182634','#0b1420',Math.max(.8,size*.04));
    const torso=g.createLinearGradient(sl.x,sl.y,sr.x+size*.5,br.y);
    torso.addColorStop(0,kit);torso.addColorStop(1,kitDark);
    polygon([sl,sr,br,bl],torso,'#111b26',Math.max(.75,size*.04));
    const stripe1=P(shoulder.x-.33*width,shoulder.y+turn*.7,1.34-crouch+bounce),stripe2=P(shoulder.x+.33*width,shoulder.y-turn*.7,1.34-crouch+bounce);
    if(style.kit==='diagonal')line([sl,br],trim,Math.max(1.5,size*.18));
    else if(style.kit==='panel')polygon([sl,P(shoulder.x-.08,shoulder.y,shoulder.z),P(hip.x-.06,hip.y,hip.z),bl],trim);
    else if(style.kit==='side') {line([sl,bl],trim,Math.max(1.5,size*.13));line([sr,br],trim,Math.max(1.5,size*.13));}
    else if(style.kit==='chevron')line([stripe1,P(shoulder.x,shoulder.y,1.17-crouch+bounce),stripe2],pal.accent,Math.max(1.5,size*.12));
    else if(style.kit==='collar')line([P(shoulder.x-.20,shoulder.y,1.51-crouch+bounce),P(shoulder.x,shoulder.y,1.41-crouch+bounce),P(shoulder.x+.20,shoulder.y,1.51-crouch+bounce)],pal.light,Math.max(1,size*.07));
    else {line([stripe1,stripe2],trim,Math.max(1,size*.13));if(!isPlayer)line([P(shoulder.x-.32,shoulder.y,1.19-crouch+bounce),P(shoulder.x+.32,shoulder.y,1.19-crouch+bounce)],trim,Math.max(1,size*.05));}
    line([P(shoulder.x+.18,shoulder.y,1.23-crouch+bounce),P(hip.x+.16,hip.y,.93-crouch+bounce)],rgba(pal.ink,.16),Math.max(.6,size*.035));

    // Preparation responds to an incoming ball. Contact and follow-through use
    // the last actual hit event, retaining its stroke type after input changes.
    let racketWorld={
      x:shoulder.x+racketSide*(.88+anticipation*.13),
      y:shoulder.y+side*(anticipation*.30-.13),
      z:(isCut?.54:.94)-crouch+bounce
    };
    if(shot) {
      const progress=clamp(1-swing,0,1),follow=Math.min(1,progress/.68);
      const ease=1-Math.pow(1-follow,2);
      const finish={x:x-racketSide*(isCut?.74:.32),y:y-side*(isCut?.38:.85),z:isCut?.43:1.34};
      const contact={x:shot.x,y:shot.y,z:.31/style.height};
      const hitPose={x:lerp(contact.x,finish.x,ease),y:lerp(contact.y,finish.y,ease),z:lerp(contact.z,finish.z,ease)};
      const recover=clamp((progress-.68)/.32,0,1);
      racketWorld={x:lerp(hitPose.x,racketWorld.x,recover),y:lerp(hitPose.y,racketWorld.y,recover),z:lerp(hitPose.z,racketWorld.z,recover)};
    }
    const strikingShoulder={x:shoulder.x+racketSide*.35*width,y:shoulder.y-racketSide*turn,z:shoulder.z};
    const rx=racketWorld.x-strikingShoulder.x,ry=racketWorld.y-strikingShoulder.y,rz=racketWorld.z-strikingShoulder.z;
    const armDistance=Math.hypot(rx,ry,rz)||1;
    const handWorld={x:racketWorld.x-rx/armDistance*.34,y:racketWorld.y-ry/armDistance*.34,z:racketWorld.z-rz/armDistance*.34};
    const elbowWorld={x:lerp(strikingShoulder.x,handWorld.x,.52)+racketSide*.08,y:lerp(strikingShoulder.y,handWorld.y,.52)+side*.07,z:lerp(strikingShoulder.z,handWorld.z,.52)+.12};
    const strikingElbow=P(elbowWorld.x,elbowWorld.y,elbowWorld.z),hand=P(handWorld.x,handWorld.y,handWorld.z);
    const balanceElbow=P(shoulder.x-racketSide*.50*width,shoulder.y+side*(.14+swing*.22),1.08-crouch+bounce);
    const balanceHand=P(shoulder.x-racketSide*(.49+swing*.15),shoulder.y-side*(.11-swing*.22),.89-crouch+bounce);
    const sleeve=style.sleeve==='bare'?skin:kit;
    limb(racketSide<0?sl:sr,strikingElbow,sleeve,size*.19*width);
    limb(racketSide<0?sr:sl,balanceElbow,sleeve,size*.19*width);
    limb(strikingElbow,hand,style.sleeve==='long'?kit:skin,size*.13*width);
    limb(balanceElbow,balanceHand,style.sleeve==='long'?kit:skin,size*.13*width);
    ellipse(hand,size*.075*width,size*.075*width,skin);
    const wristColor=(view.stage===5&&!isPlayer)?pal.accent:pal.light;
    const wrist={x:lerp(strikingElbow.x,hand.x,.78),y:lerp(strikingElbow.y,hand.y,.78)};
    ellipse(wrist,size*.075*width,size*.075*width,wristColor);
    if(!isPlayer&&(view.stage===0||view.stage===3))limb(lk,{x:lerp(lk.x,lf.x,.30),y:lerp(lk.y,lf.y,.30)},'#192833',size*.18);
    const racket=P(racketWorld.x,racketWorld.y,racketWorld.z);
    limb(hand,racket,'#e3d7b6',Math.max(1,size*.055),true);
    const faceAngle=-.40+racketSide*(isCut?swing*.32:swing*.82)+anticipation*.12;
    const racketColor=!isPlayer&&view.stage===5?pal.accent:trim;
    ellipse(racket,size*style.racket[0],size*style.racket[1],racketColor,'#101924',Math.max(1,size*.045),faceAngle);
    g.save();g.translate(racket.x,racket.y);g.rotate(faceAngle);
    g.strokeStyle=rgba(pal.light,.56);g.lineWidth=.55;
    for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(k*size*.09,-size*.24);g.lineTo(k*size*.09,size*.24);g.stroke();}
    for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(-size*.18,k*size*.12);g.lineTo(size*.18,k*size*.12);g.stroke();}
    g.restore();

    const neck=P(shoulder.x,shoulder.y,1.64-crouch+bounce);
    ellipse(neck,size*.12,size*.15,skin);
    const head=P(shoulder.x+turn*.1,shoulder.y-side*.035,1.91-crouch+bounce);
    if(style.style==='bob')ellipse({x:head.x,y:head.y+size*.035},size*.30,size*.32,style.hair);
    if(style.style==='tail') {
      const tail={x:head.x-size*(.28+moving*.05),y:head.y+size*(.05+Math.sin(phase)*moving*.07)};
      limb({x:head.x-size*.10,y:head.y-size*.12},tail,style.hair,size*.19,false);
      ellipse(tail,size*.14,size*.20,style.hair,null,1,-.4);
    }
    if(style.style==='bun')ellipse({x:head.x-size*.03,y:head.y-size*.31},size*.15,size*.15,style.hair,'#101923',.7);
    const hg=g.createLinearGradient(head.x-size*.2,head.y-size*.2,head.x+size*.2,head.y+size*.2);
    hg.addColorStop(0,shade(skin,.15));hg.addColorStop(1,shade(skin,-.12));
    ellipse(head,size*.23,size*.27,hg,'#17212b',Math.max(.65,size*.035),turn*.4);
    g.beginPath();g.ellipse(head.x,head.y-size*.065,size*.235,size*.23,turn*.4,Math.PI*.92,Math.PI*2.10);
    g.lineTo(head.x+size*.13,head.y-size*.03);g.lineTo(head.x-size*.2,head.y-size*.07);g.closePath();
    g.fillStyle=isPlayer?'#20252a':style.hair;g.fill();
    if(style.style==='swept')polygon([{x:head.x-size*.24,y:head.y-size*.12},{x:head.x-size*.18,y:head.y-size*.32},{x:head.x+size*.24,y:head.y-size*.15},{x:head.x+size*.05,y:head.y-size*.045}],style.hair);
    if(style.style==='shaved') {
      ellipse({x:head.x,y:head.y-size*.10},size*.195,size*.145,shade(skin,-.05));
      g.beginPath();g.ellipse(head.x,head.y+size*.065,size*.19,size*.19,0,0,Math.PI);g.fillStyle=style.hair;g.fill();
    }
    if(isPlayer){line([{x:head.x-size*.20,y:head.y-size*.075},{x:head.x+size*.18,y:head.y-size*.10}],pal.light,Math.max(.7,size*.07));}
    // A minimal face remains distinct at small size, without noisy cartoon detail.
    const faceY=head.y+size*.045;
    if(!isPlayer)ellipse({x:head.x+size*.065*racketSide,y:faceY},Math.max(.55,size*.025),Math.max(.55,size*.025),'#20252b');
    else {
      // The near athlete faces up court: show a short back-of-head hair shape.
      g.beginPath();g.ellipse(head.x,head.y-size*.005,size*.205,size*.18,turn*.4,0,Math.PI);
      g.fillStyle='#262a2d';g.fill();
      const number=P(shoulder.x,shoulder.y,1.20-crouch+bounce);
      g.fillStyle=trim;g.font=`900 ${Math.max(4,size*.24)}px Arial, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('1',number.x,number.y);
    }

    if(finite(p.grace)>0) {
      const pulse=.55+.25*Math.sin(clock*12);
      g.beginPath();g.ellipse(base.x,base.y,size*.82,size*.27,0,0,TAU);g.strokeStyle=rgba(pal.light,pulse);g.lineWidth=1.6;g.setLineDash([3,4]);g.stroke();g.setLineDash([]);
      const home=P(x,y+side*1.35);
      line([base,home],rgba(pal.light,.65),1.3,[3,3]);
    }
  }

  function drawBall(ball,pal,reducedMotion) {
    if(!ball)return;
    const x=finite(ball.x),y=finite(ball.y),speed=Math.hypot(finite(ball.vx),finite(ball.vy));
    const z=.31;
    const p=project(x,y,z),shadow=project(x+.12,y+.18);
    const radius=clamp(p.scale*.265,4.1,8.0);
    ellipse(shadow,radius*1.12,radius*.36,'rgba(4,11,19,.5)');
    const trail=Array.isArray(ball.trail)?ball.trail:[];
    if(!reducedMotion&&speed>2) {
      if(trail.length>1) {
        const start=Math.max(0,trail.length-9);
        for(let i=start+1;i<trail.length;i++) {
          const a=trail[i-1],b=trail[i];
          if(!Number.isFinite(a.x)||!Number.isFinite(b.x))continue;
          const alpha=.08+.25*(i-start)/Math.max(1,trail.length-start);
          line([project(a.x,a.y,z),project(b.x,b.y,z)],rgba('#fff2b8',alpha),radius*(i-start)/Math.max(1,trail.length-start)*1.35);
        }
      } else {
        const back=project(x-finite(ball.vx)*.042,y-finite(ball.vy)*.042,z);
        const grad=g.createLinearGradient(back.x,back.y,p.x,p.y);grad.addColorStop(0,'rgba(255,235,172,0)');grad.addColorStop(1,'rgba(255,235,172,.54)');
        line([back,p],grad,radius*.9);
      }
    }
    // Dark outer ring and light rim keep a small moving ball visible on both kits.
    ellipse(p,radius+1.9,radius+1.9,'#14202b');
    const grad=g.createRadialGradient(p.x-radius*.35,p.y-radius*.4,.3,p.x,p.y,radius);
    grad.addColorStop(0,'#fffce0');grad.addColorStop(.48,'#f6d76c');grad.addColorStop(1,'#d79b36');
    ellipse(p,radius,radius,grad,'#fff2bf',.8);
    g.beginPath();g.ellipse(p.x,p.y,radius*.48,radius*.91,.62,-Math.PI*.5,Math.PI*.5);
    g.strokeStyle='rgba(99,71,32,.58)';g.lineWidth=Math.max(.75,radius*.13);g.stroke();
    ellipse({x:p.x-radius*.25,y:p.y-radius*.32},radius*.22,radius*.14,'rgba(255,255,247,.85)');
  }

  function handle(events=[]) {
    if(destroyed)return;
    for(const e of events) {
      if(!e||typeof e!=='object')continue;
      if(seenEvents.has(e))continue;
      seenEvents.add(e);
      if(Number.isFinite(e.seq)) {
        // Sequence can restart on a new match; main's object identity still dedupes.
        eventSeq=e.seq;
      }
      const x=finite(e.x),y=finite(e.y),seed=finite(e.seq,Math.floor(clock*700));
      if(e.type==='hit') {
        strokes.set(e.side,{time:finite(e.time,currentState?.time||0),x,y,side:e.side,angle:finite(e.angle),mode:e.mode==='cut'?'cut':'drive'});
        slashes.push({x,y,side:e.side,angle:finite(e.angle),mode:e.mode==='cut'?'cut':'drive',life:.15,maxLife:.15});
      }
      if(e.type==='hit'||e.type==='rail') {
        const count=e.type==='rail'?4:(e.mode==='cut'?7:5);
        for(let i=0;i<count;i++) {
          const a=hash(seed+i*13)*TAU,v=1.0+hash(seed+i*17)*4;
          particles.push({x,y,z:.24,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:1+hash(seed+i*29)*2,life:.19+hash(seed+i*7)*.16,maxLife:.35,size:.035+hash(seed+i)*.045,kind:e.mode==='cut'?'cut':'hit'});
        }
        if(e.type==='rail')ripples.push({x,y,life:.16,maxLife:.16,cut:false});
        if(e.type!=='rail')shake=Math.min(1.8,shake+.85);
      }
      if(e.type==='dash') {
        const p=currentState?.players?.find(q=>q.side===e.side)||currentState?.players?.[e.side===-1?1:0];
        scuffs.push({x,y,vx:finite(p?.vx,4),vy:finite(p?.vy,4),life:1.7,maxLife:1.7});
        for(let i=0;i<6;i++)particles.push({x:x+(hash(seed+i)-.5)*.4,y,z:.04,vx:(hash(seed+i*3)-.5)*2,vy:(hash(seed+i*4)-.5)*2,vz:.2,life:.3,maxLife:.3,size:.05,kind:'dust'});
      }
      if(e.type==='point') {
        shake=Math.min(2.4,shake+1.6);
        for(let i=0;i<24;i++) {
          const xx=-9+hash(seed+i*3)*18;
          particles.push({x:xx,y:y||((e.side===0||e.side===1)?-15:15),z:.08,vx:(hash(seed+i*5)-.5)*2,vy:(hash(seed+i*7)-.5)*3,vz:2+hash(seed+i*11)*3,life:.6+hash(seed+i*13)*.4,maxLife:1,size:.07+hash(seed+i*17)*.09,kind:'point'});
        }
      }
    }
    const particleCap=quality==='low'?55:110;
    if(particles.length>particleCap)particles.splice(0,particles.length-particleCap);
    if(ripples.length>12)ripples.splice(0,ripples.length-12);
    if(scuffs.length>18)scuffs.splice(0,scuffs.length-18);
    if(slashes.length>6)slashes.splice(0,slashes.length-6);
  }

  function updateEffects(dt) {
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){particles.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(.025,p.z+p.vz*dt);p.vz-=9*dt;}
    for(let i=ripples.length-1;i>=0;i--){ripples[i].life-=dt;if(ripples[i].life<=0)ripples.splice(i,1);}
    for(let i=scuffs.length-1;i>=0;i--){scuffs[i].life-=dt;if(scuffs[i].life<=0)scuffs.splice(i,1);}
    for(let i=slashes.length-1;i>=0;i--){slashes[i].life-=dt;if(slashes[i].life<=0)slashes.splice(i,1);}
    shake=Math.max(0,shake-dt*12);
  }

  function drawEffects(pal,view) {
    for(const hit of slashes) {
      const q=hit.life/hit.maxLife,vx=Math.sin(hit.angle),vy=-hit.side*Math.cos(hit.angle);
      const points=[];
      if(hit.mode==='cut') {
        for(let i=0;i<=8;i++) {
          const t=i/8-.5,across=t*1.15;
          points.push(project(hit.x-vy*across-vx*.13*Math.cos(t*Math.PI),hit.y+vx*across-vy*.13*Math.cos(t*Math.PI),.31));
        }
      } else points.push(project(hit.x-vx*.38,hit.y-vy*.38,.31),project(hit.x+vx*.68,hit.y+vy*.68,.31));
      line(points,rgba(pal.ink,q*.8),Math.max(2,projection.unit*.11));
      line(points,rgba(pal.light,q*.88),Math.max(1,projection.unit*.055));
    }
    for(const r of ripples) {
      const p=project(r.x,r.y,.1),t=1-r.life/r.maxLife;
      const radius=p.scale*(.35+t*.9);
      ellipse(p,radius,radius*.38,null,rgba(pal.light,(1-t)*.75),Math.max(.7,2*(1-t)));
    }
    for(const p of particles) {
      if(view.reducedMotion&&p.kind==='point')continue;
      const pos=project(p.x,p.y,p.z),alpha=clamp(p.life/p.maxLife,0,1);
      g.globalAlpha=alpha;
      const col=p.kind==='point'?pal.accent:(p.kind==='dust'?rgba(pal.light,.55):pal.light);
      if(p.kind==='cut'||p.kind==='point') {
        g.save();g.translate(pos.x,pos.y);g.rotate(p.life*9+p.vx);g.fillStyle=col;
        const size=Math.max(1,pos.scale*p.size);g.fillRect(-size*.5,-size*.3,size,size*.6);g.restore();
      } else ellipse(pos,Math.max(.7,pos.scale*p.size),Math.max(.7,pos.scale*p.size*.65),col);
      g.globalAlpha=1;
    }
  }

  function drawFinish(pal,view,raw=false) {
    if(!raw&&finish){g.drawImage(finish,0,0,finish.width,finish.height,0,0,w,h);return;}
    // Subtle lens falloff; the playing rectangle stays crisp and contrasty.
    const v=g.createRadialGradient(w*.5,h*.46,Math.min(w,h)*.30,w*.5,h*.46,Math.max(w,h)*.73);
    v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(.65,'rgba(0,0,0,.04)');v.addColorStop(1,'rgba(0,0,0,.34)');
    g.fillStyle=v;g.fillRect(0,0,w,h);
    if(view.mode==='menu'&&w>900) {
      const fade=g.createLinearGradient(0,0,w*.62,0);fade.addColorStop(0,rgba(pal.background,.97));fade.addColorStop(.55,rgba(pal.background,.89));fade.addColorStop(1,rgba(pal.background,0));g.fillStyle=fade;g.fillRect(0,0,w*.64,h);
    }
  }

  function resize() {
    if(destroyed)return;
    const rect=canvas.getBoundingClientRect();
    const nw=Math.max(1,Math.round(rect.width||canvas.clientWidth||window.innerWidth||800));
    const nh=Math.max(1,Math.round(rect.height||canvas.clientHeight||window.innerHeight||600));
    const ndpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    if(nw===w&&nh===h&&ndpr===dpr&&canvas.width===Math.round(nw*ndpr))return;
    w=nw;h=nh;dpr=ndpr;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=true;
    metrics.width=w;metrics.height=h;metrics.dpr=dpr;envKey='';configureProjection(lastMode||'playing');
  }

  function render(state,view={}) {
    if(destroyed)return;
    const start=performance.now();
    const elapsed=finite(view.elapsed,start/1000);
    const dt=lastNow?clamp((start-lastNow)/1000,0,.05):1/60;lastNow=start;
    clock=elapsed;currentView=view;currentState=state;
    if(w<2||h<2)resize();
    const mode=view.mode||'playing';
    if(lastMode!==mode){configureProjection(mode);envKey='';lastMode=mode;}
    const pal={...FALLBACK,...(view.opponent?.palette||state?.opponent?.palette||{})};
    const stage=Math.max(0,finite(view.stage));
    quality=view.quality==='low'?'low':(view.quality==='high'?'high':quality);
    metrics.quality=quality;
    const ambient={time:elapsed,phase:'ready',players:[{x:-2.2+Math.sin(elapsed*.3)*.12,y:9,vx:0,vy:0,side:1},{x:2.4,y:-9,vx:0,vy:0,side:-1}],ball:{x:0,y:2,vx:0,vy:0},boundary:{b:0,s:0,targetB:0,targetS:0}};
    const match=state||ambient;
    if(Array.isArray(match.events))handle(match.events);
    updateEffects(mode==='paused'?0:dt);
    if(view.reducedMotion){shakeX=shakeY=0;}else{shakeX=Math.sin(elapsed*79)*shake;shakeY=Math.cos(elapsed*93)*shake*.6;}
    cacheEnvironment(pal,stage,mode);
    ctx.setTransform(dpr,0,0,dpr,0,0);g=ctx;g.globalAlpha=1;g.lineCap='butt';g.lineJoin='miter';
    g.fillStyle=pal.background;g.fillRect(0,0,w,h);
    g.drawImage(env,0,0,env.width,env.height,shakeX,shakeY,w,h);
    drawCourt(match,pal,view);
    const people=(match.players||[]).map((p,i)=>({p,i})).sort((a,b)=>a.p.y-b.p.y);
    const ball=match.ball;
    let ballDrawn=false;
    for(const {p,i}of people){if(ball&&!ballDrawn&&ball.y<p.y-.2){drawBall(ball,pal,view.reducedMotion);ballDrawn=true;}drawAthlete(p,i,match,pal,view);}
    if(!ballDrawn&&ball)drawBall(ball,pal,view.reducedMotion);
    drawEffects(pal,view);drawFinish(pal,view);
    const cost=performance.now()-start;costs.push(cost);if(costs.length>120)costs.shift();
    metrics.frames++;metrics.renderMs=cost;metrics.particles=particles.length;
    metrics.averageMs=costs.reduce((a,b)=>a+b,0)/costs.length;
    if(metrics.frames%30===0){const sorted=[...costs].sort((a,b)=>a-b);metrics.p95Ms=sorted[Math.floor((sorted.length-1)*.95)]||0;}
    if(!view.quality){if(cost>17){highCostFrames++;lowCostFrames=0;}else if(cost<7){lowCostFrames++;highCostFrames=Math.max(0,highCostFrames-1);}if(highCostFrames>80){quality='low';}if(lowCostFrames>300){quality='high';}}
  }

  function destroy(){destroyed=true;particles.length=ripples.length=scuffs.length=costs.length=slashes.length=0;strokes.clear();env=surfaces=finish=null;}
  resize();
  return {resize,render,screenToWorld,worldToScreen:project,screenVectorToWorld,handle,destroy,metrics};
}
