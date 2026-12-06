(function attachTerrain(root) {
  const WIAV = root.WIAV ||= {};
  function createTerrainProfile(options = {}) {
    return Object.freeze({
      seed: options.seed ?? 1,
      amplitude: options.amplitude ?? 7,
      roughness: options.roughness ?? 1,
      scale: options.scale ?? 0.035,
      ridgeScale: options.ridgeScale ?? 0.013,
      ridgeStrength: options.ridgeStrength ?? 3.2,
      baseHeight: options.baseHeight ?? 0,
      basinX: options.basinX ?? 0,
      basinZ: options.basinZ ?? 0,
      basinDepth: options.basinDepth ?? 0,
    });
  }
  function rawHeight(profile, x, z) {
    if (profile.amplitude === 0 && profile.ridgeStrength === 0) return profile.baseHeight;
    const n = WIAV.fractalNoise2D(x * profile.scale * profile.roughness, z * profile.scale * profile.roughness, profile.seed, 5);
    const ridgeNoise = WIAV.fractalNoise2D(x * profile.ridgeScale, z * profile.ridgeScale, profile.seed + 99, 3);
    const ridge = Math.pow(1 - Math.abs(ridgeNoise), 2) * profile.ridgeStrength;
    const wave = Math.sin((x + profile.seed * 3) * 0.035) * Math.cos((z - profile.seed) * 0.026) * profile.amplitude * 0.18;
    const dx = x - profile.basinX; const dz = z - profile.basinZ;
    const basin = profile.basinDepth * Math.exp(-(dx * dx + dz * dz) / 900);
    return profile.baseHeight + n * profile.amplitude + ridge + wave - basin;
  }
  function sampleTerrain(profile, x, z) {
    const epsilon = 0.35;
    const height = rawHeight(profile, x, z);
    const hx = rawHeight(profile, x + epsilon, z) - rawHeight(profile, x - epsilon, z);
    const hz = rawHeight(profile, x, z + epsilon) - rawHeight(profile, x, z - epsilon);
    const nx = -hx / (2 * epsilon); const ny = 1; const nz = -hz / (2 * epsilon);
    const len = Math.hypot(nx, ny, nz) || 1;
    return { height, normal: { x: nx / len, y: ny / len, z: nz / len }, slope: 1 - ny / len };
  }
  WIAV.createTerrainProfile = createTerrainProfile;
  WIAV.sampleTerrainHeight = rawHeight;
  WIAV.sampleTerrain = sampleTerrain;
})(globalThis);
