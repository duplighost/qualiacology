import { surfaceFrame, surfacePose } from './simulation.js';
import { LEVELS } from './levels.js';
import { SHUTTLE, SHUTTLE_FACE, SHUTTLE_NOSE, presentationFrame, containCamera, guideSegments, bodyResponse } from './presentation.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const difference = (a, b) => ((b - a + Math.PI * 3) % TAU) - Math.PI;
const DEFAULT = { sky: '#e9dfcf', ground: '#d8c5b3', outer: '#f7ecda', inner: '#e95638', accent: '#334d70' };

function rgb(value) {
  let hex = String(value || '#e9dfcf').replace('#', '');
  if (hex.length === 3) hex = hex.split('').map(v => v + v).join('');
  const n = parseInt(hex, 16);
  return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [233, 223, 207];
}
function mix(a, b, t) {
  const aa = rgb(a), bb = rgb(b);
  return '#' + aa.map((v, i) => Math.round(lerp(v, bb[i], t)).toString(16).padStart(2, '0')).join('');
}
function rgba(value, alpha) { return 'rgba(' + rgb(value).join(',') + ',' + alpha + ')'; }

/**
 * Software-rendered compatibility view. The front profile is the exact simulation
 * plane; an oblique depth projection renders the same solid extrusion behind it.
 * No game rules, collision, or authored routes are changed by this renderer.
 */
