import { STAGES, generateRouteModules } from '../content/stages.js';
import {
  mat4Compose,
  mat4LookAt,
  mat4Perspective,
} from './math3d.js';
import {
  createBox,
  createCylinder,
  createOctahedron,
  createTorus,
} from './meshes.js';

const VERTEX_SHADER = `#version 300 es
precision highp float;
in vec3 a_position;
in vec3 a_normal;
uniform mat4 u_model;
uniform mat4 u_view;
uniform mat4 u_projection;
out vec3 v_normal;
out vec3 v_world;
out float v_depth;
void main() {
  vec4 world = u_model * vec4(a_position, 1.0);
  vec4 view = u_view * world;
  v_world = world.xyz;
  v_normal = normalize(mat3(u_model) * a_normal);
  v_depth = max(0.0, -view.z);
  gl_Position = u_projection * view;
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 v_normal;
in vec3 v_world;
in float v_depth;
uniform vec3 u_color;
uniform vec3 u_emissive;
uniform vec3 u_fogColor;
uniform vec3 u_lightDir;
uniform vec3 u_cameraPos;
uniform float u_fogNear;
uniform float u_fogFar;
uniform float u_alpha;
uniform float u_unlit;
uniform float u_time;
out vec4 outColor;
void main() {
  vec3 normal = normalize(v_normal);
  vec3 light = normalize(-u_lightDir);
  float diffuse = max(dot(normal, light), 0.0);
  vec3 viewDir = normalize(u_cameraPos - v_world);
  float rim = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);
  float shimmer = 0.5 + 0.5 * sin(u_time * 2.1 + v_world.z * 0.12 + v_world.x * 0.35);
  vec3 lit = u_color * (0.18 + diffuse * 0.82);
  lit += u_color * rim * (0.18 + shimmer * 0.08);
  lit = mix(lit, u_color, u_unlit);
  lit += u_emissive;
  float fog = smoothstep(u_fogNear, u_fogFar, v_depth);
  vec3 color = mix(lit, u_fogColor, fog);
  float dither = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453) - 0.5) / 255.0;
  color += dither;
  color = pow(max(color, 0.0), vec3(0.454545));
  outColor = vec4(color, u_alpha * (1.0 - fog * 0.25));
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || 'shader compile failed';
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function link(gl, vertexSource, fragmentSource) {
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) || 'program link failed';
    gl.deleteProgram(program);
    throw new Error(message);
  }
  return program;
}

function uploadMesh(gl, program, data) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.positions), gl.STATIC_DRAW);
  const positionLocation = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);

  const normalBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data.normals), gl.STATIC_DRAW);
  const normalLocation = gl.getAttribLocation(program, 'a_normal');
  gl.enableVertexAttribArray(normalLocation);
  gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);

  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  const maxIndex = Math.max(...data.indices);
  const indexType = maxIndex > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  const IndexArray = indexType === gl.UNSIGNED_INT ? Uint32Array : Uint16Array;
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new IndexArray(data.indices), gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  return {
    vao,
    positionBuffer,
    normalBuffer,
    indexBuffer,
    count: data.indices.length,
    indexType,
  };
}

function colorScale(color, factor) {
  return color.map((component) => component * factor);
}

function withAlpha(color, alpha = 1) {
  return { color, alpha };
}

function entityColor(stage, type) {
  if (['mine', 'hunter', 'mirror-shot'].includes(type)) return stage.palette.danger;
  if (['shield', 'gatekeeper'].includes(type)) return stage.palette.accent;
  if (['ribbon', 'mirror'].includes(type)) return stage.palette.primary;
  return stage.palette.neutral;
}

function makeParticle(event, stage, index, count) {
  const angle = (index / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
  const speed = 1.5 + Math.random() * 4.5;
  const type = event.type;
  const color = type === 'player-hit' || type === 'player-dead'
    ? stage.palette.danger
    : type === 'secret' || type === 'upgrade-applied'
      ? stage.palette.accent
      : type.startsWith('echo') || type === 'projectile-cut'
        ? stage.palette.primary
        : stage.palette.neutral;
  return {
    x: Number(event.x ?? event.fromX ?? 0),
    y: Number(event.y ?? event.fromY ?? 0),
    z: Number(event.z ?? 0),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    vz: (Math.random() - 0.5) * speed * 1.6,
    life: 0.35 + Math.random() * 0.65,
    maxLife: 0.35 + Math.random() * 0.65,
    scale: 0.035 + Math.random() * 0.09,
    color,
  };
}

export function createRenderer(canvas, settings = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL2 is required to run VELOCITY OF TWO.');

  const program = link(gl, VERTEX_SHADER, FRAGMENT_SHADER);
  const meshData = {
    box: uploadMesh(gl, program, createBox(1, 1, 1)),
    octa: uploadMesh(gl, program, createOctahedron(1)),
    torus: uploadMesh(gl, program, createTorus(1, 0.18, 28, 10)),
    thickTorus: uploadMesh(gl, program, createTorus(1, 0.34, 28, 12)),
    cylinder: uploadMesh(gl, program, createCylinder(1, 1, 20)),
  };
  const uniforms = Object.fromEntries([
    'u_model', 'u_view', 'u_projection', 'u_color', 'u_emissive', 'u_fogColor',
    'u_lightDir', 'u_cameraPos', 'u_fogNear', 'u_fogFar', 'u_alpha', 'u_unlit', 'u_time',
  ].map((name) => [name, gl.getUniformLocation(program, name)]));

  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const routeCache = STAGES.map((stage, index) => generateRouteModules(index, 0x5017 + index * 97, 112));
  const particles = [];
  let lastEventId = 0;
  let lastTime = 0;
  let shake = 0;
  let quality = settings.quality || 'auto';
  let effectiveQuality = quality === 'low' ? 'low' : 'high';
  let fpsAccumulator = 0;
  let fpsFrames = 0;
  let fps = 60;
  let disposed = false;
  let drawCalls = 0;
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    if (disposed) return false;
    const rect = canvas.getBoundingClientRect();
    const requested = settings.quality === 'low' ? 1 : Math.min(1.65, globalThis.devicePixelRatio || 1);
    const nextWidth = Math.max(1, Math.round(rect.width * requested));
    const nextHeight = Math.max(1, Math.round(rect.height * requested));
    if (canvas.width === nextWidth && canvas.height === nextHeight) return false;
    canvas.width = nextWidth;
    canvas.height = nextHeight;
    width = nextWidth;
    height = nextHeight;
    dpr = requested;
    gl.viewport(0, 0, width, height);
    return true;
  }

  function setSettings(nextSettings = {}) {
    settings = { ...settings, ...nextSettings };
    quality = settings.quality || 'auto';
    effectiveQuality = quality === 'low' ? 'low' : 'high';
    resize();
  }

  function draw(meshName, position, rotation, scale, color, emissive = [0, 0, 0], alpha = 1, unlit = 0) {
    const mesh = meshData[meshName];
    if (!mesh || alpha <= 0.001) return;
    const model = mat4Compose(position, rotation, scale);
    gl.uniformMatrix4fv(uniforms.u_model, false, new Float32Array(model));
    gl.uniform3fv(uniforms.u_color, color);
    gl.uniform3fv(uniforms.u_emissive, emissive);
    gl.uniform1f(uniforms.u_alpha, alpha);
    gl.uniform1f(uniforms.u_unlit, unlit);
    if (alpha < 0.999) gl.depthMask(false);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, mesh.indexType, 0);
    gl.bindVertexArray(null);
    if (alpha < 0.999) gl.depthMask(true);
    drawCalls += 1;
  }

  function glow(meshName, position, rotation, scale, color, intensity = 0.12) {
    const glowScale = scale.map((value) => value * 1.2);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    draw(meshName, position, rotation, glowScale, colorScale(color, 0.45), colorScale(color, 0.5), intensity, 1);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  function wrappedZ(baseZ, travel, loopLength) {
    let z = baseZ + travel;
    while (z > 10) z -= loopLength;
    while (z < -loopLength + 10) z += loopLength;
    return z;
  }

  function drawFloor(stage, snapshot) {
    const travel = snapshot.stageTime * snapshot.worldSpeed;
    const segment = 5.8;
    const offset = travel % segment;
    const floorColor = colorScale(stage.palette.secondary, 0.36);
    for (let index = 0; index < 18; index += 1) {
      const z = 7 - index * segment + offset;
      draw('box', [0, -3.32, z], [0, 0, 0], [10.8, 0.12, 4.6], floorColor, [0, 0, 0], 0.72);
      draw('box', [-5.2, -2.65, z], [0, 0, 0], [0.11, 0.16, 4.8], stage.palette.primary, colorScale(stage.palette.primary, 0.75), 0.78, 1);
      draw('box', [5.2, -2.65, z], [0, 0, 0], [0.11, 0.16, 4.8], stage.palette.primary, colorScale(stage.palette.primary, 0.75), 0.78, 1);
      if (index % 2 === 0) {
        draw('box', [0, 3.6, z], [0, 0, 0], [11.2, 0.05, 0.15], stage.palette.secondary, colorScale(stage.palette.secondary, 0.25), 0.45);
      }
    }
  }

  function drawModule(stage, module, z, time) {
    const color = stage.palette[module.colorRole] || stage.palette.secondary;
    const rotation = module.rotation + module.spin * time;
    const position = [module.x, module.y, z];
    const s = module.scale;
    const kind = module.kind;

    if (/arch|ring|halo|aperture|crown|wheel|gate/.test(kind)) {
      const scale = [s[0] * (module.side === 0 ? 4.4 : 1.2), s[1] * (module.side === 0 ? 4.4 : 1.2), s[2] * 0.8];
      draw(kind.includes('furnace') ? 'thickTorus' : 'torus', position, [module.tilt, 0, rotation], scale, color, colorScale(color, 0.24), 0.92);
      if (kind.includes('turbine') || kind.includes('wheel') || kind.includes('fan')) {
        for (let blade = 0; blade < 4; blade += 1) {
          draw('box', position, [0, 0, rotation + blade * Math.PI / 2], [s[0] * 1.6, 0.12, 0.18], colorScale(color, 0.8), [0, 0, 0], 0.72);
        }
      }
      glow('torus', position, [module.tilt, 0, rotation], scale, color, 0.07);
    } else if (/pylon|spire|pillar|monolith|piston/.test(kind)) {
      draw(kind.includes('piston') ? 'cylinder' : 'box', position, [module.tilt, rotation * 0.3, rotation], [s[0], s[1] * 2.8, s[2]], color, colorScale(color, 0.12), 0.94);
      draw('octa', [module.x, module.y + s[1] * 1.5, z], [time * 0.2, rotation, 0], [0.25, 0.25, 0.25], stage.palette.accent, colorScale(stage.palette.accent, 0.55), 0.9, 1);
    } else if (/rib|root|chain/.test(kind)) {
      draw('cylinder', position, [Math.PI / 2 + module.tilt, rotation, 0], [s[0] * 0.3, s[1] * 3.6, s[2] * 0.3], color, colorScale(color, 0.1), 0.88);
      draw('torus', [module.x, module.y, z - s[1] * 1.5], [module.tilt, 0, rotation], [s[0] * 1.2, s[0] * 1.2, s[2]], colorScale(color, 0.7), [0, 0, 0], 0.65);
    } else {
      draw('box', position, [module.tilt, rotation * 0.35, rotation], [s[0] * 1.6, s[1], s[2] * 2.2], color, colorScale(color, 0.08), 0.9);
      if (/cage|frame|balance/.test(kind)) {
        draw('box', [module.x, module.y + s[1] * 1.1, z], [0, 0, rotation], [s[0] * 2.4, 0.12, 0.12], stage.palette.accent, colorScale(stage.palette.accent, 0.4), 0.82);
      }
    }
  }

  function drawEnvironment(stage, snapshot) {
    drawFloor(stage, snapshot);
    const modules = routeCache[snapshot.stageIndex] || routeCache[0];
    const travel = snapshot.stageTime * snapshot.worldSpeed;
    const loopLength = 14 + modules.length * (7.2 + snapshot.stageIndex * 0.35);
    const maxModules = effectiveQuality === 'low' ? 52 : modules.length;
    let shown = 0;
    for (const module of modules) {
      const z = wrappedZ(module.z, travel, loopLength);
      if (z < -100 || z > 9) continue;
      drawModule(stage, module, z, snapshot.totalTime);
      shown += 1;
      if (shown >= maxModules) break;
    }

    const sparkleCount = effectiveQuality === 'low' ? 16 : 34;
    for (let index = 0; index < sparkleCount; index += 1) {
      const seed = index * 17.13 + snapshot.stageIndex * 31.7;
      const z = wrappedZ(-12 - index * 5.5, travel * 0.35, 210);
      const x = Math.sin(seed) * (6.5 + (index % 4));
      const y = Math.cos(seed * 1.37) * 4.5;
      const scale = 0.025 + (index % 3) * 0.012;
      draw('octa', [x, y, z], [snapshot.totalTime + seed, seed, 0], [scale, scale, scale], stage.palette.primary, colorScale(stage.palette.primary, 0.9), 0.75, 1);
    }
  }

  function drawCraft(stage, player, time, alpha = 1, ghost = false) {
    const position = [player.x, player.y, 0];
    const leanZ = -(player.vx || 0) * 0.035;
    const leanX = (player.vy || 0) * 0.028;
    const primary = ghost ? colorScale(stage.palette.primary, 0.7) : stage.palette.primary;
    const accent = ghost ? colorScale(stage.palette.accent, 0.55) : stage.palette.accent;
    draw('octa', position, [leanX, time * 0.8, leanZ], [0.34, 0.22, 0.72], primary, colorScale(primary, 0.42), alpha);
    draw('box', [player.x - 0.48, player.y, 0.1], [0, -0.12, leanZ], [0.72, 0.07, 0.3], primary, colorScale(primary, 0.22), alpha);
    draw('box', [player.x + 0.48, player.y, 0.1], [0, 0.12, leanZ], [0.72, 0.07, 0.3], primary, colorScale(primary, 0.22), alpha);
    draw('torus', [player.x, player.y, 0.42], [Math.PI / 2, 0, time * 1.8], [0.45, 0.45, 0.45], accent, colorScale(accent, 0.75), alpha * 0.88, 1);
    glow('octa', position, [leanX, time * 0.8, leanZ], [0.42, 0.3, 0.86], primary, alpha * 0.13);
    for (let trail = 1; trail <= (effectiveQuality === 'low' ? 3 : 6); trail += 1) {
      const t = trail / 6;
      draw('box', [player.x - (player.vx || 0) * 0.012 * trail, player.y - (player.vy || 0) * 0.012 * trail, 0.35 + trail * 0.48], [0, 0, leanZ], [0.055 * (1 - t * 0.5), 0.055 * (1 - t * 0.5), 0.35 + trail * 0.08], primary, colorScale(primary, 0.45), alpha * (0.3 - t * 0.035), 1);
    }
  }

  function drawEcho(stage, snapshot) {
    const echo = snapshot.player.echo;
    if (!echo.active) return;
    drawCraft(stage, {
      ...snapshot.player,
      x: echo.anchorX,
      y: echo.anchorY,
      vx: 0,
      vy: 0,
    }, snapshot.totalTime * -0.7, 0.42, true);
    const dx = snapshot.player.x - echo.anchorX;
    const dy = snapshot.player.y - echo.anchorY;
    const length = Math.hypot(dx, dy);
    if (length > 0.03) {
      const midpoint = [(snapshot.player.x + echo.anchorX) / 2, (snapshot.player.y + echo.anchorY) / 2, 0.12];
      const angle = Math.atan2(dy, dx);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      draw('box', midpoint, [0, 0, angle], [length, echo.lineRadius * 0.42, echo.lineRadius * 0.34], stage.palette.primary, colorScale(stage.palette.primary, 1.15), 0.8, 1);
      draw('box', midpoint, [0, 0, angle], [length * 1.02, echo.lineRadius * 1.8, echo.lineRadius * 1.2], colorScale(stage.palette.primary, 0.2), colorScale(stage.palette.primary, 0.5), 0.12, 1);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  function drawEnemy(stage, enemy, time) {
    const color = entityColor(stage, enemy.type);
    const position = [enemy.x, enemy.y, enemy.z];
    const pulse = 1 + Math.sin(time * 4 + enemy.id) * 0.07;
    if (enemy.type === 'shield') {
      draw('box', position, [time * 0.45, time * 0.28, time * 0.6], [0.48, 0.48, 0.48], color, colorScale(color, 0.18));
      draw('torus', position, [Math.PI / 2, time * 0.6, 0], [0.9 * pulse, 0.9 * pulse, 0.9 * pulse], stage.palette.accent, colorScale(stage.palette.accent, 0.42), 0.72, 1);
    } else if (enemy.type === 'gatekeeper') {
      draw('box', position, [0, time * 0.42, Math.PI / 4], [0.62, 0.62, 0.62], color, colorScale(color, 0.16));
      draw('torus', position, [0, time * 0.85, 0], [0.78, 0.78, 0.78], stage.palette.danger, colorScale(stage.palette.danger, 0.3), 0.72);
    } else if (enemy.type === 'ribbon') {
      draw('torus', position, [time * 0.7, time * 0.38, enemy.phase || 0], [0.62, 1.05, 0.42], color, colorScale(color, 0.3), 0.9);
      draw('octa', position, [time, 0, 0], [0.24, 0.24, 0.24], stage.palette.danger, colorScale(stage.palette.danger, 0.35));
    } else if (enemy.type === 'mine') {
      draw('octa', position, [time * 1.8, time * 1.4, time], [0.58, 0.58, 0.58], color, colorScale(color, 0.38));
      draw('torus', position, [Math.PI / 2, time, 0], [0.78 * pulse, 0.78 * pulse, 0.78 * pulse], stage.palette.danger, colorScale(stage.palette.danger, 0.38), 0.75);
    } else if (enemy.type === 'hunter') {
      draw('cylinder', position, [Math.PI / 2, 0, time * 1.3], [0.3, 0.8, 0.3], color, colorScale(color, 0.24));
      draw('octa', [enemy.x, enemy.y, enemy.z + 0.45], [time, time, 0], [0.26, 0.26, 0.35], stage.palette.danger, colorScale(stage.palette.danger, 0.42));
    } else if (enemy.type === 'mirror') {
      draw('octa', [enemy.x - 0.27, enemy.y, enemy.z], [time, time * 0.6, 0], [0.4, 0.4, 0.52], color, colorScale(color, 0.32), 0.88);
      draw('octa', [enemy.x + 0.27, enemy.y, enemy.z], [-time, -time * 0.6, 0], [0.4, 0.4, 0.52], stage.palette.danger, colorScale(stage.palette.danger, 0.18), 0.88);
    } else {
      draw('octa', position, [time * 1.2, time * 0.75, time * 0.4], [0.42, 0.42, 0.52], color, colorScale(color, 0.25));
      draw('torus', position, [0, time, 0], [0.58 * pulse, 0.58 * pulse, 0.58 * pulse], stage.palette.secondary, colorScale(stage.palette.secondary, 0.25), 0.68);
    }
    glow('octa', position, [0, 0, 0], [enemy.radius || 0.45, enemy.radius || 0.45, enemy.radius || 0.45], color, 0.06);
  }

  function drawBoss(stage, boss, time) {
    if (!boss) return;
    const position = [boss.x, boss.y, boss.z];
    const phaseScale = 1 + boss.phase * 0.08;
    const primary = boss.phase === 3 ? stage.palette.danger : stage.palette.accent;
    draw('thickTorus', position, [time * 0.18, time * 0.32, time * 0.21], [2.25 * phaseScale, 2.25 * phaseScale, 2.25 * phaseScale], primary, colorScale(primary, 0.28), 0.96);
    draw('octa', position, [time * -0.45, time * 0.36, time * 0.28], [1.25, 1.25, 1.65], stage.palette.primary, colorScale(stage.palette.primary, 0.42), 0.95);
    const satellites = 4 + boss.phase * 2;
    for (let index = 0; index < satellites; index += 1) {
      const angle = time * (0.55 + boss.phase * 0.12) + index * (Math.PI * 2 / satellites);
      const radius = 2.8 + boss.phase * 0.25;
      const x = boss.x + Math.cos(angle) * radius;
      const y = boss.y + Math.sin(angle) * radius * 0.55;
      draw(index % 2 ? 'octa' : 'box', [x, y, boss.z + Math.sin(angle * 1.7) * 0.6], [angle, -angle, angle * 0.5], [0.34, 0.34, 0.34], index % 2 ? stage.palette.danger : stage.palette.primary, colorScale(primary, 0.25), 0.88);
    }
    glow('thickTorus', position, [time * 0.18, time * 0.32, time * 0.21], [2.55 * phaseScale, 2.55 * phaseScale, 2.55 * phaseScale], primary, 0.1);
  }

  function drawProjectiles(stage, snapshot) {
    for (const bullet of snapshot.playerBullets) {
      draw('octa', [bullet.x, bullet.y, bullet.z], [snapshot.totalTime * 4, 0, 0], [0.11, 0.11, 0.45], stage.palette.primary, colorScale(stage.palette.primary, 0.85), 1, 1);
      glow('octa', [bullet.x, bullet.y, bullet.z], [0, 0, 0], [0.18, 0.18, 0.6], stage.palette.primary, 0.1);
    }
    for (const bullet of snapshot.enemyBullets) {
      draw('octa', [bullet.x, bullet.y, bullet.z], [snapshot.totalTime * -3, 0, 0], [0.16, 0.16, 0.24], stage.palette.danger, colorScale(stage.palette.danger, 0.75), 1, 1);
      glow('octa', [bullet.x, bullet.y, bullet.z], [0, 0, 0], [0.28, 0.28, 0.35], stage.palette.danger, 0.12);
    }
  }

  function drawObstaclesAndPickups(stage, snapshot) {
    for (const obstacle of snapshot.obstacles) {
      const color = obstacle.type === 'boss-wall' ? stage.palette.danger : stage.palette.secondary;
      draw('box', [obstacle.x, obstacle.y, obstacle.z], [0, 0, (obstacle.age || 0) * 0.65], [obstacle.width || 1, obstacle.height || 2, 0.46], color, colorScale(color, 0.1), 0.94);
      draw('torus', [obstacle.x, obstacle.y, obstacle.z - 0.28], [0, 0, (obstacle.age || 0) * -0.45], [0.66, 0.66, 0.66], stage.palette.danger, colorScale(stage.palette.danger, 0.22), 0.6);
    }
    for (const pickup of snapshot.pickups) {
      const color = pickup.type === 'route-shard' ? stage.palette.accent : stage.palette.primary;
      const size = pickup.type === 'route-shard' ? 0.38 : 0.22;
      draw('octa', [pickup.x, pickup.y, pickup.z], [snapshot.totalTime * 1.8, snapshot.totalTime * 1.2, 0], [size, size, size], color, colorScale(color, 0.62), 0.95, 1);
      glow('octa', [pickup.x, pickup.y, pickup.z], [0, 0, 0], [size * 1.55, size * 1.55, size * 1.55], color, 0.12);
    }
  }

  function ingestEvents(snapshot, stage) {
    for (const event of snapshot.events) {
      if (event.id <= lastEventId) continue;
      lastEventId = Math.max(lastEventId, event.id);
      let count = 0;
      if (event.type === 'enemy-destroyed') count = 16;
      else if (event.type === 'boss-defeated') count = 72;
      else if (event.type === 'player-hit') { count = 26; shake = Math.max(shake, 0.42); }
      else if (event.type === 'boss-attack') shake = Math.max(shake, 0.08);
      else if (event.type === 'echo-resolve') count = 22;
      else if (event.type === 'projectile-cut') count = Math.min(32, 8 + event.count * 4);
      else if (event.type === 'secret') count = 34;
      if (effectiveQuality === 'low') count = Math.ceil(count * 0.45);
      for (let index = 0; index < count; index += 1) particles.push(makeParticle(event, stage, index, count));
    }
    const cap = effectiveQuality === 'low' ? 160 : 420;
    if (particles.length > cap) particles.splice(0, particles.length - cap);
  }

  function updateAndDrawParticles(stage, dt) {
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index];
      particle.life -= dt;
      if (particle.life <= 0) {
        particles.splice(index, 1);
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.z += particle.vz * dt;
      particle.vx *= 0.985;
      particle.vy *= 0.985;
      particle.vz *= 0.985;
      const ratio = particle.life / particle.maxLife;
      const size = particle.scale * (0.4 + ratio);
      draw('octa', [particle.x, particle.y, particle.z], [particle.life * 5, particle.life * 3, 0], [size, size, size], particle.color, colorScale(particle.color, 0.8), ratio * 0.8, 1);
    }
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  function renderFrame(snapshot) {
    if (disposed) return;
    resize();
    drawCalls = 0;
    const stage = STAGES[snapshot.stageIndex] || STAGES[0];
    const dt = Math.max(0, Math.min(0.05, snapshot.totalTime - lastTime));
    lastTime = snapshot.totalTime;
    ingestEvents(snapshot, stage);
    shake = Math.max(0, shake - dt * 1.9);

    fpsAccumulator += dt;
    fpsFrames += 1;
    if (fpsAccumulator >= 1) {
      fps = fpsFrames / Math.max(0.001, fpsAccumulator);
      fpsAccumulator = 0;
      fpsFrames = 0;
      if (quality === 'auto') effectiveQuality = fps < 44 ? 'low' : 'high';
    }

    const clear = stage.palette.background;
    gl.clearColor(clear[0], clear[1], clear[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);

    const aspect = Math.max(0.1, width / Math.max(1, height));
    const reducedShake = Boolean(settings.reducedShake);
    const shakeAmount = reducedShake ? 0 : shake;
    const jitterX = Math.sin(snapshot.totalTime * 57.3) * shakeAmount * 0.12;
    const jitterY = Math.cos(snapshot.totalTime * 49.1) * shakeAmount * 0.1;
    const eye = [snapshot.player.x * 0.07 + jitterX, 1.05 + snapshot.player.y * 0.055 + jitterY, 7.35];
    const target = [snapshot.player.x * 0.16, snapshot.player.y * 0.14, -12];
    const view = mat4LookAt(eye, target, [0, 1, 0]);
    const projection = mat4Perspective(Math.PI * (66 / 180), aspect, 0.08, 180);

    gl.uniformMatrix4fv(uniforms.u_view, false, new Float32Array(view));
    gl.uniformMatrix4fv(uniforms.u_projection, false, new Float32Array(projection));
    gl.uniform3fv(uniforms.u_fogColor, stage.palette.fog);
    gl.uniform3fv(uniforms.u_lightDir, [-0.45, -0.72, -0.5]);
    gl.uniform3fv(uniforms.u_cameraPos, eye);
    gl.uniform1f(uniforms.u_fogNear, stage.fogNear);
    gl.uniform1f(uniforms.u_fogFar, stage.fogFar);
    gl.uniform1f(uniforms.u_time, snapshot.totalTime);

    drawEnvironment(stage, snapshot);
    drawObstaclesAndPickups(stage, snapshot);
    for (const enemy of snapshot.enemies) drawEnemy(stage, enemy, snapshot.totalTime);
    drawBoss(stage, snapshot.boss, snapshot.totalTime);
    drawProjectiles(stage, snapshot);
    drawEcho(stage, snapshot);
    drawCraft(stage, snapshot.player, snapshot.totalTime, snapshot.player.invulnerability > 0 && Math.floor(snapshot.totalTime * 18) % 2 ? 0.35 : 1);
    updateAndDrawParticles(stage, dt);

    canvas.dataset.renderer = 'webgl2';
    canvas.dataset.quality = effectiveQuality;
    canvas.dataset.drawCalls = String(drawCalls);
  }

  function resetRun() {
    lastEventId = 0;
    particles.length = 0;
    lastTime = 0;
    shake = 0;
  }

  function getStats() {
    return {
      fps,
      drawCalls,
      particles: particles.length,
      quality: effectiveQuality,
      width,
      height,
      dpr,
      lastEventId,
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const mesh of Object.values(meshData)) {
      gl.deleteVertexArray(mesh.vao);
      gl.deleteBuffer(mesh.positionBuffer);
      gl.deleteBuffer(mesh.normalBuffer);
      gl.deleteBuffer(mesh.indexBuffer);
    }
    gl.deleteProgram(program);
    particles.length = 0;
  }

  resize();
  return { gl, renderFrame, resize, setSettings, resetRun, getStats, dispose };
}
