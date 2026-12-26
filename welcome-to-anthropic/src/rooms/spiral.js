// The escalator: one long curl from the floor of the Drum to its twenty-fourth balcony, two lanes, never empty.
import * as THREE from 'three';
import { surface, effect } from '../mats.js';
import { Herd, Crowd, WEAR } from '../crowd.js';
import { clip } from '../clips.js';
import { clamp, lerp, smooth, wrap } from '../player.js';
import { G } from '../g.js';

const N = 720, PI2 = Math.PI * 2;
export class Spiral {
  // th: where it starts and how far round it goes; r: how far out at the foot and at the top; y the same
  constructor(room, { th0 = 1.5 * Math.PI, turn = 264 / 180 * Math.PI, r0 = 14, r1 = 40.2, y0 = -3.6, y1 = 72, v = 2.2 } = {}) {
    Object.assign(this, { room, th0, turn, r0, r1, y0, y1, v }); this.LANE = .82; this.W = .60; this.t = 0;
    // the middle line, measured out
    const P = this.P = []; let S = 0, px, pz; for (let i = 0; i <= N; i++) { const k = i / N, th = th0 + turn * k, r = r0 + (r1 - r0) * k, x = Math.sin(th) * r, z = Math.cos(th) * r; if (i) S += Math.hypot(x - px, z - pz); px = x; pz = z; P.push({ th, r, x, z, s: S }); } this.S = S;
    const ends = 3.2, up = (s) => smooth(0, ends, s) * (1 - smooth(S - ends, S, s)); let a = 0, last = 0; for (let i = 0; i <= N; i++) { const s = P[i].s; if (i) a += (up(s) + last) / 2 * (s - P[i - 1].s); last = up(s); P[i].a = a; } for (const p of P) p.y = y0 + (y1 - y0) * p.a / a; this.tan = (y1 - y0) / a;
    for (let i = 0; i <= N; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(N, i + 1)]; const l = Math.hypot(q.x - p.x, q.z - p.z); P[i].tx = (q.x - p.x) / l; P[i].tz = (q.z - p.z) / l; P[i].g = (q.y - p.y) / l; }
    this.build(); this.crowd();
  }
  // a point on it: s along, lat to the right going up (outwards). Straight on beyond either end
  at(s, lat = 0, o = {}) {
    const P = this.P, S = this.S; let p, q, f, ex = 0; if (s <= 0) { p = q = P[0]; f = 0; ex = s; } else if (s >= S) { p = q = P[N]; f = 0; ex = s - S; } else { let i = Math.min(N - 1, Math.floor(s / S * N)); while (P[i].s > s) i--; while (P[i + 1].s < s) i++; p = P[i]; q = P[i + 1]; f = (s - p.s) / (q.s - p.s); }
    const tx = lerp(p.tx, q.tx, f), tz = lerp(p.tz, q.tz, f); o.x = lerp(p.x, q.x, f) + tx * ex - tz * lat; o.z = lerp(p.z, q.z, f) + tz * ex + tx * lat; o.y = lerp(p.y, q.y, f); o.tx = tx; o.tz = tz; o.yaw = Math.atan2(tx, tz); o.g = ex ? 0 : lerp(p.g, q.g, f); o.th = lerp(p.th, q.th, f); return o;
  }
  // where on it a point is, or null. Only the length that's at about this height counts
  near(x, y, z, over = 0) {
    const r = Math.hypot(x, z); if (r < this.r0 - 5 || r > this.r1 + 5) return null; let th = Math.atan2(x, z); while (th < this.th0 - .6) th += PI2; const o = this._o ||= {}; let s = clamp((th - this.th0) / this.turn, 0, 1); s = this.P[Math.round(s * N)].s;
    for (let i = 0; i < 4; i++) { this.at(s, 0, o); s = clamp(s + (x - o.x) * o.tx + (z - o.z) * o.tz, -over, this.S + over); } this.at(s, 0, o); const lat = -(x - o.x) * o.tz + (z - o.z) * o.tx, along = (x - o.x) * o.tx + (z - o.z) * o.tz; if (Math.abs(lat) > 2.4 || Math.abs(along) > .4 || Math.abs(o.y - y) > 1.1) return null; return { s, lat, y: o.y, yaw: o.yaw };
  }
  // a shape drawn along it. prof: [[lat, up]...]
  sweep(prof, { from = 0, to = this.S, step = .62, close = false, vk = 1 } = {}) {
    const n = Math.ceil((to - from) / step), m = prof.length, pos = [], nor = [], uv = [], ix = [], o = {}; let run = [0]; for (let j = 1; j < m; j++) run.push(run[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
    // hard corners: every stretch of the outline has its own points
    for (let j = 0; j < m - 1; j++) { const [a0, b0] = prof[j], [a1, b1] = prof[j + 1]; let nl = b1 - b0, nu = -(a1 - a0); const l = Math.hypot(nl, nu) || 1; nl /= l; nu /= l; const base = pos.length / 3; for (let i = 0; i <= n; i++) { const s = from + (to - from) * i / n; for (const [a, b, v] of [[a0, b0, run[j]], [a1, b1, run[j + 1]]]) { this.at(s, a, o); pos.push(o.x, o.y + b, o.z); const c = 1 / Math.sqrt(1 + o.g * o.g); nor.push(-o.tz * nl - o.tx * o.g * c * nu, nu * c, o.tx * nl - o.tz * o.g * c * nu); uv.push(s, v * vk); } if (i) { const q = base + i * 2; ix.push(q - 2, q, q - 1, q - 1, q, q + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  }
  build() {
    const R = this.room, add = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; R.scene.add(o); return o; }; const E = [-1, this.S + 1], A = 1.62;
    const cream = R.dmat({ tint: [.70, .60, .45], rough: .75, two: true, code: { FSURF: '{ float q=abs(fract(vUv.x/2.4)-.5)*2.4; alb*=1.-.45*(1.-smoothstep(.018,.034,q)); }' } }), bronze = R.dmat({ tint: [.22, .135, .065], rough: .36, metal: .85, two: true }), dark = R.dmat({ tint: [.028, .020, .016], rough: .42, two: true });
    add(this.sweep([[-A, .02], [-A, -.18], [-A + .10, -.50], [-A + .55, -.86], [-.16, -.95]], { from: E[0], to: E[1] }), cream); add(this.sweep([[.16, -.95], [A - .55, -.86], [A - .10, -.50], [A, -.18], [A, .02]], { from: E[0], to: E[1] }), cream);
    // a line of light along the bottom of it
    add(this.sweep([[-.16, -.95], [.16, -.95]], { from: E[0], to: E[1] }), effect(R.light, { side: THREE.DoubleSide, uniforms: { ...R.offU }, fs: `${R.WAVE} void main(){ CLIP float k=(1.-offAt(vW))*smoothstep(.0,.03,abs(fract(vUv.x/2.4)-.5)); vec3 c=vec3(1.,.72,.40)*(.05+2.5*k); o=vec4(mix(c,fogCol(vW),fogAt(vW)*.8),1.); }` }));
    // sides: opal glass lit from inside, a bronze rib every so often, a black belt to hold on to that travels
    const glass = effect(R.light, { side: THREE.DoubleSide, uniforms: { ...R.offU }, fs: `${R.WAVE} void main(){ CLIP float on=1.-offAt(vW); float q=abs(fract(vUv.x/1.2)-.5)*1.2; float rib=1.-smoothstep(.014,.022,q); float h=vUv.y/.66; vec3 V=normalize(uCam-vW); float f=.55+.45*pow(max(0.,1.-abs(dot(normalize(vN),V))),1.5); vec3 c=vec3(1.,.70,.38)*(mix(1.25,.42,h)*f*on+.02)*(.93+.07*hash2(floor(vec2(vUv.x*22.,vUv.y*22.)))); c=mix(c,vec3(.05,.03,.015),rib); o=vec4(mix(c,fogCol(vW),fogAt(vW)*.85),1.); }` });
    const belt = R.dmat({ tint: [.030, .021, .017], rough: .38, two: true, uniforms: { uRun: this.runU = { value: 0 } }, code: { FHEAD: 'uniform float uRun;', FSURF: '{ float q=fract((vUv.x-uRun)/1.6); rough+=.10*step(.965,q); alb*=1.+1.5*step(.982,q); }' } });
    for (const x of [-1.50, 0, 1.50]) { const w = x ? .07 : .17; add(this.sweep([[x - w, .02], [x - w, .10], [x + w, .10], [x + w, .02]], { from: E[0], to: E[1] }), bronze); for (const k of [-1, 1]) add(this.sweep([[x + k * w * .72, .10], [x + k * w * .72, .76]], { from: E[0], to: E[1] }), glass); add(this.sweep([[x - w * .85, .76], [x - w * .85, .80], [x + w * .85, .80], [x + w * .85, .76]], { from: E[0], to: E[1] }), bronze); add(this.sweep([[x - w - .012, .80], [x - w - .004, .855], [x + w + .004, .855], [x + w + .012, .80]], { from: E[0], to: E[1] }), belt); }
    // each side ends in a post, top and bottom
    for (const x of [-1.50, 0, 1.50]) for (const e of E) { const w = (x ? .07 : .17) + .035, q = this.at(e, x), b = new THREE.Mesh(new THREE.BoxGeometry(w * 2, .90, .13), bronze); b.geometry.translate(0, .43, 0); b.position.set(q.x, q.y, q.z); b.rotation.y = q.yaw; R.scene.add(b); b.updateMatrixWorld(true); }
    // the plates you step off, and what's under the steps
    add(this.sweep([[1.44, .0], [-1.44, .0]], { from: -1.6, to: -.05, step: .3 }), bronze); add(this.sweep([[1.44, .0], [-1.44, .0]], { from: this.S + .05, to: this.S + 1.6, step: .3 }), bronze); add(this.sweep([[1.44, -.24], [-1.44, -.24]]), dark);
    // steps
    const D = .40, n = this.n = Math.ceil(this.S / D); this.D = this.S / n; const g = new THREE.BoxGeometry(1.24, .235, this.D * 1.02); g.translate(0, -.1175, 0); this.steps = [1, -1].map((k) => { const m = R.dmat({ tint: [.115, .092, .075], rough: .40, metal: .55, inst: true, code: { VHEAD: 'out vec3 vStep;', VLOCAL: 'vStep=position;', FHEAD: 'in vec3 vStep;', FSURF: '{ float q=abs(fract(vStep.x*34.)-.5); alb*=mix(.35,1.,smoothstep(.10,.26,q)); float e=step(.188,abs(vStep.z))+step(.592,abs(vStep.x)); alb=mix(alb,vec3(.62,.44,.16),min(1.,e)*.85*step(-.01,vStep.y)); }' } }); const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); R.scene.add(o); return { o, k }; });
    // what holds it up: seven tall lilies
    const col = R.dmat({ tint: [.78, .69, .53], rough: .8 }); for (let i = 0; i < 9; i++) { const s = this.S * (.13 + .84 * i / 8.6), o = this.at(s); const top = o.y - .93, y0 = this.y0, h = top - y0; if (h < 2.2) continue; const g2 = new THREE.LatheGeometry([[.0, 0], [.62, 0], [.62, .22], [.30, .30], [.27, .5], [.30, h * .5], [.42, h - 2.2], [.62, h - 1.1], [1.05, h - .42], [1.62, h - .12], [1.66, h], [0, h]].map((p) => new THREE.Vector2(...p)), 28); const m = new THREE.Mesh(g2, col); m.position.set(o.x, y0, o.z); R.scene.add(m); m.updateMatrixWorld(true); }
    this.M = new THREE.Matrix4(); this.stairs();
  }
  stairs() { const M = this.M, e = M.elements, o = {}; for (const { o: I, k } of this.steps) { const off = ((this.t * this.v * -k) % this.D + this.D) % this.D; for (let i = 0; i < this.n; i++) { this.at(i * this.D + off, k * this.LANE, o); const rx = -o.tz, rz = o.tx; e[0] = rx; e[1] = 0; e[2] = rz; e[4] = 0; e[5] = 1; e[6] = 0; e[8] = o.tx; e[9] = 0; e[10] = o.tz; e[12] = o.x; e[13] = o.y; e[14] = o.z; I.setMatrixAt(i, M); } I.instanceMatrix.needsUpdate = true; } }
  // the ones on it go round and round: up, off, about, down, off, about
  crowd() {
    const R = this.room, gap = .82, T = this.T = 5.2, W = Math.PI * this.LANE; this.L = 2 * this.S + 2 * (2 * T + W); const n = Math.floor(this.L / gap); this.gap = this.L / n; const h = this.h = new Herd(n); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); this.who = Array.from({ length: n }, () => ({ j: (r() - .5) * .16, l: .17 + r() * .12, w: r() })); for (let i = 0; i < n; i++) h.add(0, 0, 0, 0, 'idle', { wear: r() < .3 ? 1 + Math.floor(r() * 7) : 0, tint: r(), look: .8, scale: .95 + r() * .1 });
    this.c = new Crowd(h, R.light, { live: true, crush: .3, code: R.crowdCode, defines: R.crowdDefines, uniforms: R.crowdUniforms, wears: [1, 2, 3, 4, 5, 6, 7] }); this.c.u.uShove.value.set(.35, .95, .9, 0); R.scene.add(this.c.group); R.crowds.push(this.c); this.place();
  }
  place() {
    const { h, S, T, L, LANE: A } = this, a = h.a, o = {}, W = Math.PI * A, idle = clip.idle, trot = clip.trot, V = this.v;
    if(this.guide && this.t-this.guide.at>12)this.guide=null;
    for (let i = 0; i < h.n; i++) {
      const q = this.who[i]; let u = (i * this.gap + this.t * V + q.j) % L, yaw = 0, walk = false; const k = i * 16;
      const up=u<S?u:-1;
      if (u < S) { this.at(u, -A + q.l, o); yaw = o.yaw; } else if ((u -= S) < T) { this.at(S + u, -A + q.l * (1 - u / T), o); yaw = o.yaw; walk = u > .3; } else if ((u -= T) < W) { const b = u / A; this.at(S + T + Math.sin(b) * A, -Math.cos(b) * A, o); yaw = o.yaw - b; walk = true; } else if ((u -= W) < T) { this.at(S + T - u, A - q.l * u / T, o); yaw = o.yaw + Math.PI; walk = u < T - .3; } else if ((u -= T) < S) { this.at(S - u, A - q.l, o); yaw = o.yaw + Math.PI; } else if ((u -= S) < T) { this.at(-u, A - q.l * (1 - u / T), o); yaw = o.yaw + Math.PI; walk = u > .3; } else if ((u -= T) < W) { const b = u / A; this.at(-T - Math.sin(b) * A, Math.cos(b) * A, o); yaw = o.yaw + Math.PI - b; walk = true; } else { u -= W; this.at(-T + u, -A + q.l * u / T, o); yaw = o.yaw; walk = u < T - .3; }
      a[k]=o.x;a[k+1]=o.y;a[k+2]=o.z;a[k+3]=yaw;
      if (this.c?.busy?.has(i)) continue; // cheering: leave him be
      let c=walk?trot:idle, phase=q.w;
      if(this.guide && up>=0){
        // A wave up the line with a pause in it long enough to look back.
        const guide=this.guide, age=this.t-guide.at, gap=up-(guide.s+age*V);
        const t=(age-Math.abs(gap-1.2)*.119-.13*q.w)/7.4;
        if(gap> -3 && gap<31 && t>0 && t<.997) {
          const k1=smooth(.025,.146,t)*(1-smooth(.788,.917,t));
          const show=smooth(.238,.38,t)*(1-smooth(.673,.79,t));
          a[k+3]=yaw+2.78*k1-.377*show;
          c=clip.usher;phase=t;
        }
      }
      a[k+4]=c.row;a[k+5]=c.n;a[k+7]=walk?c.speed*V/1.75:c.speed;a[k+6]=phase;
    }
    this.c.send();
  }
  tick(dt) { if (!this.still) { this.t += dt; this.runU.value = this.t * this.v; this.stairs(); this.place(); } }
  // take the player along
  carry(p,dt) {
    if(this.still)return null;
    const q=this.near(p.p.x,p.p.y,p.p.z);
    if(!q||Math.abs(q.lat)<.15||q.s<=0||q.s>=this.S)return null;
    const k=q.lat<0?1:-1, s=q.s+k*this.v*dt, o=this.at(s,q.lat,{});
    // Keep the bearing the player chose relative to the handrail. Running
    // around the curve should turn with the steps just as standing still does.
    const last=this.room.riding?.s;
    const prior=last!=null&&Math.abs(last-q.s)<.38?this.at(last,q.lat,{}).yaw:q.yaw;
    p.p.x=o.x;p.p.z=o.z;p.p.y+=o.y-q.y;p.eyeWas.y+=o.y-q.y;
    p.yaw=wrap(p.yaw+wrap(o.yaw-prior));
    return {s,lat:q.lat,up:k>0};
  }
}
