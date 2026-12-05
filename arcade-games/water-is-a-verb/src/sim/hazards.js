(function attachHazards(root) {
  const WIAV = root.WIAV ||= {};
  function createHazardState(stage) {
    return { type: stage.hazard.type, strength: stage.hazard.strength, time: 0, items: Array.from({length:stage.hazard.count},(_,i)=>({ phase:(i/stage.hazard.count)*Math.PI*2, lane:i })) };
  }
  function stepHazards(state, player, terrainSample, dt) {
    state.time += dt;
    const x = player.position.x; const z = player.position.z;
    let metric = 99; let pushX = 0; let pushZ = 0;
    const t = state.time; const s = state.strength;
    switch (state.type) {
      case 'root-pulse': {
        for (const item of state.items) {
          const cx = Math.sin(item.phase * 1.7) * 35; const cz = -15 + item.lane * 25;
          const ring = 8 + ((t * 5 + item.phase * 7) % 22);
          const d = Math.abs(Math.hypot(x-cx,z-cz)-ring); metric = Math.min(metric,d);
        } break;
      }
      case 'rain-curtain': {
        const band = Math.abs(((x + t*9 + 120)%28)-14); metric=band; pushX = band<3 ? s*4 : 0; break;
      }
      case 'dry-front': {
        const band = Math.abs(((z - t*7 + 140)%36)-18); metric=band; pushZ = band<3 ? -s*3 : 0; break;
      }
      case 'heat-fold': {
        const v = Math.abs(Math.sin(x*.08+t*.6)+Math.cos(z*.07-t*.4)); metric=v*5; break;
      }
      case 'tidal-shear': {
        const line = Math.abs(x - Math.sin(z*.045+t*.75)*24); metric=line; pushX=line<5 ? Math.cos(t+z*.03)*s*5 : 0; break;
      }
      case 'ice-crack': {
        const line = Math.abs(Math.sin(x*.055+z*.025+t*.45))*14; metric=line; break;
      }
      default: break;
    }
    const near = metric < 5.5;
    const hit = metric < 1.55;
    if (hit) {
      player.velocity.x += pushX * dt * 10;
      player.velocity.z += pushZ * dt * 10;
      player.velocity.x *= Math.max(.72,1-dt*s*.9);
      player.velocity.z *= Math.max(.72,1-dt*s*.9);
      player.flow = Math.max(0,player.flow-dt*.16*s);
    }
    return { near, hit, metric, pushX, pushZ };
  }
  WIAV.createHazardState = createHazardState;
  WIAV.stepHazards = stepHazards;
})(globalThis);
