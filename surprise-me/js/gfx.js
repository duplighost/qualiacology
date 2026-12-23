// Renderer: one HDR scene pass, then contact shading, a macro lens, bloom and a grade.
import * as THREE from 'three';

// Softer shadows than stock: more taps on the same disk.
{
  const c = THREE.ShaderChunk;
  c.shadowmap_pars_fragment = c.shadowmap_pars_fragment.replace(
    /shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi \)[\s\S]*?\* 0\.2;/,
    `shadow = 0.0;
     for ( int i = 0; i < 20; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 20, phi ) * radius, shadowCoord.z ) );
     shadow /= 20.0;`
  );
}

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

const COMMON = `
  varying vec2 vUv;
  uniform float uNear, uFar;
  float lin( float d ){ return uNear * uFar / ( uFar - d * ( uFar - uNear ) ); }
  float ign( vec2 p ){ return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
`;

const AO = COMMON + `
  uniform sampler2D tDepth; uniform vec2 uPx; uniform vec2 uTan; uniform float uRadius;
  vec3 pos( vec2 uv ){ float z = lin( texture2D( tDepth, uv ).r ); return vec3( ( uv * 2.0 - 1.0 ) * uTan * z, -z ); }
  void main(){
    vec3 p = pos( vUv );
    vec3 r = pos( vUv + vec2( uPx.x, 0. ) ) - p, l = p - pos( vUv - vec2( uPx.x, 0. ) );
    vec3 u = pos( vUv + vec2( 0., uPx.y ) ) - p, d = p - pos( vUv - vec2( 0., uPx.y ) );
    vec3 dx = abs( r.z ) < abs( l.z ) ? r : l, dy = abs( u.z ) < abs( d.z ) ? u : d;
    vec3 n = normalize( cross( dx, dy ) );
    float rad = uRadius * mix( 1.0, 2.4, smoothstep( 3.0, 9.0, -p.z ) );
    float phi = ign( gl_FragCoord.xy ) * 6.2831853, occ = 0.0;
    vec2 k = rad / ( -p.z * uTan ) * 0.5;
    for ( int i = 0; i < 14; i++ ) {
      float a = ( float( i ) + 0.5 ) / 14.0, t = float( i ) * 2.3999632 + phi;
      vec3 v = pos( vUv + vec2( cos( t ), sin( t ) ) * k * sqrt( a ) ) - p;
      float vv = dot( v, v );
      occ += max( 0.0, dot( v, n ) - 0.006 * -p.z ) / ( vv + 0.0025 ) * smoothstep( rad * rad, 0.0, vv ) * sqrt( vv + 0.0001 );
    }
    gl_FragColor = vec4( clamp( 1.0 - occ / 14.0 * 2.1, 0.0, 1.0 ), -p.z, 0., 1. );
  }`;

const AOBLUR = COMMON + `
  uniform sampler2D tAO; uniform vec2 uPx;
  void main(){
    vec2 c = texture2D( tAO, vUv ).rg; float s = 0.0, w = 0.0;
    for ( int y = -2; y <= 2; y++ ) for ( int x = -2; x <= 2; x++ ) {
      vec2 q = texture2D( tAO, vUv + vec2( float( x ), float( y ) ) * uPx ).rg;
      float k = exp( -abs( q.g - c.g ) * 14.0 / c.g ); s += q.r * k; w += k;
    }
    gl_FragColor = vec4( s / w, 0., 0., 1. );
  }`;