export class CanvasGameRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    if (!this.ctx) throw new Error('A 2D graphics context is unavailable.');
    this.quality = options.quality || 'auto';
    this.reducedMotion = Boolean(options.reducedMotion);
    this.guides = options.guides !== false;
    this.touch = Boolean(options.touch);
    this.width = Math.max(1, canvas.clientWidth || globalThis.innerWidth || 1280);
    this.height = Math.max(1, canvas.clientHeight || globalThis.innerHeight || 720);
    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraHeight = 20;
    this.cameraReady = false;
    this.playerReady = false;
    this.playerHeading = 0;
    this.playerFacing = 1;
    this.travelSign = 1;
    this.cameraLead = 1.4;
    this.presentation = null;
    this.lastSurfaceId = null;
    this.visualTime = 0;
    this.shake = 0;
    this.particles = [];
    this.surfaceRecords = [];
    this.drawCalls = 0;
    this.renderTimings = [];
    this.renderMedianMs = 0;
    this.renderP95Ms = 0;
    this.rasterCachePixels = 0;
    this.level = null;
    this.disposed = false;
    this.setQuality(this.quality);
  }

  setLevel(level, state) {
    for (const entry of this.surfaceRecords) {
      if (entry.cache) { entry.cache.canvas.width = 1; entry.cache.canvas.height = 1; }
    }
    this.level = level;
    this.chapterOrdinal = String(Math.max(0, LEVELS.findIndex(item => item.id === level.id)) + 1).padStart(2, '0');
    this.palette = { ...DEFAULT, ...(level.palette || {}) };
    this.viewState = Object.create(state);
    this.viewState.player = {};
    this.viewState.hinges = {};
    this.surfaceRecords = (level.surfaces || []).map(surface => {
      const pose = surfacePose(state, surface);
      const c = Math.cos(pose.angle), s = Math.sin(pose.angle);
      const length = surface.type === 'arc' ? surface.r * (surface.a1 - surface.a0)
        : Math.hypot(surface.x2 - surface.x1, surface.y2 - surface.y1);
      const count = clamp(Math.ceil(length / 0.22), 20, 180);
      const local = [];
      for (let i = 0; i <= count; i++) {
        const f = surfaceFrame(state, surface, i / count);
        const x = f.x - pose.pivotX - pose.dx, y = f.y - pose.pivotY - pose.dy;
        local.push({ x: c * x + s * y, y: -s * x + c * y,
          nx: c * f.nx + s * f.ny, ny: -s * f.nx + c * f.ny,
          tx: c * f.tx + s * f.ty, ty: -s * f.tx + c * f.ty });
      }
      return { surface, local, frames: [], frontOuter: [], frontInner: [], backOuter: [], backInner: [], cache: null, pose: null, bounds: null };
    });
    this.cameraReady = false;
    this.playerReady = false;
    this.travelSign = 1;
    this.cameraLead = 1.4;
    this.presentation = null;
    this.lastSurfaceId = null;
    this.particles.length = 0;
    this.shake = 0;
    this.renderTimings.length = 0;
    this.rasterCachePixels = 0;
    this.update(state, 0, { menu: true, paused: true });
  }

  _project(x, y, depth = 0) {
    return {
      x: this.width / 2 + (x - this.cameraX + depth * 0.27) * this.scale + this.shakeX,
      y: this.height / 2 - (y - this.cameraY + depth * 0.34) * this.scale + this.shakeY,
    };
  }

  _path(points, close = true) {
    const path = new Path2D();
    if (!points.length) return path;
    path.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) path.lineTo(points[i].x, points[i].y);
    if (close) path.closePath();
    return path;
  }

  _fill(points, fill, stroke = null, width = 1) {
    if (points.length < 3) return;
    const ctx = this.ctx, path = this._path(points);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(path); }
    this.drawCalls++;
  }

  _stroke(points, style, width = 1) {
    if (points.length < 2) return;
    const ctx = this.ctx;
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(this._path(points, false));
    this.drawCalls++;
  }

  _block(x, y, w, h, depth, face, offset = 0, rotation = 0) {
    const c = Math.cos(rotation), s = Math.sin(rotation);
    const corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const front = corners.map(([u, v]) => this._project(x + u * c - v * s, y + u * s + v * c, offset));
    const back = corners.map(([u, v]) => this._project(x + u * c - v * s, y + u * s + v * c, offset + depth));
    this._fill([front[1], back[1], back[2], front[2]], mix(face, '#29384a', 0.27));
    this._fill([front[2], back[2], back[3], front[3]], mix(face, '#fff6df', 0.25));
    const gradient = this.ctx.createLinearGradient(front[3].x, front[3].y, front[1].x, front[1].y);
    gradient.addColorStop(0, mix(face, '#fff4dc', 0.1));
    gradient.addColorStop(1, mix(face, '#937968', 0.08));
    this._fill(front, gradient);
    this._stroke([front[3], front[2], front[1]], rgba('#fffae9', 0.35), 0.8);
  }

  _background() {
    const ctx = this.ctx, b = this.level.bounds;
    const plaster = mix(this.palette.sky, '#94a8b4', 0.17);
    const sky = ctx.createLinearGradient(0, 0, this.width * 0.35, this.height);
    sky.addColorStop(0, mix(plaster, '#ffffff', 0.20));
    sky.addColorStop(0.58, plaster);
    sky.addColorStop(1, mix(plaster, '#5c7381', 0.14));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);
    const floorY = b.minY - 1.4;
    this.floorY = floorY;
    const width = b.maxX - b.minX;
    this._block(b.minX - 5.5, floorY + 26, 6, 52, 2.5, mix(plaster, '#c5836b', 0.18), 12);
    this._block(b.minX + width * 0.68, b.maxY * 0.46 + 13, width * 0.53, 1.3, 2.7, mix(plaster, '#a68f83', 0.1), 13);
    this._block(b.minX + width * 0.72, floorY + 4, width * 0.42, 0.32, 4.2, '#d8b39d', 10);

    // Deliberate architectural bays sit at the route's height, rather than far
    // above the camera in the padded simulation bounds. Their quiet recessed
    // planes provide scale without being mistaken for playable front profiles.
    const bays = this.level.surfaces.filter(s => s.type === 'arc' && s.material !== 'metal');
    for (let i = 0; i < bays.length; i += 2) {
      const surface = bays[i], w = clamp(surface.r * 1.5, 10, 17), h = clamp(surface.r * 1.75, 12, 20);
      const x = surface.cx - surface.r * 0.2, y = surface.cy - surface.r * 0.15;
      const q = this._project(x, y, 14);
      if (q.x + w * this.scale * 0.65 < 0 || q.x - w * this.scale * 0.65 > this.width) continue;
      const inset = mix(plaster, '#526f7e', 0.22), frame = mix(plaster, '#edf1e8', 0.18);
      this._block(x, y, w - 0.2, h - 0.2, 0.16, inset, 14);
      this._block(x - w / 2 + 0.23, y, 0.46, h, 1.15, frame, 12.8);
      this._block(x + w / 2 - 0.23, y, 0.46, h, 1.15, frame, 12.8);
      this._block(x, y - h / 2 + 0.23, w, 0.46, 1.15, frame, 12.8);
      this._block(x, y + h / 2 - 0.23, w, 0.46, 1.15, frame, 12.8);
      for (const offset of [-w / 6, w / 6]) this._block(x + offset, y, 0.14, h - 0.7, 0.35, mix(frame, '#b0a59a', 0.12), 13.4);
      const mark = this._project(surface.cx - surface.r * 0.62, surface.cy - surface.r * 0.25, 14.1);
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = this.palette.accent;
      ctx.textBaseline = 'top';
      ctx.font = '800 ' + (this.scale * 2.25) + 'px Arial, sans-serif';
      ctx.fillText(this.chapterOrdinal, mark.x, mark.y);
      ctx.globalAlpha = 0.25;
      ctx.font = '700 ' + (this.scale * 0.29) + 'px Arial, sans-serif';
      ctx.fillText('CERAMIC TEST HALL', mark.x + this.scale * 0.06, mark.y + this.scale * 2.39);
      ctx.globalAlpha = 0.32;
      ctx.font = '700 ' + (this.scale * 0.41) + 'px Arial, sans-serif';
      ctx.fillText(this.level.name.toUpperCase(), mark.x + this.scale * 0.06, mark.y + this.scale * 2.91);
      ctx.restore();
    }

    // Distant architectural seams are broad and quiet, never a field of particles.
    for (let x = Math.floor((b.minX - 12) / 14) * 14; x < b.maxX + 16; x += 14) {
      const a = this._project(x, floorY, 14), p = this._project(x, b.maxY + 16, 14);
      this._stroke([a, p], rgba('#746d69', 0.055), 1);
    }
    const floorFront = this._project(0, floorY), floorBack = this._project(0, floorY, 28);
    const floor = ctx.createLinearGradient(0, floorBack.y, 0, Math.max(floorBack.y + 1, this.height));
    floor.addColorStop(0, mix(this.palette.ground, '#f4e3cb', 0.17));
    floor.addColorStop(1, this.palette.ground);
    ctx.fillStyle = floor;
    ctx.fillRect(0, Math.max(-100, floorBack.y), this.width, this.height + 100);
    for (let x = Math.floor((b.minX - 25) / 8) * 8; x < b.maxX + 30; x += 8) {
      this._stroke([this._project(x, floorY, 28), this._project(x, floorY, -12)], rgba('#866f5f', 0.16), 0.8);
    }
    for (const depth of [3, 9, 17]) {
      this._stroke([this._project(b.minX - 40, floorY, depth), this._project(b.maxX + 40, floorY, depth)], rgba('#866f5f', 0.1), 0.8);
    }
    // A slant of architectural daylight, behind all routes and moving assemblies.
    const light = ctx.createLinearGradient(0, 0, this.width, this.height * 0.4);
    light.addColorStop(0, 'rgba(255,250,227,0.12)');
    light.addColorStop(1, 'rgba(255,250,227,0)');
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.moveTo(this.width * 0.37, 0); ctx.lineTo(this.width * 0.7, 0);
    ctx.lineTo(this.width * 0.22, this.height); ctx.lineTo(-this.width * 0.1, this.height); ctx.closePath(); ctx.fill();
  }

  _transformSurfaces(state) {
    for (const entry of this.surfaceRecords) {
      const { surface, local } = entry;
      const pose = surfacePose(state, surface), c = Math.cos(pose.angle), s = Math.sin(pose.angle);
      entry.pose = pose;
      const half = finite(surface.thickness, 0.3) / 2, depth = finite(surface.depth, 4);
      const frames = entry.frames;
      frames.length = 0;
      entry.frontOuter.length = entry.frontInner.length = entry.backOuter.length = entry.backInner.length = 0;
      for (const q of local) {
        const f = { x: pose.pivotX + pose.dx + q.x * c - q.y * s,
          y: pose.pivotY + pose.dy + q.x * s + q.y * c,
          nx: q.nx * c - q.ny * s, ny: q.nx * s + q.ny * c,
          tx: q.tx * c - q.ty * s, ty: q.tx * s + q.ty * c };
        frames.push(f);
        entry.frontOuter.push(this._project(f.x + f.nx * half, f.y + f.ny * half));
        entry.frontInner.push(this._project(f.x - f.nx * half, f.y - f.ny * half));
        entry.backOuter.push(this._project(f.x + f.nx * half, f.y + f.ny * half, depth));
        entry.backInner.push(this._project(f.x - f.nx * half, f.y - f.ny * half, depth));
      }
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const f of frames) {
        minX = Math.min(minX, f.x - Math.abs(f.nx * half));
        maxX = Math.max(maxX, f.x + Math.abs(f.nx * half) + depth * 0.27);
        minY = Math.min(minY, f.y - Math.abs(f.ny * half));
        maxY = Math.max(maxY, f.y + Math.abs(f.ny * half) + depth * 0.34);
      }
      entry.bounds = { minX: minX - 0.4, maxX: maxX + 1.9, minY: minY - 1.9, maxY: maxY + 0.4 };
    }
  }

  _visible(entry) {
    const b = entry.bounds, halfW = this.width / (2 * this.scale), halfH = this.cameraHeight / 2;
    return b.maxX >= this.cameraX - halfW - 1 && b.minX <= this.cameraX + halfW + 1
      && b.maxY >= this.cameraY - halfH - 1 && b.minY <= this.cameraY + halfH + 1;
  }

  _projectRecord(entry) {
    const half = finite(entry.surface.thickness, 0.3) / 2, depth = finite(entry.surface.depth, 4);
    entry.frontOuter.length = entry.frontInner.length = entry.backOuter.length = entry.backInner.length = 0;
    for (const f of entry.frames) {
      entry.frontOuter.push(this._project(f.x + f.nx * half, f.y + f.ny * half));
      entry.frontInner.push(this._project(f.x - f.nx * half, f.y - f.ny * half));
      entry.backOuter.push(this._project(f.x + f.nx * half, f.y + f.ny * half, depth));
      entry.backInner.push(this._project(f.x - f.nx * half, f.y - f.ny * half, depth));
    }
  }

  _cacheShell(entry, state) {
    // Translation does not alter an extrusion's image. A live rotating hinge does,
    // so moving hinges keep exact vector rendering until their physical stop latches.
    if (entry.surface.hingeId && !state.hinges?.[entry.surface.hingeId]?.latched) return false;
    const pose = entry.pose;
    if (entry.cache && entry.cache.angle === pose.angle && entry.cache.quality === this.effectiveQuality) return true;
    const b = entry.bounds;
    let resolution = clamp(this.scale * this.pixelRatio, 28, this.effectiveQuality === 'low' ? 46 : 66);
    const area = (b.maxX - b.minX) * (b.maxY - b.minY) * resolution * resolution;
    if (area > 4000000) resolution *= Math.sqrt(4000000 / area);
    const width = Math.max(1, Math.ceil((b.maxX - b.minX) * resolution));
    const height = Math.max(1, Math.ceil((b.maxY - b.minY) * resolution));
    const canvas = entry.cache?.canvas || (typeof OffscreenCanvas === 'function'
      ? new OffscreenCanvas(width, height) : document.createElement('canvas'));
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return false;
    const saved = { ctx: this.ctx, width: this.width, height: this.height, scale: this.scale,
      cameraX: this.cameraX, cameraY: this.cameraY, shakeX: this.shakeX, shakeY: this.shakeY };
    this.ctx = context; this.width = width; this.height = height; this.scale = resolution;
    this.cameraX = b.minX + width / (2 * resolution);
    this.cameraY = b.maxY - height / (2 * resolution);
    this.shakeX = this.shakeY = 0;
    this._projectRecord(entry);
    this._shellShadow(entry);
    this._drawShell(entry);
    Object.assign(this, saved);
    this._projectRecord(entry);
    entry.cache = { canvas, width, height, scale: resolution, minX: b.minX, maxY: b.maxY,
      originX: pose.pivotX + pose.dx, originY: pose.pivotY + pose.dy,
      angle: pose.angle, quality: this.effectiveQuality };
    this.rasterCachePixels = this.surfaceRecords.reduce((n, e) => n + (e.cache ? e.cache.width * e.cache.height : 0), 0);
    return true;
  }

  _cachedShell(entry) {
    const cached = entry.cache, pose = entry.pose;
    const x = cached.minX + pose.pivotX + pose.dx - cached.originX;
    const y = cached.maxY + pose.pivotY + pose.dy - cached.originY;
    const q = this._project(x, y);
    const scale = this.scale / cached.scale;
    this.ctx.drawImage(cached.canvas, q.x, q.y, cached.width * scale, cached.height * scale);
    this.drawCalls++;
  }

  _supports(state) {
    const p = this.palette;
    for (const entry of this.surfaceRecords) {
      const surface = entry.surface;
      if (!surface.hingeId && !surface.motion) {
        const f = entry.frames[Math.floor(entry.frames.length * (surface.type === 'arc' ? 0.13 : 0.38))];
        const height = f.y - this.floorY;
        if (height > 0.5) {
          this._block(f.x, this.floorY + height / 2, 1.25, height, 0.95, '#c6ae9c', finite(surface.depth, 4) + 0.15);
          this._block(f.x, this.floorY + 0.15, 2.4, 0.3, 2.4, '#d7b7a1', finite(surface.depth, 4));
          this._block(f.x, f.y - 0.31, 1.85, 0.55, 1.6, this.palette.accent, finite(surface.depth, 4) + 0.02);
          this._block(f.x + 0.42, f.y - 2.05, 0.21, 3.7, 0.34, '#64707a', finite(surface.depth, 4) + 0.4, -0.35);
          this._block(f.x - 0.28, this.floorY + height * 0.5, 0.11, height * 0.64, 0.05, '#a28b7c', finite(surface.depth, 4) + 0.1);
        }
      }
      if (surface.motion) {
        const f = surfaceFrame(state, surface, 0.5), pose = surfacePose(state, surface);
        const amp = Math.abs(surface.motion.amplitude || 1);
        this._block(f.x - pose.dx, f.y - pose.dy, surface.motion.axis === 'x' ? amp * 2 + 2 : 0.2,
          surface.motion.axis === 'x' ? 0.2 : amp * 2 + 2, 0.24, '#435064', finite(surface.depth, 4) + 0.3);
      }
    }
    for (const hinge of this.level.hinges || []) {
      const height = Math.max(0.4, hinge.y - this.floorY);
      this._block(hinge.x, this.floorY + height / 2, 1.25, height, 2.5, p.accent, 5.8);
      this._block(hinge.x + 0.3, this.floorY + 0.2, 3.7, 0.4, 4.1, '#c4aa92', 5.1);
      const own = this.surfaceRecords.find(e => e.surface.hingeId === hinge.id);
      if (own) {
        const f = own.frames[Math.floor(own.frames.length * 0.44)], depth = finite(own.surface.depth, 4) + 0.2;
        const a = this._project(hinge.x, hinge.y, depth), b = this._project(f.x, f.y, depth);
        this._stroke([a, b], '#35424e', Math.max(3, this.scale * 0.23));
        const pin = this._project(hinge.x, hinge.y - 1.9, depth), length = Math.hypot(b.x - pin.x, b.y - pin.y);
        this._stroke([pin, b], '#6b6864', Math.max(1.5, this.scale * 0.09));
        const nx = -(b.y - pin.y) / (length || 1), ny = (b.x - pin.x) / (length || 1);
        for (let i = 0; i < 7; i++) {
          const t = 0.15 + i / 6 * 0.7, x = lerp(pin.x, b.x, t), y = lerp(pin.y, b.y, t);
          this._stroke([{ x: x - nx * this.scale * 0.24, y: y - ny * this.scale * 0.24 },
            { x: x + nx * this.scale * 0.24, y: y + ny * this.scale * 0.24 }], '#bb8d59', Math.max(2, this.scale * 0.08));
        }
      }
    }
    for (const prop of this.level.props || []) {
      const material = prop.color || '#d7b19d';
      this._block(finite(prop.x), finite(prop.y), finite(prop.w, 1), finite(prop.h, 3), finite(prop.depth, 2), material, 7, finite(prop.rotation));
    }
  }

  _exit() {
    const goal = this.level.goal;
    if (!goal) return;
    const x = goal.x, y = goal.y - goal.h / 2, w = goal.w, h = goal.h;
    const p = this.palette;
    this._block(x - w / 2 - 0.12, y + h / 2 + 0.12, 0.24, h + 0.5, 1.6, p.accent, 0.75);
    this._block(x + w / 2 + 0.12, y + h / 2, 0.24, h + 0.22, 1.6, p.accent, 0.75);
    this._block(x, y + h + 0.25, w + 0.48, 0.25, 1.6, p.accent, 0.75);
    this._block(x + 0.1, y - 0.1, w + 0.7, 0.14, 2.0, '#ba8d5b', 0.3);
    const a = this._project(x + w / 2 + 0.12, y + h + 0.9, 0.75);
    const size = Math.max(5, this.scale * 0.23);
    this._stroke([{ x: a.x - size, y: a.y }, { x: a.x + size, y: a.y }], p.accent, 2);
    this._stroke([{ x: a.x + size * 0.25, y: a.y - size * 0.65 }, { x: a.x + size, y: a.y },
      { x: a.x + size * 0.25, y: a.y + size * 0.65 }], p.accent, 2);
  }

  _shellShadow(entry) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.scale * 0.9, this.scale * 1.1);
    ctx.shadowColor = 'rgba(29,42,54,0.17)';
    ctx.shadowBlur = this.effectiveQuality === 'low' ? 0 : 8;
    ctx.shadowOffsetX = this.scale * 0.22;
    ctx.shadowOffsetY = this.scale * 0.27;
    this._fill([...entry.frontOuter, ...entry.backOuter.slice().reverse()], 'rgba(36,48,60,0.085)');
    this._fill([...entry.frontOuter, ...entry.frontInner.slice().reverse()], 'rgba(36,48,60,0.11)');
    ctx.restore();
  }

  _visibleFaces(entry, side, fill) {
    const front = side === 1 ? entry.frontOuter : entry.frontInner;
    const back = side === 1 ? entry.backOuter : entry.backInner;
    let start = -1;
    for (let i = 0; i < entry.frames.length; i++) {
      const f = entry.frames[i];
      const visible = side * (f.nx * 0.27 + f.ny * 0.34) > -0.012;
      if (visible && start < 0) start = Math.max(0, i - 1);
      if ((!visible || i === entry.frames.length - 1) && start >= 0) {
        const end = visible ? i + 1 : i + 1;
        this._fill([...front.slice(start, end), ...back.slice(start, end).reverse()], fill);
        start = -1;
      }
    }
  }

  _drawShell(entry) {
    const { surface, frames, frontOuter: fo, frontInner: fi, backOuter: bo, backInner: bi } = entry;
    const ctx = this.ctx;
    const mid = Math.floor(frames.length / 2), depth = finite(surface.depth, 4);
    const a = this._project(frames[mid].x, frames[mid].y), b = this._project(frames[mid].x, frames[mid].y, depth);
    const metal = surface.material === 'metal';
    const outer = metal ? '#475164' : this.palette.outer;
    const inner = metal ? '#243d59' : this.palette.inner;
    const outerGradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    outerGradient.addColorStop(0, mix(outer, '#fff7dc', 0.17));
    outerGradient.addColorStop(0.18, outer);
    outerGradient.addColorStop(0.80, mix(outer, '#8c9396', 0.20));
    outerGradient.addColorStop(1, mix(outer, '#354653', 0.30));
    const innerGradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    innerGradient.addColorStop(0, mix(inner, '#5b282c', 0.26));
    innerGradient.addColorStop(0.14, inner);
    innerGradient.addColorStop(0.54, mix(inner, '#ffd5a4', 0.30));
    innerGradient.addColorStop(0.68, mix(inner, '#ffd19b', 0.14));
    innerGradient.addColorStop(1, mix(inner, '#51352f', 0.22));

    // Rear lip first, then visible enamel faces, then the authoritative front cut.
    this._fill([...bo, ...bi.slice().reverse()], metal ? '#7f7667' : '#c6a68b');
    this._visibleFaces(entry, 1, outerGradient);
    this._visibleFaces(entry, -1, innerGradient);
    this._stroke(bo, mix(outer, '#fff5e0', 0.35), Math.max(1, this.scale * 0.035));
    this._stroke(bi, mix(inner, '#f6c78d', 0.24), Math.max(1, this.scale * 0.025));

    for (const i of [0, frames.length - 1]) {
      const cap = ctx.createLinearGradient(fo[i].x, fo[i].y, bo[i].x, bo[i].y);
      cap.addColorStop(0, '#ead1b2'); cap.addColorStop(1, '#ad8d74');
      this._fill([fo[i], fi[i], bi[i], bo[i]], cap, rgba('#614c40', 0.22), 0.7);
    }
    const edge = ctx.createLinearGradient(fo[0].x, fo[0].y - 20, fo[fo.length - 1].x, fo[fo.length - 1].y + 30);
    edge.addColorStop(0, metal ? '#c39b67' : '#ffefd2');
    edge.addColorStop(0.5, metal ? '#b28a58' : '#d9b895');
    edge.addColorStop(1, metal ? '#dfb677' : '#fff0d1');
    this._fill([...fo, ...fi.slice().reverse()], edge);
    this._stroke(fo, metal ? '#f1cd93' : '#fff7e3', Math.max(1, this.scale * 0.04));
    this._stroke(fi, metal ? '#465064' : mix(inner, '#422d35', 0.48), Math.max(1.2, this.scale * 0.042));
    // One long reflected ribbon within the glaze communicates its curvature and depth.
    if (!metal) {
      const shine = frames.map(f => this._project(f.x - f.nx * (surface.thickness || 0.3) * 0.5,
        f.y - f.ny * (surface.thickness || 0.3) * 0.5, depth * 0.77));
      ctx.save();
      const mask = this._path([...fi, ...bi.slice().reverse()]);
      ctx.clip(mask);
      this._stroke(shine, rgba('#ffeed0', 0.20), Math.max(1.5, this.scale * 0.08));
      ctx.restore();
    }
    if (surface.hazard && surface.type === 'line') {
      ctx.save();
      ctx.clip(this._path([...fo, ...fi.slice().reverse()]));
      const count = Math.max(3, Math.floor(Math.hypot(surface.x2 - surface.x1, surface.y2 - surface.y1) / 1.4));
      for (let i = 0; i < count; i++) {
        const f = frames[Math.round((i + 0.5) / count * (frames.length - 1))];
        const h = (surface.thickness || 1) * 0.7;
        this._stroke([this._project(f.x - f.tx * 0.3 - f.nx * h, f.y - f.ty * 0.3 - f.ny * h),
          this._project(f.x + f.tx * 0.3 + f.nx * h, f.y + f.ty * 0.3 + f.ny * h)], '#354052', this.scale * 0.28);
      }
      ctx.restore();
    }
  }

  _hingePins(state) {
    const ctx = this.ctx;
    for (const hinge of this.level.hinges || []) {
      const p = this._project(hinge.x, hinge.y, 0.38), radius = this.scale * 0.47;
      ctx.save();
      ctx.shadowColor = 'rgba(43,36,40,0.25)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
      const g = ctx.createLinearGradient(p.x - radius, p.y - radius, p.x + radius, p.y + radius);
      g.addColorStop(0, '#efc68f'); g.addColorStop(0.38, '#c79b61'); g.addColorStop(1, '#87674b');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, TAU); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#324151'; ctx.lineWidth = Math.max(1, this.scale * 0.07); ctx.stroke();
      ctx.fillStyle = '#344151'; ctx.beginPath(); ctx.arc(p.x, p.y, radius * 0.37, 0, TAU); ctx.fill();
      const a = finite(state.hinges?.[hinge.id]?.angle);
      this._stroke([{ x: p.x - Math.cos(a) * radius * 0.24, y: p.y + Math.sin(a) * radius * 0.24 },
        { x: p.x + Math.cos(a) * radius * 0.24, y: p.y - Math.sin(a) * radius * 0.24 }], '#dfc295', 1.4);
      ctx.restore();
    }
  }

  _hingeCalibration(state) {
    const base = Math.PI / 2;
    for (const hinge of this.level.hinges || []) {
      const min = finite(hinge.min, -0.5), max = finite(hinge.max, 0.5);
      const point = (angle, radius) => this._project(hinge.x + Math.cos(base + angle) * radius,
        hinge.y + Math.sin(base + angle) * radius, 0.55);
      const outer = [], inner = [];
      for (let i = 0; i <= 28; i++) {
        const angle = lerp(min - 0.10, max + 0.10, i / 28);
        outer.push(point(angle, 1.50)); inner.push(point(angle, 1.10));
      }
      this._fill([...outer, ...inner.reverse()], '#d3b383', '#84745f', Math.max(0.7, this.scale * 0.018));
      for (let i = 0; i <= 8; i++) {
        const angle = lerp(min, max, i / 8), major = i === 0 || i === 4 || i === 8;
        this._stroke([point(angle, major ? 1.13 : 1.25), point(angle, 1.45)], '#455060', Math.max(1, this.scale * 0.025));
      }
      if (Number.isFinite(hinge.latchAngle)) {
        this._stroke([point(hinge.latchAngle, 1.08), point(hinge.latchAngle, 1.51)], '#a34e35', Math.max(1.5, this.scale * 0.055));
      }
      const angle = finite(state.hinges?.[hinge.id]?.angle, finite(hinge.rest));
      this._stroke([point(angle, 0.26), point(angle, 1.06)], '#374456', Math.max(2, this.scale * 0.085));
      this._stroke([point(angle, 0.84), point(angle, 1.06)], '#e8c287', Math.max(1.5, this.scale * 0.045));
    }
  }

  _player(state, dt) {
    const p = state.player, ctx = this.ctx;
    const surface = p.surfaceId != null ? this.level.surfaces.find(s => s.id === p.surfaceId) : null;
    const speed = Math.hypot(p.vx, p.vy);
    let heading = finite(p.angle);
    let footX = p.x, footY = p.y;
    if (p.grounded && surface) {
      const f = surfaceFrame(state, surface, p.u), nx = f.nx * p.side, ny = f.ny * p.side;
      heading = Math.atan2(ny, nx) - Math.PI / 2;
      const forward = p.vx * Math.cos(heading) + p.vy * Math.sin(heading);
      if (Math.abs(forward) > 0.35) this.playerFacing = Math.sign(forward);
      else if (!this.playerReady) this.playerFacing = Math.sign(finite(surface.driveSign, 1) * (f.tx * Math.cos(heading) + f.ty * Math.sin(heading))) || 1;
      const contact = this._project(p.x - nx * p.radius, p.y - ny * p.radius);
      footX = p.x - nx * p.radius;
      footY = p.y - ny * p.radius;
      ctx.save(); ctx.translate(contact.x, contact.y); ctx.rotate(-Math.atan2(f.ty, f.tx));
      ctx.fillStyle = 'rgba(37,32,37,0.23)'; ctx.beginPath();
      ctx.ellipse(0, 0, this.scale * 0.35, Math.max(1.3, this.scale * 0.06), 0, 0, TAU); ctx.fill(); ctx.restore();
    } else if (speed > 1) heading = Math.atan2(p.vy, p.vx) + (this.playerFacing < 0 ? Math.PI : 0);
    if (!this.playerReady || p.grounded) { this.playerHeading = heading; this.playerReady = true; }
    else this.playerHeading += difference(this.playerHeading, heading) * (1 - Math.exp(-28 * Math.max(dt, 0.001)));
    if (!p.grounded || !surface) {
      footX = p.x + Math.sin(this.playerHeading) * p.radius;
      footY = p.y - Math.cos(this.playerHeading) * p.radius;
    }
    const q = this._project(footX, footY);
    const bodyScale = finite(p.radius, 0.24) / 0.24;
    const wide = Math.max(bodyScale, 34 / Math.max(1, this.scale * 1.16));
    const tall = Math.max(bodyScale, 19 / Math.max(1, this.scale * 0.56));
    const response = bodyResponse(p, this.reducedMotion);
    ctx.save();
    ctx.translate(q.x, q.y); ctx.rotate(-this.playerHeading);
    ctx.scale(this.playerFacing * this.scale * wide * response.stretch, -this.scale * tall * response.height * response.roll);
    this._fill(SHUTTLE.map(([x, y]) => ({ x, y })), '#1c3448', '#fff3d9', 0.045);
    // One connected sole reaches the exact contact point. Enlarging the artwork
    // happens outwards from this sole; it never enlarges or moves the collider.
    this._fill([{ x: -0.46, y: 0 }, { x: 0.39, y: 0 }, { x: 0.39, y: 0.09 }, { x: -0.46, y: 0.09 }], '#1c3448');
    const face = ctx.createLinearGradient(-0.2, 0.12, 0.25, 0.50);
    face.addColorStop(0, p.side < 0 ? '#d9b776' : '#b9442a');
    face.addColorStop(0.7, p.side < 0 ? '#ffe9bb' : '#f47743');
    face.addColorStop(1, p.side < 0 ? '#fff8e4' : '#ffb47b');
    this._fill(SHUTTLE_FACE.map(([x, y]) => ({ x, y })), face);
    this._fill(SHUTTLE_NOSE.map(([x, y]) => ({ x, y })), p.side < 0 ? '#d66037' : '#ffe4a4');
    this._stroke([{ x: -0.36, y: 0.53 }, { x: 0.03, y: 0.52 }, { x: 0.23, y: 0.30 }], '#fff7df', 0.024);
    this._stroke([{ x: -0.42, y: 0.025 }, { x: 0.30, y: 0.025 }], p.grip ? '#e5ac62' : '#d2e2df', p.grip ? 0.047 : 0.025);
    ctx.restore();
  }

  _guidance(state) {
    const landing = this.guides && this.presentation?.landing;
    if (landing) {
      const lines = guideSegments(landing, Math.max(0.48, 15 / this.scale));
      const alpha = 0.35 + landing.confidence * 0.38;
      for (const line of lines) {
        const points = line.map(p => this._project(p.x, p.y));
        this._stroke(points, rgba('#203c4c', alpha), 4.0);
        this._stroke(points, rgba('#fff0cf', alpha), 1.8);
      }
    }
    const p = state.player;
    if (!p.grounded || !p.surfaceId || p.catchFlash <= 0 || this.reducedMotion) return;
    const surface = this.level.surfaces.find(s => s.id === p.surfaceId);
    if (!surface) return;
    const f = surfaceFrame(state, surface, p.u), nx = f.nx * p.side, ny = f.ny * p.side;
    const x = p.x - nx * p.radius, y = p.y - ny * p.radius;
    const phase = 1 - clamp(p.catchFlash / 0.25, 0, 1), span = 0.2 + phase * 0.9;
    this._stroke([this._project(x - f.tx * span, y - f.ty * span),
      this._project(x + f.tx * span, y + f.ty * span)], rgba('#fff0cf', (1 - phase) * 0.7), 2.5);
  }

  _effects(state, dt, paused) {
    const ctx = this.ctx, p = state.player, step = paused ? 0 : dt;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i]; q.life -= step;
      if (q.life <= 0) { this.particles.splice(i, 1); continue; }
      q.x += q.vx * step; q.y += q.vy * step; q.vy -= 5 * step;
      const v = this._project(q.x, q.y), size = q.size * this.scale * Math.min(1, q.life / 0.1);
      ctx.fillStyle = rgba(q.color, Math.min(0.75, q.life / 0.16));
      ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(q.seed + this.visualTime * 3);
      ctx.fillRect(-size, -size * 0.5, size * 2, size); ctx.restore();
    }
    const speed = Math.hypot(p.vx, p.vy);
    if (this.reducedMotion || paused || speed < 13) return;
    const vx = p.vx / speed, vy = p.vy / speed;
    for (let i = 0; i < Math.min(6, Math.floor((speed - 9) / 2)); i++) {
      const t = (this.visualTime * 2.7 + i * 0.193) % 1;
      const side = (i % 2 ? 1 : -1) * (0.49 + i % 3 * 0.17), distance = 0.4 + t * 1.5;
      const x = p.x - vx * distance - vy * side, y = p.y - vy * distance + vx * side;
      this._stroke([this._project(x, y), this._project(x - vx * 0.5, y - vy * 0.5)], rgba('#fff5df', clamp((speed - 12) / 40, 0, 0.6)), 1.2);
    }
  }

  _camera(state, dt, options) {
    const p = state.player;
    if (options.touch != null) this.touch = Boolean(options.touch);
    this.presentation = presentationFrame(state, { width: this.width, height: this.height,
      menu: options.menu, touch: this.touch, reducedMotion: this.reducedMotion, guides: this.guides,
      lastSurfaceId: this.lastSurfaceId, travelSign: this.travelSign });
    this.lastSurfaceId = this.presentation.lastSurfaceId;
    this.travelSign = this.presentation.travelSign;
    const { x, y, height } = this.presentation.camera;
    const zoomRate = height > this.cameraHeight ? 6.0 : 2.8;
    this.cameraHeight = this.cameraReady ? damp(this.cameraHeight, height, zoomRate, dt) : height;
    if (!this.cameraReady) { this.cameraX = x; this.cameraY = y; this.cameraReady = true; }
    else { this.cameraX = damp(this.cameraX, x, options.menu ? 3 : 8.8, dt); this.cameraY = damp(this.cameraY, y, options.menu ? 3 : 8.8, dt); }
    if (!options.menu) {
      const contained = containCamera({ x: this.cameraX, y: this.cameraY, height: this.cameraHeight }, p,
        { width: this.width, height: this.height, touch: this.touch, horizontal: 0.34 });
      this.cameraX = contained.x; this.cameraY = contained.y;
    }
    this.scale = this.height / this.cameraHeight;
    this.shake = damp(this.shake, 0, 17, dt);
    const shake = options.paused || options.menu || this.reducedMotion ? 0 : this.shake * this.scale;
    this.shakeX = Math.sin(this.visualTime * 73) * shake;
    this.shakeY = Math.sin(this.visualTime * 93 + 1) * shake * 0.55;
  }

  update(state, dt = 0, options = {}) {
    if (!this.level || this.disposed) return;
    const renderStart = performance.now();
    dt = clamp(finite(dt), 0, 0.06);
    if (!options.paused) this.visualTime += dt;
    const view = this.viewState, alpha = options.paused ? 1 : clamp(finite(options.alpha, 1), 0, 1);
    Object.assign(view.player, state.player);
    view.player.x = lerp(finite(state.player.previousX, state.player.x), state.player.x, alpha);
    view.player.y = lerp(finite(state.player.previousY, state.player.y), state.player.y, alpha);
    view.time = Math.max(0, state.time - (1 - alpha) / 120);
    for (const [id, hinge] of Object.entries(state.hinges || {})) {
      const target = view.hinges[id] || (view.hinges[id] = {});
      Object.assign(target, hinge);
      target.angle = lerp(finite(hinge.previousAngle, hinge.angle), hinge.angle, alpha);
    }
    this._camera(view, dt, options);
    this.ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    this.ctx.globalAlpha = 1;
    this.ctx.shadowColor = 'transparent';
    this.drawCalls = 0;
    this._background();
    this._transformSurfaces(view);
    this._supports(view);
    this._exit();
    this._hingeCalibration(view);
    const visible = this.surfaceRecords.filter(entry => this._visible(entry));
    for (const entry of visible) {
      entry.useCache = this._cacheShell(entry, view);
      if (!entry.useCache) this._shellShadow(entry);
    }
    // Explicit material profiles are all on one playable plane. Rear extrusion
    // is painted first; front profiles and the shuttle retain readable priority.
    for (const entry of visible) {
      if (entry.useCache) this._cachedShell(entry);
      else this._drawShell(entry);
    }
    this._hingePins(view);
    this._guidance(view);
    this._effects(view, dt, options.paused);
    this._player(view, dt);
    this.renderTimings.push(performance.now() - renderStart);
    if (this.renderTimings.length > 120) this.renderTimings.shift();
    if (this.renderTimings.length % 12 === 0) {
      const timings = [...this.renderTimings].sort((a, b) => a - b);
      this.renderMedianMs = timings[Math.floor(timings.length * 0.5)];
      this.renderP95Ms = timings[Math.floor(timings.length * 0.95)];
    }
  }

  onEvents(events = []) {
    for (const event of events) {
      if (event.type === 'recover') { this.cameraReady = false; this.playerReady = false; this.lastSurfaceId = event.surfaceId || null; this.particles.length = 0; continue; }
      const impact = Math.abs(finite(event.value, 5));
      if (['catch', 'impact', 'latch'].includes(event.type)) this.shake = this.reducedMotion ? 0 : Math.min(0.12, 0.025 + impact * 0.0025);
      const count = this.reducedMotion ? 0 : event.type === 'catch' ? 5 : event.type === 'impact' ? 7 : event.type === 'flip' ? 3 : event.type === 'launch' ? 2 : 0;
      for (let i = 0; i < count && this.particles.length < 40; i++) {
        const seed = i * 2.399 + this.visualTime * 3.71;
        this.particles.push({ x: finite(event.x), y: finite(event.y), vx: Math.cos(seed) * (0.8 + i * 0.16),
          vy: 0.8 + Math.sin(seed) * (0.8 + i * 0.16), life: 0.18 + i % 4 * 0.035,
          size: 0.025 + i % 3 * 0.009, seed, color: i % 2 ? '#bb9877' : '#f2dabb' });
      }
    }
  }

  resize(width, height) {
    const nextWidth = Math.max(1, Math.floor(width || 1));
    const nextHeight = Math.max(1, Math.floor(height || 1));
    const ratio = Math.max(1, finite(globalThis.devicePixelRatio, 1));
    const nextRatio = Math.min(this.effectiveQuality === 'low' ? 1 : 1.5, ratio);
    if (this.width === nextWidth && this.height === nextHeight && this.pixelRatio === nextRatio) return;
    this.width = nextWidth;
    this.height = nextHeight;
    this.pixelRatio = nextRatio;
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);
    this.ctx.imageSmoothingEnabled = true;
    for (const entry of this.surfaceRecords || []) {
      if (entry.cache) { entry.cache.canvas.width = 1; entry.cache.canvas.height = 1; entry.cache = null; }
    }
    this.rasterCachePixels = 0;
  }

  setQuality(value = 'auto') {
    this.quality = ['auto', 'high', 'low'].includes(value) ? value : 'auto';
    const effective = value === 'low' ? 'low' : 'high';
    if (this.effectiveQuality === effective && this.pixelRatio != null) return;
    this.effectiveQuality = effective;
    for (const entry of this.surfaceRecords || []) {
      if (entry.cache) { entry.cache.canvas.width = 1; entry.cache.canvas.height = 1; entry.cache = null; }
    }
    this.rasterCachePixels = 0;
    this.resize(this.width, this.height);
  }

  setReducedMotion(value) {
    this.reducedMotion = Boolean(value);
    if (this.reducedMotion) { this.particles.length = 0; this.shake = 0; }
  }

  setGuides(value) { this.guides = Boolean(value); }

  getMetrics() {
    return { backend: 'canvas2d', calls: this.drawCalls, triangles: 0, profiles: this.surfaceRecords.length,
      renderMedianMs: +this.renderMedianMs.toFixed(2), renderP95Ms: +this.renderP95Ms.toFixed(2),
      rasterCachePixels: this.rasterCachePixels,
      pixelRatio: this.pixelRatio, quality: this.quality, effectiveQuality: this.effectiveQuality,
      guides: this.guides, receiver: this.presentation?.receiverId || null, landingGuide: this.presentation?.landing?.surfaceId || null,
      width: this.width, height: this.height };
  }

  dispose() {
    this.disposed = true;
    for (const entry of this.surfaceRecords) {
      if (entry.cache) { entry.cache.canvas.width = 1; entry.cache.canvas.height = 1; }
    }
    this.surfaceRecords.length = 0;
    this.particles.length = 0;
    this.viewState = null;
  }
}
