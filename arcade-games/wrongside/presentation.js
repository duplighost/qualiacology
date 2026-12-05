// Read-only presentation decisions shared by the two renderers. These forecasts
// never change player state, collision, input, hinge motion, or completion.
import { PHYSICS, surfaceFrame, surfacePose } from './simulation.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

export const SHUTTLE = [[-0.54, 0.06], [0.34, 0.06], [0.62, 0.17], [0.48, 0.30],
  [0.24, 0.31], [0.04, 0.54], [-0.37, 0.56], [-0.54, 0.40], [-0.41, 0.22]];
export const SHUTTLE_FACE = [[-0.35, 0.15], [0.29, 0.15], [0.42, 0.21], [0.20, 0.24],
  [-0.02, 0.44], [-0.29, 0.44], [-0.40, 0.34], [-0.28, 0.27]];
export const SHUTTLE_NOSE = [[0.27, 0.08], [0.59, 0.17], [0.47, 0.27], [0.29, 0.25]];

export function routeSurfaces(level) {
  const surfaces = level.surfaces || [];
  const ids = Array.isArray(level.route) ? level.route : surfaces.filter(s => !s.hazard && s.material !== 'metal').map(s => s.id);
  return ids.map(id => surfaces.find(s => s.id === id)).filter(s => s && !s.hazard);
}

function futureState(state, seconds) {
  const view = Object.create(state);
  view.time = finite(state.time) + seconds;
  return view;
}

// Closest parameter is solved analytically in the surface's own pose, then the
// authoritative helper produces the actual world frame and moving-surface speed.
export function closestFrame(state, surface, x, y) {
  const pose = surfacePose(state, surface), a = finite(pose.angle), c = Math.cos(a), s = Math.sin(a);
  const px = finite(pose.pivotX), py = finite(pose.pivotY);
  const dx = x - px - finite(pose.dx), dy = y - py - finite(pose.dy);
  const localX = px + dx * c + dy * s, localY = py - dx * s + dy * c;
  let u;
  if (surface.type === 'arc') {
    const angle = Math.atan2(localY - surface.cy, localX - surface.cx);
    let best = Infinity, selected = surface.a0;
    for (const turn of [-TAU, 0, TAU]) {
      const candidate = angle + turn, clipped = clamp(candidate, surface.a0, surface.a1);
      const error = Math.abs(candidate - clipped);
      if (error < best) { best = error; selected = clipped; }
    }
    u = (selected - surface.a0) / Math.max(1e-9, surface.a1 - surface.a0);
  } else {
    const vx = surface.x2 - surface.x1, vy = surface.y2 - surface.y1;
    u = ((localX - surface.x1) * vx + (localY - surface.y1) * vy) / Math.max(1e-9, vx * vx + vy * vy);
  }
  u = clamp(u, 0, 1);
  return { ...surfaceFrame(state, surface, u), u };
}

export function findReceiver(state, lastSurfaceId = null) {
  const route = routeSurfaces(state.level), p = state.player;
  const currentId = p.grounded ? p.surfaceId : lastSurfaceId || p._ignoreSurface;
  const currentIndex = route.findIndex(s => s.id === currentId);
  if (currentIndex >= 0) return route[currentIndex + 1] || null;
  // Recovery shelves are intentionally outside the authored route. Select the
  // nearest useful forward receiver, never a nearby hazard or ornamental support.
  const direction = Math.abs(p.vx) > 0.5 ? Math.sign(p.vx) : 1;
  let best = null, score = Infinity;
  for (const surface of route) {
    const frame = closestFrame(state, surface, p.x + direction * 5, p.y + 2);
    if ((frame.x - p.x) * direction < -2) continue;
    const d = Math.hypot(frame.x - p.x, frame.y - p.y);
    if (d < score) { score = d; best = surface; }
  }
  return best;
}

