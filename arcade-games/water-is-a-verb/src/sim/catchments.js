(function attachCatchments(root) {
  const WIAV = root.WIAV ||= {};
  function createCatchmentState(definitions) {
    return {
      activeIndex: 0,
      items: definitions.map((item, index) => ({
        id: item.id ?? `catchment-${index + 1}`,
        x: item.x, z: item.z, radius: item.radius ?? 3.2,
        status: 'dry', arrivalDistance: null, hydration: 0,
      })),
      completed: false,
      justHydrated: null,
    };
  }
  function stepCatchments(state, trail, playerPosition, dt) {
    state.justHydrated = null;
    const item = state.items[state.activeIndex];
    if (!item) { state.completed = true; return state; }
    const distance = Math.hypot(playerPosition.x - item.x, playerPosition.z - item.z);
    if (item.status === 'dry' && distance <= item.radius) {
      item.status = 'awaiting';
      item.arrivalDistance = trail.totalLength;
    }
    if (item.status === 'awaiting') {
      const target = Math.max(0.0001, item.arrivalDistance || 0);
      item.hydration = Math.max(item.hydration, Math.min(0.92, trail.waterDistance / target));
      if (trail.waterDistance + 0.02 >= target) {
        item.status = 'hydrated';
        item.hydration = 1;
        state.justHydrated = item.id;
        state.activeIndex += 1;
        state.completed = state.activeIndex >= state.items.length;
      }
    }
    return state;
  }
  WIAV.createCatchmentState = createCatchmentState;
  WIAV.stepCatchments = stepCatchments;
})(globalThis);
