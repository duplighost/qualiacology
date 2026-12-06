(function attachPlayer(root) {
  const WIAV = root.WIAV ||= {};
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const moveToward = (current, target, maxDelta) => current < target ? Math.min(target, current + maxDelta) : Math.max(target, current - maxDelta);
  function createPlayerState(options = {}) {
    const tuning = Object.freeze({
      maxSpeed: 14,
      surgeSpeed: 23,
      groundAcceleration: 52,
      groundDeceleration: 34,
      airAcceleration: 13,
      gravity: 25,
      glideGravity: 8.5,
      jumpSpeed: 9.6,
      coyoteTime: 0.12,
      jumpBufferTime: 0.13,
      rideHeight: 0.7,
    });
    return {
      position: { x: options.x ?? 0, y: (options.groundHeight ?? 0) + tuning.rideHeight, z: options.z ?? 0 },
      velocity: { x: 0, y: 0, z: 0 },
      heading: 0,
      grounded: true,
      coyoteRemaining: tuning.coyoteTime,
      jumpBufferRemaining: 0,
      flow: 0.55,
      surge: 0,
      landingImpact: 0,
      distanceTravelled: 0,
      tuning,
    };
  }
  function stepPlayer(state, input, terrain, dt) {
    const t = state.tuning;
    const previousX = state.position.x; const previousZ = state.position.z;
    state.landingImpact = Math.max(0, state.landingImpact - dt * 4);
    if (input.jumpPressed) state.jumpBufferRemaining = t.jumpBufferTime;
    else state.jumpBufferRemaining = Math.max(0, state.jumpBufferRemaining - dt);
    state.coyoteRemaining = state.grounded ? t.coyoteTime : Math.max(0, state.coyoteRemaining - dt);

    const yaw = input.cameraYaw || 0;
    let mx = clamp(input.moveX || 0, -1, 1); let my = clamp(input.moveY || 0, -1, 1);
    const inputLength = Math.hypot(mx, my);
    if (inputLength > 1) { mx /= inputLength; my /= inputLength; }
    const forwardX = Math.sin(yaw); const forwardZ = Math.cos(yaw);
    const rightX = Math.cos(yaw); const rightZ = -Math.sin(yaw);
    const dirX = rightX * mx + forwardX * my;
    const dirZ = rightZ * mx + forwardZ * my;

    const canSurge = Boolean(input.surgeHeld) && state.flow > 0.02 && inputLength > 0.05;
    const topSpeed = canSurge ? t.surgeSpeed : t.maxSpeed;
    const targetX = dirX * topSpeed; const targetZ = dirZ * topSpeed;
    const authority = state.grounded ? t.groundAcceleration : t.airAcceleration;
    const decel = state.grounded ? t.groundDeceleration : t.airAcceleration * 0.25;
    const accel = inputLength > 0.02 ? authority : decel;
    state.velocity.x = moveToward(state.velocity.x, targetX, accel * dt);
    state.velocity.z = moveToward(state.velocity.z, targetZ, accel * dt);

    if (canSurge) {
      state.flow = Math.max(0, state.flow - dt * 0.18);
      state.surge = moveToward(state.surge, 1, dt * 5);
    } else {
      const horizontalSpeed = Math.hypot(state.velocity.x, state.velocity.z);
      state.flow = Math.min(1, state.flow + dt * (0.035 + horizontalSpeed * 0.0018));
      state.surge = moveToward(state.surge, 0, dt * 3.5);
    }

    if (state.jumpBufferRemaining > 0 && state.coyoteRemaining > 0) {
      state.velocity.y = t.jumpSpeed;
      state.grounded = false;
      state.coyoteRemaining = 0;
      state.jumpBufferRemaining = 0;
    }

    const gravity = (!state.grounded && input.jumpHeld && state.velocity.y < 2.8) ? t.glideGravity : t.gravity;
    if (!state.grounded) state.velocity.y -= gravity * dt;

    state.position.x += state.velocity.x * dt;
    state.position.z += state.velocity.z * dt;
    state.position.y += state.velocity.y * dt;
    const ground = WIAV.sampleTerrain(terrain, state.position.x, state.position.z);
    const floor = ground.height + t.rideHeight;
    if (state.position.y <= floor && state.velocity.y <= 0) {
      const impact = Math.min(1, Math.abs(state.velocity.y) / 12);
      state.position.y = floor;
      state.velocity.y = 0;
      if (!state.grounded) state.landingImpact = impact;
      state.grounded = true;
      state.coyoteRemaining = t.coyoteTime;
      if (state.jumpBufferRemaining > 0) {
        state.velocity.y = t.jumpSpeed;
        state.grounded = false;
        state.jumpBufferRemaining = 0;
        state.coyoteRemaining = 0;
      }
    } else {
      state.grounded = false;
    }

    const speed = Math.hypot(state.velocity.x, state.velocity.z);
    if (speed > 0.1) state.heading = Math.atan2(state.velocity.x, state.velocity.z);
    state.distanceTravelled += Math.hypot(state.position.x - previousX, state.position.z - previousZ);
    return state;
  }
  WIAV.createPlayerState = createPlayerState;
  WIAV.stepPlayer = stepPlayer;
})(globalThis);