export function forecastLanding(state, candidates, horizon = 1.05) {
  const p = state.player;
  if (p.grounded || state.completed || Math.hypot(p.vx, p.vy) < 1) return null;
  const gravity = finite(state._config?.gravity, PHYSICS.gravity);
  const safe = candidates.filter(surface => {
    if (!surface || surface.hazard) return false;
    const joint = surface.hingeId && state.hinges?.[surface.hingeId];
    // A freely swinging hinge has an uncertain future pose. Do not draw a
    // confident bracket on it; the camera can still show its current location.
    return !joint || joint.latched || Math.abs(finite(joint.omega)) < 0.08;
  });
  if (!safe.length) return null;
  const safeIds = new Set(safe.map(surface => surface.id));
  const obstacles = state.level?.surfaces?.length ? state.level.surfaces : safe;
  for (let t = 0.025; t <= horizon; t += 0.025) {
    const x = p.x + p.vx * t, y = p.y + p.vy * t - gravity * t * t / 2;
    const future = futureState(state, t);
    let nearest = null;
    for (const surface of obstacles) {
      const f = closestFrame(future, surface, x, y);
      const dx = x - f.x, dy = y - f.y, signed = dx * f.nx + dy * f.ny;
      const side = signed >= 0 ? 1 : -1;
      const normalSpeed = ((p.vx - f.vx) * f.nx + (p.vy - gravity * t - f.vy) * f.ny) * side;
      const radius = finite(surface.thickness, 0.3) / 2 + finite(p.radius, 0.24);
      const distance = Math.hypot(dx, dy);
      if (normalSpeed >= -0.25 || distance > radius + 0.11 || distance < radius - 0.34) continue;
      if (!nearest || distance < nearest.distance) {
        const offset = finite(surface.thickness, 0.3) / 2;
        const endpoint = f.u < 0.0001 || f.u > 0.9999;
        nearest = { surfaceId: surface.id, u: f.u, x: f.x + f.nx * side * offset,
          y: f.y + f.ny * side * offset, tx: f.tx, ty: f.ty, nx: f.nx * side, ny: f.ny * side,
          time: t, side, distance, endpoint, confidence: clamp(1 - Math.max(0, distance - radius) / 0.13, 0, 1) };
      }
    }
    // Never imply a passage through an intervening press/shell. A rounded end
    // has a separate collision normal and can reject attachment, so omit it.
    if (nearest) return safeIds.has(nearest.surfaceId) && !nearest.endpoint ? nearest : null;
  }
  return null;
}

export function containCamera(camera, player, { width = 1280, height = 720, touch = false, horizontal = 0.31 } = {}) {
  const aspect = Math.max(0.25, width / Math.max(1, height));
  const viewWidth = camera.height * aspect;
  // Fixed UI insets matter most in short landscape: normalized limits alone
  // would allow a fast fall to enter the control bar before the camera caught up.
  const top = Math.min(0.42, Math.max(0.22, (touch ? 105 : 84) / Math.max(1, height)));
  const bottom = Math.min(0.42, Math.max(aspect < 1 ? 0.30 : 0.22, (touch ? 140 : 44) / Math.max(1, height)));
  return { x: clamp(camera.x, player.x - viewWidth * horizontal, player.x + viewWidth * horizontal),
    y: clamp(camera.y, player.y - camera.height * (0.5 - top), player.y + camera.height * (0.5 - bottom)),
    height: camera.height };
}