// colour * contact shading, with signed blur size in alpha
const PRE = COMMON + `
  uniform sampler2D tColor, tDepth, tAO; uniform float uFocus, uAperture, uAOAmt; uniform vec2 uPx;
  void main(){
    vec3 c = vec3( 0. );
    c += texture2D( tColor, vUv + uPx * vec2( -.5, -.5 ) ).rgb; c += texture2D( tColor, vUv + uPx * vec2( .5, -.5 ) ).rgb;
    c += texture2D( tColor, vUv + uPx * vec2( -.5, .5 ) ).rgb; c += texture2D( tColor, vUv + uPx * vec2( .5, .5 ) ).rgb;
    c = min( max( c * .25, vec3( 0. ) ), vec3( 24. ) );
    float ao = mix( 1.0, texture2D( tAO, vUv ).r, uAOAmt );
    c *= mix( vec3( ao ), vec3( 1. ), .0 ) + ( 1. - ao ) * ao * clamp( c, 0., 1. ) * .5;
    float z = lin( texture2D( tDepth, vUv ).r );
    gl_FragColor = vec4( c, clamp( ( 1.0 / uFocus - 1.0 / z ) * uAperture, -1.0, 1.0 ) );
  }`;

const DOF = `
  varying vec2 vUv; uniform sampler2D tPre; uniform vec2 uPx; uniform float uMax;
  void main(){
    vec4 c = texture2D( tPre, vUv ); float cs = abs( c.a ) * uMax, tot = 1.0, near = 0.0, n = 0.0;
    vec3 col = c.rgb; float r = 0.8;
    for ( int i = 0; i < 90; i++ ) {
      if ( r > uMax ) break;
      float a = float( i ) * 2.3999632;
      vec4 s = texture2D( tPre, vUv + vec2( cos( a ), sin( a ) ) * uPx * r );
      float ss = abs( s.a ) * uMax; if ( s.a > c.a ) ss = min( ss, cs * 2.0 );
      float m = smoothstep( r - 0.5, r + 0.5, ss );
      col += mix( col / tot, s.rgb, m ); tot += 1.0; n += 1.0;
      if ( s.a < -0.04 ) near += m;
      r += 0.8 / r;
    }
    gl_FragColor = vec4( col / tot, max( smoothstep( 0.35, 1.3, cs ), clamp( near / max( n, 1. ) * 3.0, 0., 1. ) ) );
  }`;

const DOWN = `
  varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx;
  void main(){
    vec3 a = texture2D( tMap, vUv ).rgb * 4.0;
    a += texture2D( tMap, vUv + uPx * vec2( -1., -1. ) ).rgb; a += texture2D( tMap, vUv + uPx * vec2( 1., -1. ) ).rgb;
    a += texture2D( tMap, vUv + uPx * vec2( -1., 1. ) ).rgb; a += texture2D( tMap, vUv + uPx * vec2( 1., 1. ) ).rgb;
    gl_FragColor = vec4( a / 8.0, 1. );
  }`;
const UP = `
  varying vec2 vUv; uniform sampler2D tMap, tAdd; uniform vec2 uPx; uniform float uK;
  void main(){
    vec3 a = vec3( 0. );
    a += texture2D( tMap, vUv + uPx * vec2( -1., 0. ) ).rgb * 2.; a += texture2D( tMap, vUv + uPx * vec2( 1., 0. ) ).rgb * 2.;
    a += texture2D( tMap, vUv + uPx * vec2( 0., -1. ) ).rgb * 2.; a += texture2D( tMap, vUv + uPx * vec2( 0., 1. ) ).rgb * 2.;
    a += texture2D( tMap, vUv + uPx * vec2( -1., -1. ) ).rgb; a += texture2D( tMap, vUv + uPx * vec2( 1., -1. ) ).rgb;
    a += texture2D( tMap, vUv + uPx * vec2( -1., 1. ) ).rgb; a += texture2D( tMap, vUv + uPx * vec2( 1., 1. ) ).rgb;
    a += texture2D( tMap, vUv ).rgb * 4.;
    gl_FragColor = vec4( mix( texture2D( tAdd, vUv ).rgb, a / 16.0, uK ), 1. );
  }`;

