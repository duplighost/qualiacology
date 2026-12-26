// Gerald. A human, in the sense of being the shape of one. And the shadows of whoever is on the train.
import * as THREE from 'three';
import { lay, FONT } from '../words.js';

const M = .002473;                                                    // metres to a dot of the drawing (512 x 832; his feet are at 796)
const HEAD = [[256, 58], [292, 56, 314, 84, 312, 118], [316, 124, 326, 138, 322, 143], [318, 147, 312, 146, 311, 149], [312, 158, 312, 166, 306, 172], [298, 178, 284, 176, 276, 176], [272, 190, 276, 202, 284, 212], [262, 226, 232, 224, 214, 210], [224, 198, 226, 186, 222, 172], [202, 150, 198, 120, 206, 98], [214, 72, 234, 58, 256, 58]];
const HAIR = [[256, 56], [294, 54, 316, 82, 313, 108], [300, 98, 288, 96, 276, 100], [262, 106, 258, 122, 250, 134], [246, 142, 238, 138, 236, 148], [234, 158, 226, 166, 221, 170], [202, 150, 197, 120, 205, 98], [213, 71, 234, 57, 256, 56]];
const COAT = [[218, 206], [190, 214, 158, 226, 148, 252], [138, 286, 134, 340, 136, 396], [138, 440, 150, 480, 164, 506], [184, 512, 200, 508, 206, 500], [206, 506, 200, 520, 198, 530], [236, 542, 300, 542, 334, 528], [334, 470, 338, 420, 336, 380], [340, 330, 344, 276, 326, 244], [314, 222, 298, 214, 282, 208], [262, 224, 238, 224, 218, 206]];
const SHIRT = [[276, 206], [288, 212, 304, 220, 316, 232], [322, 262, 326, 300, 328, 336], [316, 306, 296, 258, 276, 206]];
const TIE = [[292, 218], [300, 222, 306, 224, 308, 232], [316, 262, 322, 296, 325, 326], [316, 300, 300, 262, 292, 218]];
const ARM = [[318, 238], [344, 262, 356, 318, 354, 362], [350, 380, 338, 388, 326, 386], [352, 372, 384, 356, 404, 344], [414, 340, 424, 350, 418, 362], [394, 388, 356, 418, 330, 426], [308, 428, 298, 410, 300, 392], [300, 330, 296, 270, 318, 238]];
const HAND = [[392, 350], [400, 340, 416, 338, 422, 350], [426, 362, 414, 374, 402, 374], [394, 368, 390, 358, 392, 350]];
const BACK = [[202, 520], [198, 580, 186, 640, 160, 700], [150, 728, 140, 748, 132, 762], [124, 772, 112, 780, 108, 790], [130, 796, 158, 794, 172, 786], [178, 760, 206, 710, 224, 664], [240, 624, 250, 590, 262, 560], [262, 540, 230, 524, 202, 520]];
const FRONT = [[252, 530], [262, 590, 286, 640, 296, 690], [302, 720, 304, 748, 304, 772], [304, 782, 306, 790, 312, 794], [336, 796, 364, 796, 376, 788], [366, 776, 344, 772, 338, 760], [342, 700, 346, 640, 336, 520], [306, 536, 280, 540, 252, 530]];
const SHOES = [[[132, 760], [124, 772, 112, 780, 108, 790], [130, 796, 158, 794, 172, 786], [174, 776, 172, 768, 168, 764], [156, 768, 142, 766, 132, 760]], [[304, 766], [304, 782, 306, 790, 312, 794], [336, 796, 364, 796, 376, 788], [366, 776, 344, 772, 338, 760], [326, 768, 314, 770, 304, 766]]];
const go = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.bezierCurveTo(...p) : g.moveTo(...p))); g.closePath(); };
const mug = (g) => { g.beginPath(); g.rect(400, 318, 34, 40); g.fill(); g.lineWidth = 7; g.beginPath(); g.arc(438, 338, 11, -1.4, 1.4); g.stroke(); };
// where he's creased, for sitting: the hip, the knee, and the elbow of the arm with the mug
export const HIP = (796 - 520) * M, KNEE = (796 - 700) * M, ELBOW = (350 - 256) * M;
// the whole of him, one colour
export function man(g) { for (const p of [HEAD, COAT, ARM, BACK, FRONT]) { go(g, p); g.fill(); } mug(g); }
const seat = (g) => { g.beginPath(); g.roundRect(150, 398, 26, 322, 6); g.fill(); g.fillRect(150, 690, 232, 22); g.fillRect(262, 712, 30, 84); g.fillRect(200, 784, 150, 12); g.fillRect(170, 596, 200, 14); g.fillRect(346, 604, 14, 92); };
const tex = (draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = 832; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 832); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = g.lineCap = 'round'; g.filter = 'blur(2.6px)'; draw(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
export const shadows = () => ({
  stand: tex((g) => man(g)),
  you: tex((g) => { seat(g); g.beginPath(); g.ellipse(250, 344, 40, 50, .08, 0, 7); g.fill(); g.lineWidth = 34; const L = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); }; L(34, [240, 380], [234, 420]); L(98, [228, 640], [232, 456]); L(66, [232, 662], [392, 654]); L(48, [392, 660], [402, 776], [430, 784]); L(34, [244, 446], [306, 552], [396, 520]); g.fillRect(384, 484, 14, 34); g.fillRect(370, 516, 42, 18); g.fillRect(300, 566, 128, 10); }),
  sat: tex((g) => { const cut = (y0, h, dy) => { g.save(); g.translate(0, dy); g.beginPath(); g.rect(0, y0, 512, h); g.clip(); man(g); g.restore(); }; g.beginPath(); g.roundRect(150, 400, 212, 312, [90, 90, 6, 6]); g.fill(); g.fillRect(140, 594, 232, 14); g.fillRect(241, 700, 30, 96); g.fillRect(180, 784, 152, 12); cut(0, 520, 172); cut(700, 132, -8); }),
  none: tex((g) => { seat(g); }),
});
// him: printed on one side, plain board on the other
export function gerald(room) {
  const W = 1024, H = 1664, paint = (f) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.scale(2, 2); f(g); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const front = paint((g) => {
    const F = (p, c) => { go(g, p); g.fillStyle = c; g.fill(); }; g.lineJoin = 'round'; g.strokeStyle = '#f4efe4'; g.lineWidth = 11; for (const p of [HEAD, COAT, ARM, BACK, FRONT]) { go(g, p); g.stroke(); } g.strokeRect(400, 318, 40, 40);
    F(BACK, '#3b4152'); F(FRONT, '#4a5166'); for (const s of SHOES) F(s, '#2b1f1a'); F(HEAD, '#e8b48e'); F(HAIR, '#5a3a26'); F(COAT, '#2f3f63'); F(SHIRT, '#f7f3ea'); F(TIE, '#b5432c'); F(ARM, '#384a72'); F(HAND, '#e8b48e'); g.fillStyle = '#fbfaf5'; g.strokeStyle = '#fbfaf5'; mug(g);
    // his mug. There's only him
    g.fillStyle = g.strokeStyle = '#1f4346'; g.lineWidth = 5; g.beginPath(); g.arc(435, 339, 8.5, -1.35, 1.35); g.stroke(); g.beginPath(); g.roundRect(400, 319, 34, 39, [1, 1, 5, 5]); g.fill(); g.fillStyle = '#122a2c'; g.beginPath(); g.ellipse(417, 319.5, 16.5, 2.6, 0, 0, 7); g.fill(); g.fillStyle = '#f7efdc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 17px ${FONT.serif}`; g.fillText('#1', 417, 334); g.font = `600 7.4px ${FONT.serif}`; g.fillText('HUMAN', 417, 348);
    g.strokeStyle = '#1f2b47'; g.lineWidth = 3; g.beginPath(); g.moveTo(276, 208); g.bezierCurveTo(290, 260, 312, 310, 330, 372); g.moveTo(326, 386); g.bezierCurveTo(338, 388, 350, 380, 354, 362); g.stroke(); for (const y of [410, 452]) { g.beginPath(); g.arc(322, y, 4, 0, 7); g.fillStyle = '#c89b4e'; g.fill(); }
    // a face somebody in marketing was happy with
    g.fillStyle = '#3a241a'; g.beginPath(); g.ellipse(298, 124, 3.4, 5.2, 0, 0, 7); g.fill(); g.strokeStyle = '#4a2f20'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(289, 110); g.quadraticCurveTo(298, 105, 306, 110); g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = '#8f3d2a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(286, 149); g.quadraticCurveTo(298, 166, 309, 154); g.quadraticCurveTo(298, 152, 286, 149); g.fill(); g.stroke(); g.fillStyle = 'rgba(214,110,80,.35)'; g.beginPath(); g.arc(280, 142, 9, 0, 7); g.fill(); g.strokeStyle = '#c98f6b'; g.lineWidth = 3; g.beginPath(); g.arc(244, 134, 9, 1.2, 5.2); g.stroke();
    g.fillStyle = 'rgba(20,20,40,.10)'; for (let y = 60; y < 800; y += 7) for (let x = 100 + (y % 14 ? 3.5 : 0); x < 450; x += 7) { if (x > 396 && y < 362) continue; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); }
  });
  const back = paint((g) => { g.fillStyle = '#b98f5e'; g.fillRect(0, 0, 512, 832); g.strokeStyle = 'rgba(90,60,30,.18)'; g.lineWidth = 1.4; for (let x = 0; x < 512; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 832); g.stroke(); } g.save(); g.translate(512, 0); g.scale(-1, 1); lay(g, 'HUMAN\n(1 of 1)', 160, 270, 160, 90, { font: FONT.mono, weight: 600, color: '#4a3018', max: 40 }); lay(g, 'THIS SIDE IN', 170, 420, 150, 40, { font: FONT.mono, weight: 400, color: '#4a3018', max: 22 }); g.restore(); });
  const alpha = (map, flip) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(map.image, 0, 0); g.globalCompositeOperation = 'destination-in'; g.scale(2, 2); const m = document.createElement('canvas'); m.width = W; m.height = H; const q = m.getContext('2d'); q.scale(2, 2); q.fillStyle = q.strokeStyle = '#fff'; q.lineWidth = 11; q.lineJoin = 'round'; for (const p of [HEAD, COAT, ARM, BACK, FRONT]) { go(q, p); q.fill(); q.stroke(); } q.fillRect(394, 312, 56, 52); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(m, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // the print and the plain side, softened at the edge by however many samples there are; and the board between. In pieces, from crease to crease
  const w = 512 * M, h = 832 * M, y0 = (796 - 832) * M, y1 = 796 * M, x0 = -w / 2, x1 = w / 2, edge = { defines: { A2C: 1 }, state: { alphaToCoverage: true }, code: { FSURF: 'al=clamp((al-.5)/max(fwidth(al),.03)+.5,0.,1.); if(al<.02) discard;' } };
  // The scallop you see when you look along an edge is really there when
  // folded. Let it disappear at a distance, before it turns into a moiré.
  const edgeOfBoard={
    VHEAD:'out vec3 vCut;', VLOCAL:'vCut=p;',
    FHEAD:'in vec3 vCut;',
    FSURF:`
      float flutes=vCut.x*661.+vCut.y*283.;
      float a=1.-smoothstep(1.,4.,fwidth(flutes));
      float core=1.-smoothstep(.006,.0098,abs(vCut.z));
      float paper=smoothstep(.002,.004,abs(vCut.z-.0061*sin(flutes)));
      alb=mix(vec3(.90,.70,.41),vec3(.43,.23,.085)*(1.-a*.56*paper),core);
      emit=alb*.074;`
  };
  const fm = room.mat({ map: alpha(front), rough: .62, ...edge, code: { FSURF: edge.code.FSURF + ' emit=mp.rgb*vec3(.060,.046,.034);' } }), bm = room.mat({ map: alpha(back), rough: .95, ...edge }), board = room.mat({ rough: .94, two: true, code:edgeOfBoard }), outs = [HEAD, COAT, ARM, BACK, FRONT].map((p) => { const s = new THREE.Shape(), X = (v) => (v - 256) * M, Y = (v) => (796 - v) * M; p.forEach((q, i) => (i ? s.bezierCurveTo(X(q[0]), Y(q[1]), X(q[2]), Y(q[3]), X(q[4]), Y(q[5])) : s.moveTo(X(q[0]), Y(q[1])))); return s.extractPoints(5).shape; });
  const cut = (P, k, v, s) => { const O = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], u = (a[k] - v) * s, t = (b[k] - v) * s; if (u >= 0) O.push(a); if (u * t < 0) O.push(a.clone().lerp(b, u / (u - t))); }); return O; };
  const piece = (a, b, c, d, at, parent) => {
    const g = new THREE.Group(); g.position.set(...at); parent.add(g); const o = new THREE.Group(); g.add(o); let q = g; while (q) { o.position.sub(q.position); q = q.parent; }
    for (const [m, z] of [[fm, .0107], [bm, -.0107]]) { const f = new THREE.PlaneGeometry(b - a, d - c); if (z < 0) f.rotateY(Math.PI); f.translate((a + b) / 2, (c + d) / 2, z); const P = f.attributes.position, U = f.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, (P.getX(i) - x0) / w, (P.getY(i) - y0) / h); o.add(new THREE.Mesh(f, m)); }
    for (const S of outs) { const P = cut(cut(cut(cut(S, 'x', a, 1), 'x', b, -1), 'y', c, 1), 'y', d, -1); if (P.length < 3 || Math.abs(THREE.ShapeUtils.area(P)) < 2e-4) continue; const e = new THREE.ExtrudeGeometry(new THREE.Shape(P), { depth: .0206, bevelEnabled: false }); e.translate(0, 0, -.0103); o.add(new THREE.Mesh(e, board)); } return g;
  };
  const G = new THREE.Group(); piece(x0, ELBOW, HIP, y1, [0, 0, 0], G); const arm = piece(ELBOW, x1, HIP, y1, [ELBOW, 0, .010], G), thigh = piece(x0, x1, KNEE, HIP, [0, HIP, .010], G), shin = piece(x0, x1, y0, KNEE, [0, KNEE - HIP, -.012], thigh);
  // A folded easel on the back. It closes flat when somebody sits him down.
  const strut=new THREE.Group();
  const base=room.mat({tint:[.36,.19,.077],rough:.90,two:true});
  const hinge=room.mat({tint:[.50,.29,.13],rough:.40,metal:.74});
  function slat(w,h,d,x,y,z,m=base) {
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
    b.position.set(x,y,z);strut.add(b);return b;
  }
  slat(.081,1.12,.017,-.02,.565,-.094).rotation.x=.146;
  slat(.28,.017,.173,-.024,.018,-.085);
  slat(.124,.041,.018,-.02,1.07,-.025,hinge);
  slat(.07,.011,.10,-.02,.60,-.048).rotation.x=.07;
  G.add(strut);
  // k: 0 flat, 1 sitting. lean: how far back
  G.arm = arm; G.grip = new THREE.Object3D(); G.grip.position.set(.372 - ELBOW, 1.025, .020); arm.add(G.grip); G.fold = (k, lean = 0) => { thigh.rotation.x = -k * (Math.PI / 2 - lean); shin.rotation.x = k * 1.50; arm.rotation.y = -k * 1.40; strut.visible = k < .4; }; return G;
}
export const CHEST = [(256 - 256 - 6) * M, (796 - 300) * M];           // where a badge goes