export function presentationFrame(state, { width = 1280, height = 720, menu = false, touch = false,
  reducedMotion = false, lastSurfaceId = null, travelSign = 1, guides = true } = {}) {
  const p = state.player, level = state.level, setting = level.camera || {};
  const aspect = Math.max(0.25, width / Math.max(1, height)), portrait = aspect < 1;
  const current = p.grounded ? level.surfaces.find(s => s.id === p.surfaceId) : null;
  const last = current?.id || lastSurfaceId;
  const receiver = findReceiver(state, last);
  const route = routeSurfaces(level), receiverIndex = route.findIndex(s => s === receiver);
  const forecast = !menu && receiver ? forecastLanding(state, [receiver, route[receiverIndex + 1]]) : null;
  const speed = Math.hypot(finite(p.vx), finite(p.vy));
  const direction = Math.abs(p.vx) > 0.8 ? Math.sign(p.vx) : travelSign;
  const zoom = clamp(finite(setting.zoom, 1), 0.55, 1.8);
  const baseHeight = Math.max(19.2 / zoom, 18.5 / aspect);
  let focus = null, anticipation = 0;
  if (receiver && !menu) {
    const endpoint = current ? surfaceFrame(state, current, finite(current.driveSign, 1) < 0 ? 0 : 1) : p;
    const f = closestFrame(state, receiver, endpoint.x + 1.5, endpoint.y + 1.2);
    focus = forecast || f;
    const progress = current ? (finite(current.driveSign, 1) < 0 ? 1 - p.u : p.u) : 1;
    const forward = !current || p.speed * finite(current.driveSign, 1) > -0.5;
    anticipation = forward ? smooth((progress - 0.46) / 0.40) : 0;
    if (!current) anticipation = 1;
    // Do not zoom a fall into a remote platform on the far side of the room.
    anticipation *= clamp(1 - Math.max(0, Math.hypot(focus.x - p.x, focus.y - p.y) - 17) / 12, 0, 1);
  }
  const speedWiden = reducedMotion || menu ? 1 : 1 + clamp(speed - 13, 0, 16) * 0.0025;
  let targetHeight = baseHeight * speedWiden;
  if (focus && anticipation > 0.05) {
    const neededWidth = (Math.abs(focus.x - p.x) + 4.6) / 0.79;
    const neededHeight = (Math.abs(focus.y - p.y) + 5.0) / 0.62;
    targetHeight = Math.max(targetHeight, mix(baseHeight, Math.max(neededHeight, neededWidth / aspect), anticipation));
    targetHeight = Math.min(targetHeight, baseHeight * (portrait ? 1.35 : 1.45));
  }
  const viewWidth = targetHeight * aspect;
  let x = p.x + direction * 1.0 + clamp(p.vx * 0.14, -3.0, 3.0);
  let y = p.y + (portrait ? 0.6 : 1.1) + clamp(p.vy * 0.075, -1.3, 2.0);
  if (focus) {
    x = mix(x, p.x + (focus.x - p.x) * 0.43, anticipation * 0.82);
    y = mix(y, p.y + (focus.y - p.y) * 0.40, anticipation * 0.78);
  }
  if (menu) { x = finite(setting.x, x); y = finite(setting.y, y); }
  const b = level.bounds || {}, minX = finite(b.minX, x - 50) + viewWidth * 0.32,
    maxX = finite(b.maxX, x + 50) - viewWidth * 0.32;
  if (maxX >= minX) x = clamp(x, minX, maxX);
  const camera = menu ? { x, y, height: targetHeight } : containCamera({ x, y, height: targetHeight }, p, { width, height, touch });
  return { camera, receiverId: receiver?.id || null,
    receiver: focus, landing: guides ? forecast : null, anticipation, lastSurfaceId: last, travelSign: direction };
}

export function guideSegments(landing, span = 0.62) {
  if (!landing) return [];
  const at = (along, outward) => ({ x: landing.x + landing.tx * along + landing.nx * outward,
    y: landing.y + landing.ty * along + landing.ny * outward });
  return [[at(-span, 0.04), at(-span, 0.24)], [at(-span, 0.04), at(-span + 0.26, 0.04)],
    [at(span, 0.04), at(span, 0.24)], [at(span, 0.04), at(span - 0.26, 0.04)]];
}

export function bodyResponse(player, reducedMotion = false) {
  if (reducedMotion) return { stretch: 1, height: player.grip ? 0.92 : 1, roll: 1 };
  const catchTime = 0.25 - clamp(finite(player.catchFlash), 0, 0.25);
  const compression = player.catchFlash > 0 ? Math.exp(-catchTime * 15) * Math.cos(catchTime * 29) * 0.15 : 0;
  const flipPhase = 1 - clamp(finite(player.flipFlash) / 0.22, 0, 1);
  return { stretch: 1 + compression * 0.55, height: (player.grip ? 0.92 : 1) - compression,
    roll: player.flipFlash > 0 ? 1 - Math.sin(flipPhase * Math.PI) * 0.38 : 1 };
}
