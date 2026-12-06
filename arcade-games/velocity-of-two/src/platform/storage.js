const STORAGE_KEY = 'velocity-of-two.settings';

export const DEFAULT_SETTINGS = Object.freeze({
  musicVolume: 0.62,
  effectsVolume: 0.82,
  reducedShake: false,
  reducedFlash: false,
  quality: 'auto',
});

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function normalizeSettings(value = {}) {
  const music = Number(value.musicVolume);
  const effects = Number(value.effectsVolume);
  const quality = ['auto', 'high', 'low'].includes(value.quality) ? value.quality : 'auto';
  return {
    musicVolume: Number.isFinite(music) ? clamp(music, 0, 1) : DEFAULT_SETTINGS.musicVolume,
    effectsVolume: Number.isFinite(effects) ? clamp(effects, 0, 1) : DEFAULT_SETTINGS.effectsVolume,
    reducedShake: typeof value.reducedShake === 'boolean' ? value.reducedShake : DEFAULT_SETTINGS.reducedShake,
    reducedFlash: typeof value.reducedFlash === 'boolean' ? value.reducedFlash : DEFAULT_SETTINGS.reducedFlash,
    quality,
  };
}

function availableLocalStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadSettings(storage = undefined) {
  const target = storage === undefined ? availableLocalStorage() : storage;
  if (!target || typeof target.getItem !== 'function') return { ...DEFAULT_SETTINGS };
  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage = undefined, settings = {}) {
  const normalized = normalizeSettings(settings);
  const target = storage === undefined ? availableLocalStorage() : storage;
  if (target && typeof target.setItem === 'function') {
    try {
      target.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Browsers may deny storage in private contexts. The normalized settings remain usable in memory.
    }
  }
  return normalized;
}

export { STORAGE_KEY };
