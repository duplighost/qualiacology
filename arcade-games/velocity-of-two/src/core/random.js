export function normalizeSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const value = seed >>> 0;
    return value === 0 ? 0x6d2b79f5 : value;
  }
  const text = String(seed ?? 'velocity-of-two');
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  hash >>>= 0;
  return hash === 0 ? 0x6d2b79f5 : hash;
}

export function nextRandomState(state) {
  let value = state >>> 0;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  value >>>= 0;
  return {
    state: value === 0 ? 0x6d2b79f5 : value,
    value: (value >>> 0) / 4294967296,
  };
}

export function randomRange(state, minimum, maximum) {
  const next = nextRandomState(state);
  return {
    state: next.state,
    value: minimum + (maximum - minimum) * next.value,
  };
}

export function randomInt(state, minimum, maximumExclusive) {
  const next = nextRandomState(state);
  return {
    state: next.state,
    value: Math.floor(minimum + (maximumExclusive - minimum) * next.value),
  };
}
