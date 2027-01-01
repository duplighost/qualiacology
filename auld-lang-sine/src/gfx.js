// Auld Lang Sine — the light. A small WebGL2 renderer:
//
//   1. trail buffer (HDR): every frame it fades a little, then all fireworks are added on top,
//      so sparks leave streaks. Particles are stateless: each burst is one instance, and the vertex
//      shader works out where spark #n is from the burst's age alone.
//   2. bloom: the trail buffer is shrunk five times and added back up, giving glow and sky-shine.
//   3. composite: painted scenery (lit by the bloom, so bursts light the town and the water) + fireworks,
//      mirrored into the harbor with ripples.
//
// All passes use one convention: texture v = 0 is the TOP of the scene (y down, like the 2D canvas).
(function () {
  'use strict';
  const A = window.ALS, W = A.W, H = A.H, HOR = A.HOR;
  const GX = (A.gfx = { ok: false, info: {} });

  const NP = 420; // sparks per burst instance
  const MAXI = 1600; // instances per frame (bursts x sub-steps, rockets, lantern trails)
  const STRIDE = 16; // floats per instance
  const SUB = 3; // sub-steps per frame, so fast sparks draw unbroken streaks
  const SUB_ROCKET = 9; // rockets leave the barge at 2000 px/s: they need more
  const LEVELS = 5;
  const TUNE = (GX.tune = { fade: 4.8, gain: 0.5, exposure: 1.5, bloom: 0.2, light: 26, town: 70, reflect: 0.5 });

  let gl, cv, floatOK = false;
  let pPart, pFade, pDown, pUp, pComp, vaoTri, vaoPart, instBuf;
  const inst = new Float32Array(MAXI * STRIDE);
  let trail = null, levels = [], sceneTex = null;
  let vx = 0, vy = 0, vw = 2, vh = 2;

  const VS_TRI = `#version 300 es
out vec2 vUv; uniform float uFlip;
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=vec2(p.x,uFlip>0.5?1.0-p.y:p.y); gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;

  const FS_FADE = `#version 300 es
precision highp float; out vec4 o; uniform float uFade;
void main(){ o=vec4(0.0,0.0,0.0,uFade); }`;

  const FS_DOWN = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel;
void main(){ vec4 d=uTexel.xyxy*vec4(-1.0,-1.0,1.0,1.0);
  o=0.25*(texture(uTex,vUv+d.xy)+texture(uTex,vUv+d.zy)+texture(uTex,vUv+d.xw)+texture(uTex,vUv+d.zw)); }`;

  const FS_UP = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uK;
void main(){ vec2 d=uTexel;
  vec4 s=4.0*texture(uTex,vUv)
    +2.0*(texture(uTex,vUv+vec2(d.x,0.0))+texture(uTex,vUv-vec2(d.x,0.0))+texture(uTex,vUv+vec2(0.0,d.y))+texture(uTex,vUv-vec2(0.0,d.y)))
    +texture(uTex,vUv+d)+texture(uTex,vUv-d)+texture(uTex,vUv+vec2(d.x,-d.y))+texture(uTex,vUv+vec2(-d.x,d.y));
  o=s*(uK/16.0); }`;

  // One instance = one burst (or one rocket / lantern trail). iA: x, y, age, life · iB: radius, type, seed, gain
  // iC: hue, second hue (-1 none), spark count, size · iD: target x, target y, saturation, curve
  const VS_PART = `#version 300 es
precision highp float;
layout(location=0) in vec4 aR;
layout(location=1) in vec4 iA;
layout(location=2) in vec4 iB;
layout(location=3) in vec4 iC;
layout(location=4) in vec4 iD;
uniform vec2 uRes; uniform float uPx;
out vec4 vCol;
const float TAU=6.28318530718;
vec3 hsv(float h,float s,float v){ vec3 p=abs(fract(vec3(h)+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0); return v*mix(vec3(1.0),clamp(p-1.0,0.0,1.0),s); }
void main(){
  float age=iA.z, life=iA.w, R=iB.x, type=iB.y, seed=iB.z, gain=iB.w, id=float(gl_VertexID);
  gl_Position=vec4(2.0,2.0,0.0,1.0); gl_PointSize=1.0; vCol=vec4(0.0);
  if(id>=iC.z||age<0.0) return;
  vec4 r=fract(aR+seed*vec4(0.731,0.377,0.913,0.529));
  vec2 pos; float bright=1.0, size=iC.w, hue=iC.x, u=0.5;
  if(type>6.5){
    // 7: a rocket climbing to its burst point. 8: a lantern flying to its star. Both shed sparks behind them.
    float span=type<7.5?0.3:0.45, delay=r.x*r.x*span, te=age-delay;
    if(te<0.0||te>life) return;
    float s=te/life; vec2 P;
    if(type<7.5){ float e=1.0-(1.0-s)*(1.0-s); P=mix(iA.xy,iD.xy,e); }
    else { float e=s*s*(3.0-2.0*s); P=mix(iA.xy,iD.xy,e); P.x+=sin(s*3.14159265)*iD.w; }
    pos=P+vec2((r.y-0.5)*(type<7.5?18.0:46.0)*delay,(type<7.5?40.0:30.0)*delay+70.0*delay*delay)+(r.zw-0.5)*2.0;
    float k=1.0-delay/span;
    bright=k*k*(0.6+0.4*r.z);
    size*=0.6+0.8*k;
  } else {
    float lf=life*(0.72+0.28*r.w);
    if(age>lf) return;
    u=age/lf;
    float k=2.75, g=70.0, sp=R*k*(0.94+0.12*r.z);
    float uu=r.x*2.0-1.0, th=r.y*TAU, q=sqrt(max(0.0,1.0-uu*uu));
    vec2 dir=vec2(q*cos(th),q*sin(th)); float depth=uu;
    if(type<1.5){                       // 0 peony, 1 glitter: a full sphere, sometimes with a pistil of a second colour
      if(iC.y>=0.0&&id<iC.z*0.3){ hue=iC.y; sp*=0.5; }
    } else if(type<2.5){                // 2 willow: slow, heavy, long-lived gold
      k=1.45; g=150.0; sp=R*k*(0.5+0.5*r.z)*0.86;
    } else if(type<3.5){                // 3 ring, tilted in space, with a small core
      if(id<iC.z*0.78){
        float a=r.y*TAU, tilt=0.25+0.5*fract(seed*7.13), rot=seed*TAU; vec2 c=vec2(cos(a),sin(a)*tilt);
        dir=vec2(c.x*cos(rot)-c.y*sin(rot),c.x*sin(rot)+c.y*cos(rot)); depth=sin(a); sp=R*k*(0.97+0.06*r.z);
      } else { sp*=0.35; if(iC.y>=0.0) hue=iC.y; }
    } else if(type<4.5){                // 4 palm: a few thick arms
      float arms=9.0, a=(floor(r.y*arms)+0.5*fract(seed*3.7))/arms*TAU+(r.x-0.5)*0.07;
      dir=vec2(cos(a),sin(a)); depth=0.0; sp=R*k*(0.35+0.65*r.z); g=110.0; size*=1.25;
    } else {                            // 6 spark: a small quick puff
      k=4.0; g=40.0; sp=R*k*(0.3+0.7*r.z);
    }
    float e=(1.0-exp(-k*age))/k;       // closed form for drag, so no per-spark state is kept anywhere
    pos=iA.xy+dir*sp*e+vec2(0.0,g*(age-e)/k);
    bright=pow(1.0-u,1.15)*(0.8+0.2*depth);
    if(type>0.5&&type<1.5){ float tw=step(0.45,fract(r.w*17.0+age*(9.0+6.0*r.x))); bright*=mix(1.0,0.25+1.6*tw,smoothstep(0.35,0.6,u)); }
    if(type>1.5&&type<2.5) bright=pow(1.0-u,1.1)*0.85;
    size*=(0.75+0.25*depth)*(1.0-0.45*u);
  }
  vec3 col=hsv(hue/360.0,iD.z,1.0);
  col=mix(vec3(1.0,0.95,0.85),col,smoothstep(0.0,0.14,u));       // white-hot at birth
  col=mix(col,vec3(1.0,0.32,0.08),smoothstep(0.72,1.0,u)*0.7);   // embers at the end
  vCol=vec4(col,bright*gain);
  gl_Position=vec4(pos/uRes*2.0-1.0,0.0,1.0);
  gl_PointSize=max(1.5,size*uPx*2.2);
}`;

  const FS_PART = `#version 300 es
precision highp float; in vec4 vCol; out vec4 o;
void main(){ vec2 d=gl_PointCoord*2.0-1.0; o=vec4(vCol.rgb*(vCol.a*exp(-dot(d,d)*4.0)),1.0); }`;

  const FS_COMP = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene,uTrail,uBloom,uWide,uFar;
uniform float uTime,uHor,uExposure,uBloomK,uLight,uReflect,uTown;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 uv=vUv; vec3 scene,fw,wide;
  if(uv.y<uHor){
    scene=texture(uScene,uv).rgb;
    fw=texture(uTrail,uv).rgb+texture(uBloom,uv).rgb*uBloomK;
    wide=texture(uWide,uv).rgb;
  } else {
    // the harbor: the painted reflection shimmers, and the whole sky show is mirrored (squeezed) into it
    float d=(uv.y-uHor)/(1.0-uHor);
    float rip=(sin(uv.y*520.0+uTime*2.3)*0.0012+sin(uv.y*173.0-uTime*1.5)*0.0028+sin(uv.y*61.0+uTime*0.8)*0.004*d)*(0.3+d);
    scene=texture(uScene,vec2(uv.x+rip*0.7,uv.y)).rgb;
    vec2 m=vec2(uv.x+rip*1.6,uHor-d*uHor*0.96-0.004);
    fw=(texture(uTrail,m).rgb+texture(uBloom,m).rgb*(uBloomK*2.2)+texture(uBloom,m+vec2(rip*3.0,0.02)).rgb*uBloomK)*(uReflect*(1.0-0.45*d));
    wide=texture(uWide,vec2(uv.x,uHor-0.03)).rgb*(0.8-0.4*d);
  }
  // how much light is falling from the sky above this column: a broad average of the smallest bloom level
  vec3 sky=vec3(0.0);
  if(uv.y>0.48){
    for(int i=-2;i<=2;i++){ float x=uv.x+float(i)*0.07, w=1.0-abs(float(i))*0.3; sky+=w*(texture(uFar,vec2(x,0.14)).rgb+texture(uFar,vec2(x,0.34)).rgb+texture(uFar,vec2(x,0.54)).rgb); }
    sky*=(1.0/9.6)*smoothstep(0.48,0.6,uv.y);
  }
  vec3 lit=scene*(1.0+min(wide*uLight+sky*uTown,vec3(2.6)))+wide*0.09+sky*0.25;   // bursts light the town, the water and the air (capped, so a full sky does not bleach the roofs)
  vec3 t=1.0-exp(-fw*uExposure);                // fireworks burn out to white, softly
  vec3 col=lit+t-lit*t;
  float v=length((uv-0.5)*vec2(1.0,0.8)); col*=1.0-0.26*smoothstep(0.45,0.95,v);
  col+=(hash(gl_FragCoord.xy+fract(uTime)*91.0)-0.5)/255.0;   // dither the dark gradients
  o=vec4(col,1.0);
}`;

  function program(vs, fs, names) {
    const mk = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {};
    for (const n of names) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  }

  function target(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (floatOK) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb, w, h, ok };
  }
  function freeTarget(t) { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } }

  GX.init = function (canvas) {
    cv = canvas;
    try {
      gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) return false;
      floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
      if (floatOK) { const probe = target(4, 4); if (!probe.ok) floatOK = false; freeTarget(probe); }
      pPart = program(VS_PART, FS_PART, ['uRes', 'uPx']);
      pFade = program(VS_TRI, FS_FADE, ['uFade', 'uFlip']);
      pDown = program(VS_TRI, FS_DOWN, ['uTex', 'uTexel', 'uFlip']);
      pUp = program(VS_TRI, FS_UP, ['uTex', 'uTexel', 'uK', 'uFlip']);
      pComp = program(VS_TRI, FS_COMP, ['uScene', 'uTrail', 'uBloom', 'uWide', 'uFar', 'uTime', 'uHor', 'uExposure', 'uBloomK', 'uLight', 'uReflect', 'uTown', 'uFlip']);

      vaoTri = gl.createVertexArray();
      vaoPart = gl.createVertexArray();
      gl.bindVertexArray(vaoPart);
      const rb = gl.createBuffer(), rd = new Float32Array(NP * 4);
      for (let i = 0; i < rd.length; i++) rd[i] = Math.random();
      gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, rd, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
      gl.bindVertexArray(null);

      sceneTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([2, 3, 8, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.disable(gl.DEPTH_TEST);
      GX.ok = true;
    } catch (e) {
      console.error('WebGL setup failed:', e);
      GX.ok = false;
    }
    return GX.ok;
  };

  // Call when the canvas backing size changes. The scene is letterboxed to 16:9 inside it.
  GX.resize = function () {
    if (!GX.ok) return;
    const s = Math.min(cv.width / W, cv.height / H);
    vw = Math.max(2, Math.round(W * s)); vh = Math.max(2, Math.round(H * s));
    vx = Math.floor((cv.width - vw) / 2); vy = Math.floor((cv.height - vh) / 2);
    const tw = Math.min(vw, 2560), th = Math.round((tw * H) / W);
    if (trail && trail.w === tw && trail.h === th) return;
    freeTarget(trail); levels.forEach(freeTarget);
    trail = target(tw, th);
    levels = [trail];
    for (let i = 1; i <= LEVELS; i++) levels.push(target(Math.max(2, tw >> i), Math.max(2, th >> i)));
    levels.shift();
    GX.info = { float: floatOK, trail: tw + 'x' + th, view: vw + 'x' + vh };
  };

  GX.uploadScene = function (canvas) {
    if (!GX.ok) return;
    gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  };

  GX.clearTrails = function () {
    if (!GX.ok || !trail) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, trail.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  };

  function tri() { gl.bindVertexArray(vaoTri); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  // f: { t (game time), dt, time (seconds, for ripples), fx: bursts, rockets: shells in flight or just spent, lifts: lanterns flying to their stars }
  GX.render = function (f) {
    if (!GX.ok || !trail) return;
    const dt = f.dt, dtn = Math.min(3, dt * 60);
    let n = 0;
    const put = (x, y, age, life, R, type, seed, gain, h1, h2, count, size, tx, ty, sat, curve) => {
      if (n >= MAXI) return;
      const o = n++ * STRIDE;
      inst[o] = x; inst[o + 1] = y; inst[o + 2] = age; inst[o + 3] = life;
      inst[o + 4] = R; inst[o + 5] = type; inst[o + 6] = seed; inst[o + 7] = gain;
      inst[o + 8] = h1; inst[o + 9] = h2; inst[o + 10] = count; inst[o + 11] = size;
      inst[o + 12] = tx; inst[o + 13] = ty; inst[o + 14] = sat; inst[o + 15] = curve;
    };
    // brightness is normalised by frame time, so 60 Hz and 144 Hz screens look the same
    const g = (TUNE.gain * dtn) / SUB;
    for (const b of f.fx) for (let j = 0; j < SUB; j++) { const age = f.t - b.t0 - (dt * j) / SUB; if (age >= 0) put(b.x, b.y, age, b.life, b.R, b.type, b.seed, b.gain * g, b.hue1, b.hue2, Math.min(NP, b.count), b.size, 0, 0, b.sat, 0); }
    const gr = (TUNE.gain * dtn) / SUB_ROCKET;
    for (const r of f.rockets) for (let j = 0; j < SUB_ROCKET; j++) put(r.x0, r.y0, f.t - r.t0 - (dt * j) / SUB_ROCKET, r.t1 - r.t0, 0, 7, (r.x * 0.013) % 1, gr * (r.kind === 'grand' ? 1.5 : 0.9), r.kind === 'auto' ? 30 : 42, -1, r.kind === 'grand' ? 140 : 70, 2, r.x, r.y, 0.6, 0);
    for (const L of f.lifts) for (let j = 0; j < SUB; j++) put(L.sx, L.sy, L.lt - (dt * j) / SUB, L.ld, 0, 8, (L.sx * 0.017) % 1, g * 0.8, 44, -1, 70, 1.9, L.tx, L.ty, 0.5, L.curve);

    gl.bindFramebuffer(gl.FRAMEBUFFER, trail.fb);
    gl.viewport(0, 0, trail.w, trail.h);
    gl.enable(gl.BLEND);
    gl.useProgram(pFade.p); gl.uniform1f(pFade.u.uFlip, 0); gl.uniform1f(pFade.u.uFade, Math.exp(-dt * TUNE.fade));
    gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
    tri();
    if (n) {
      gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, n * STRIDE);
      gl.useProgram(pPart.p); gl.uniform2f(pPart.u.uRes, W, H); gl.uniform1f(pPart.u.uPx, trail.w / W);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vaoPart);
      gl.drawArraysInstanced(gl.POINTS, 0, NP, n);
    }

    // bloom: down the pyramid, then back up, adding as we go
    gl.disable(gl.BLEND);
    gl.useProgram(pDown.p); gl.uniform1i(pDown.u.uTex, 0); gl.uniform1f(pDown.u.uFlip, 0);
    gl.activeTexture(gl.TEXTURE0);
    let src = trail;
    for (const lv of levels) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, lv.fb); gl.viewport(0, 0, lv.w, lv.h);
      gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform2f(pDown.u.uTexel, 1 / src.w, 1 / src.h);
      tri();
      src = lv;
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pUp.p); gl.uniform1i(pUp.u.uTex, 0); gl.uniform1f(pUp.u.uFlip, 0);
    for (let i = levels.length - 2; i >= 0; i--) {
      const dst = levels[i], s2 = levels[i + 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, s2.tex); gl.uniform2f(pUp.u.uTexel, 1 / s2.w, 1 / s2.h); gl.uniform1f(pUp.u.uK, 1.0);
      tri();
    }

    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0.008, 0.012, 0.03, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.viewport(vx, vy, vw, vh);
    gl.useProgram(pComp.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trail.tex);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, levels[0].tex);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, levels[Math.min(2, levels.length - 1)].tex);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, levels[levels.length - 1].tex);
    gl.activeTexture(gl.TEXTURE0);
    const u = pComp.u;
    gl.uniform1i(u.uScene, 0); gl.uniform1i(u.uTrail, 1); gl.uniform1i(u.uBloom, 2); gl.uniform1i(u.uWide, 3); gl.uniform1i(u.uFar, 4); gl.uniform1f(u.uTown, TUNE.town);
    gl.uniform1f(u.uFlip, 1); gl.uniform1f(u.uTime, f.time % 1000); gl.uniform1f(u.uHor, HOR / H);
    gl.uniform1f(u.uExposure, TUNE.exposure); gl.uniform1f(u.uBloomK, TUNE.bloom); gl.uniform1f(u.uLight, TUNE.light); gl.uniform1f(u.uReflect, TUNE.reflect);
    tri();
    GX.info.instances = n;
  };
})();