const FINAL = COMMON + `
  uniform sampler2D tColor, tAO, tDof, tBloom; uniform vec2 uRes;
  uniform float uAOAmt, uBloom, uExp, uTime, uGrain, uVig, uSat, uCon, uFade, uZoom, uEncode, uDust, uWipeA, uWipeB, uSepia, uWarmth;
  uniform vec3 uTint, uLift, uFlash; uniform vec2 uCrop;
  float h21( vec2 p ){ p = fract( p * vec2( 234.34, 435.345 ) ); p += dot( p, p + 34.23 ); return fract( p.x * p.y ); }
  float vn( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
    return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + vec2( 1, 1 ) ), f.x ), f.y ); }
  float fbm( vec2 p ){ float a = 0., w = .5; for ( int i = 0; i < 4; i++ ){ a += w * vn( p ); p = p * 2.03 + 7.1; w *= .5; } return a; }
  // filmic curve that keeps painted colours painted
  vec3 curve( vec3 x ){
    const float P = 1.0, a = 1.02, m = 0.24, l = 0.42, c = 1.28, b = 0.0;
    float l0 = ( ( P - m ) * l ) / a, S0 = m + l0, S1 = m + a * l0, C2 = ( a * P ) / ( P - S1 ), CP = -C2 / P;
    vec3 w0 = 1. - smoothstep( vec3( 0. ), vec3( m ), x ), w2 = step( vec3( m + l0 ), x ), w1 = 1. - w0 - w2;
    vec3 T = m * pow( max( x, 0. ) / m, vec3( c ) ) + b, L = m + a * ( x - m ), S = P - ( P - S1 ) * exp( CP * ( x - S0 ) );
    return T * w0 + L * w1 + S * w2;
  }
  vec3 grab( vec2 uv ){
    float ao = mix( 1.0, texture2D( tAO, uv ).r, uAOAmt );
    vec3 s = min( max( texture2D( tColor, uv ).rgb, vec3( 0. ) ), vec3( 24. ) ); s *= ao + ( 1. - ao ) * ao * clamp( s, 0., 1. ) * .5;
    vec4 d = texture2D( tDof, uv );
    return mix( s, d.rgb, d.a );
  }
  void main(){
    vec2 uv = .5 + ( vUv - .5 ) * uCrop, c = uv - .5; float asp = uRes.x / uRes.y;
    vec3 col = grab( uv );
    if ( uZoom > .002 ) {
      vec3 z = col; for ( int i = 1; i < 9; i++ ) z += texture2D( tDof, .5 + c * ( 1. - uZoom * ( float( i ) + ign( gl_FragCoord.xy ) ) / 9. ) ).rgb;
      col = z / 9.;
    }
    col += texture2D( tBloom, uv ).rgb * uBloom;
    float r2 = dot( c, c ) * 1.6;
    if ( uDust > .001 ) {
      vec2 q = uv * vec2( asp, 1. );
      float n = fbm( q * 3.1 ) * .6 + fbm( q * 11. + 3. ) * .4, sp = smoothstep( .72, .8, vn( q * 60. ) ) * .35;
      float cover = clamp( .55 + n * .75 + sp, 0., 1. );
      float e = fbm( q * 7. + 9. ) * .09;
      float a = smoothstep( .0, .05, abs( uv.y - .60 + ( uv.x - .5 ) * .10 ) - .17 - e );
      float b = smoothstep( .0, .05, abs( uv.y - .36 - ( uv.x - .5 ) * .14 ) - .20 - e );
      float w1 = mix( 1., a, smoothstep( -.02, .02, uWipeA - uv.x ) );
      float w2 = mix( 1., b, smoothstep( -.02, .02, uWipeB - ( 1. - uv.x ) ) );
      float k = uDust * cover * w1 * w2;
      col = mix( col, vec3( .30, .255, .20 ) * ( .35 + dot( col, vec3( .33 ) ) * .55 ), k * .86 );
    }
    col *= uExp; col += uFlash;
    col = curve( col );
    float g = dot( col, vec3( .2126, .7152, .0722 ) );
    col = mix( vec3( g ), col, uSat );
    col = mix( col, g * vec3( 1.12, .98, .78 ), uSepia );
    col *= uTint;
    col = clamp( ( col - .5 ) * uCon + .5, 0., 1. );
    col = uLift + col * ( 1. - uLift );
    col *= mix( 1., smoothstep( 1.25, .12, r2 * uVig ), step( .001, uVig ) );
    col *= uFade;
    if ( uEncode > .5 ) {
      col = mix( col * 12.92, 1.055 * pow( max( col, 0. ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, col ) );
      float n = h21( gl_FragCoord.xy * .7131 + fract( uTime ) * 61.7 ) + h21( gl_FragCoord.xy * 1.317 - fract( uTime * 1.7 ) * 43.1 ) - 1.;
      col += n * uGrain * ( .35 + .65 * ( 1. - g ) );
    }
    gl_FragColor = vec4( col, 1. );
  }`;

