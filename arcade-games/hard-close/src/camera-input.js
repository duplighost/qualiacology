// InputController reports the directions the player sees on the screen. The
// simulation uses world X/Z. Keep the conversion here so keyboard, touch and
// controller all follow the same camera; route demonstrations already use X/Z.
export function screenToWorld(input, cameraPosition, cameraLook) {
  let fx = cameraLook.x - cameraPosition.x;
  let fz = cameraLook.z - cameraPosition.z;
  const length = Math.hypot(fx, fz);
  if (length < 1e-6) { fx = 0; fz = 1; }
  else { fx /= length; fz /= length; }
  return {
    ...input,
    x: -fz * input.x + fx * input.z,
    z: fx * input.x + fz * input.z,
  };
}

export function cameraPose(state, level, portrait = false) {
  if (state.mode === 'title') {
    return { position: { x: 27, y: 27, z: -24 }, look: { x: -.8, y: 1, z: 21 } };
  }
  const p = state.player;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const ground = level.sections[state.sectionIndex]?.y || 0;
  // Move inside the entrance header's sightline near the staff gate. The
  // player still starts on the same authored surface; no wall is hidden.
  const distance = portrait ? 21 : 14.5 - 2.5 * clamp((8 - p.z) / 5, 0, 1);
  return {
    position: { x: p.x + 5.3, y: Math.max(p.y, ground) + (portrait ? 16.5 : 10.5), z: p.z - distance },
    look: { x: p.x + clamp(p.vx * .2, -2.5, 2.5), y: p.y + 1.1, z: p.z + clamp(p.vz * .32, -5, 6) + (state.phase === 'return' ? -1.5 : 2) },
  };
}