export class Gfx {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping;
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.setPixelRatio(1);
    r.autoClear = true;
    this.quality = 1;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.fs = new THREE.Scene();
    this.fs.add(this.quad);
    const near = { value: 0.02 }, far = { value: 60 };
    const mk = (frag, u) => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false,
      uniforms: Object.assign({ uNear: near, uFar: far }, Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }]))),
    });
    const V2 = THREE.Vector2, V3 = THREE.Vector3;
    this.m = {
      ao: mk(AO, { tDepth: null, uPx: new V2(), uTan: new V2(), uRadius: 0.32 }),
      aob: mk(AOBLUR, { tAO: null, uPx: new V2() }),
      pre: mk(PRE, { tColor: null, tDepth: null, tAO: null, uFocus: 3, uAperture: 1, uAOAmt: 1, uPx: new V2() }),
      dof: mk(DOF, { tPre: null, uPx: new V2(), uMax: 10 }),
      down: mk(DOWN, { tMap: null, uPx: new V2() }),
      up: mk(UP, { tMap: null, tAdd: null, uPx: new V2(), uK: 0.6 }),
      fin: mk(FINAL, {
        tColor: null, tAO: null, tDof: null, tBloom: null, uRes: new V2(), uAOAmt: 1, uBloom: 0.09, uExp: 1, uTime: 0, uGrain: 0.028,
        uVig: 1, uSat: 1, uCon: 1, uFade: 1, uZoom: 0, uEncode: 1, uDust: 0, uWipeA: -1, uWipeB: -1, uSepia: 0, uWarmth: 0,
        uTint: new V3(1, 1, 1), uLift: new V3(), uFlash: new V3(), uCrop: new V2(1, 1),
      }),
    };
    // what the story is allowed to touch
    this.look = { focus: 3, aperture: 1.2, ao: 1, bloom: 0.09, exp: 1, vig: 0.9, sat: 1, con: 1, fade: 1, zoom: 0, dust: 0, wipeA: -1, wipeB: -1, sepia: 0, tint: new V3(1, 1, 1), lift: new V3(), flash: new V3() };
    this.near = near; this.far = far;
    this.w = 0;
  }

  size(cssW, cssH, dpr) {
    const cap = Math.min(1, Math.sqrt(3.9e6 / (cssW * cssH * dpr * dpr)));
    const s = dpr * cap * this.quality;
    const w = Math.max(320, Math.round(cssW * s)), h = Math.max(200, Math.round(cssH * s));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.r.setSize(w, h, false);
    for (const t of this.rts || []) t.dispose();
    const HF = THREE.HalfFloatType;
    const rt = (ww, hh, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, ww | 0), Math.max(1, hh | 0), Object.assign({ type: HF, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false }, o));
    this.scn = rt(w, h, { depthBuffer: true, samples: 4 });
    this.scn.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const hw = w / 2, hh = h / 2;
    this.aoA = rt(hw, hh, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.aoB = rt(hw, hh);
    this.pre = rt(hw, hh); this.dof = rt(hw, hh);
    this.mips = []; this.ups = [];
    let mw = hw / 2, mh = hh / 2;
    for (let i = 0; i < 6; i++) { this.mips.push(rt(mw, mh)); if (i < 5) this.ups.push(rt(mw, mh)); mw /= 2; mh /= 2; }
    this.rts = [this.scn, this.aoA, this.aoB, this.pre, this.dof, ...this.mips, ...this.ups];
  }

  pass(mat, target) {
    this.quad.material = mat;
    this.r.setRenderTarget(target);
    this.r.render(this.fs, this.cam);
  }

  render(scene, camera, time, out = null) {
    const { r, m, look: L, w, h } = this, sh = r.shadowMap;
    this.near.value = camera.near; this.far.value = camera.far;
    r.setRenderTarget(this.scn);
    r.render(scene, camera);
    const au = sh.autoUpdate; sh.autoUpdate = false;
    const px = 2 / w, py = 2 / h, t = Math.tan(camera.fov * Math.PI / 360);
    let u = m.ao.uniforms;
    u.tDepth.value = this.scn.depthTexture; u.uPx.value.set(px, py); u.uTan.value.set(t * camera.aspect, t);
    this.pass(m.ao, this.aoA);
    u = m.aob.uniforms; u.tAO.value = this.aoA.texture; u.uPx.value.set(px, py);
    this.pass(m.aob, this.aoB);
    u = m.pre.uniforms; u.tColor.value = this.scn.texture; u.tDepth.value = this.scn.depthTexture; u.tAO.value = this.aoB.texture;
    u.uFocus.value = L.focus; u.uAperture.value = L.aperture; u.uAOAmt.value = L.ao; u.uPx.value.set(1 / w, 1 / h);
    this.pass(m.pre, this.pre);
    u = m.dof.uniforms; u.tPre.value = this.pre.texture; u.uPx.value.set(px, py); u.uMax.value = Math.max(3, 7.5 * h / 1080);
    this.pass(m.dof, this.dof);
    let src = this.dof.texture, sw = w / 2, shh = h / 2;
    for (const mip of this.mips) {
      u = m.down.uniforms; u.tMap.value = src; u.uPx.value.set(1 / sw, 1 / shh);
      this.pass(m.down, mip); src = mip.texture; sw = mip.width; shh = mip.height;
    }
    for (let i = 4; i >= 0; i--) {
      u = m.up.uniforms; u.tMap.value = src; u.tAdd.value = this.mips[i].texture; u.uPx.value.set(1 / sw, 1 / shh);
      this.pass(m.up, this.ups[i]); src = this.ups[i].texture; sw = this.ups[i].width; shh = this.ups[i].height;
    }
    u = m.fin.uniforms;
    u.tColor.value = this.scn.texture; u.tAO.value = this.aoB.texture; u.tDof.value = this.dof.texture; u.tBloom.value = src;
    u.uRes.value.set(w, h); u.uAOAmt.value = L.ao; u.uBloom.value = L.bloom; u.uExp.value = L.exp; u.uTime.value = time % 97; u.uVig.value = L.vig;
    u.uSat.value = L.sat; u.uCon.value = L.con; u.uFade.value = L.fade; u.uZoom.value = L.zoom; u.uDust.value = L.dust; u.uWipeA.value = L.wipeA; u.uWipeB.value = L.wipeB;
    u.uSepia.value = L.sepia; u.uTint.value.copy(L.tint); u.uLift.value.copy(L.lift); u.uFlash.value.copy(L.flash);
    u.uEncode.value = 1;
    this.pass(m.fin, out);
    sh.autoUpdate = au;
    r.setRenderTarget(null);
  }

  // keep what the last frame looked like, for the wall
  snapshot(sepia = 0, zoom = 0.86) {
    const rt = new THREE.WebGLRenderTarget(480, 360, { type: THREE.HalfFloatType, depthBuffer: false });
    const u = this.m.fin.uniforms, z = u.uFade.value, s = u.uSepia.value;
    u.uEncode.value = 0; u.uFade.value = 1; u.uSepia.value = sepia; u.uFlash.value.set(0, 0, 0); u.uZoom.value = 0; const as = this.w / this.h, k = zoom; u.uCrop.value.set(k * Math.min(1, 4 / 3 / as), k * Math.min(1, as / (4 / 3)));
    this.pass(this.m.fin, rt);
    u.uEncode.value = 1; u.uFade.value = z; u.uSepia.value = s; u.uCrop.value.set(1, 1);
    this.r.setRenderTarget(null);
    rt.texture.minFilter = THREE.LinearFilter;
    return rt.texture;
  }
}
