(function () {
  "use strict";

  const length = 8200;
  const startX = 220;
  const startY = 410;
  const cradleX = 7950;
  const cradleY = 406;
  const maxY = 737;
  const minY = 73;
  const sampleRate = 120;
  const flowExtent = 440;
  const flowWidth = 86;
  const inputBuffer = 0.12;
  const giftGrace = 160;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const number = (n, fallback) => (Number.isFinite(n) ? n : fallback);
  const schools = [
    [735, 400, "#f5bf70"],
    [1960, 225, "#8adccc"],
    [3140, 545, "#b9d888"],
    [4230, 286, "#bcacf4"],
    [5380, 476, "#f0939b"],
    [6910, 250, "#acd9ef"],
  ];
  const nurseries = [
    [1030, 476],
    [2270, 277],
    [3390, 593],
    [4580, 621],
    [5680, 455],
    [7185, 316],
  ];
  const bells = [
    [1680, 444, 102, 4.3, 0.14, "bell"],
    [2840, 258, 117, 4.7, 0.63, "bell"],
    [3870, 418, 141, 4.2, 0.28, "rib"],
    [4385, 421, 128, 3.8, 0.91, "rib"],
    [5200, 264, 115, 4.1, 0.78, "rib"],
    [6050, 483, 155, 4.4, 0.54, "eye"],
    [6570, 282, 141, 4.0, 0.15, "eye"],
    [7450, 438, 125, 3.6, 0.45, "eye"],
  ];

  function initial() {
    return {
      version: 1,
      length,
      startX,
      startY,
      cradleX,
      cradleY,
      time: 0,
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      angle: 0,
      phase: "out",
      schools: schools.map(([x, y, color], id) => ({
        id,
        x,
        y,
        color,
        status: "wild",
      })),
      nests: nurseries.map(([x, y], id) => ({
        id,
        x,
        y,
        voice: null,
        color: null,
        armed: true,
        lastLaunch: -30,
        flowX: 1,
        flowY: 0,
      })),
      cargo: [],
      hazards: bells.map(([x, anchorY, r, period, offset, kind], id) => ({
        id,
        x,
        y: anchorY,
        anchorY,
        r,
        period,
        offset,
        kind,
        phase: 0,
        active: false,
        warning: false,
        aimDX: -1,
        aimDY: 0,
        cutCycle: -1,
      })),
      child: null,
      pendingPulse: null,
      riding: null,
      previousRideNest: -1,
      learnedVoices: [],
      replyVoice: null,
      replyUntil: 0,
      nextLearnAt: 0,
      exploring: false,
      completedAt: null,
      completion: null,
      events: [],
      targetNest: -1,
      feedTarget: -1,
      feedProgress: 0,
      feeding: false,
      drawId: -1,
      burst: 0,
      burstKind: "",
      burstX: 1,
      burstY: 0,
      burstSpeed: 0,
      strokeCooldown: 0,
      recovery: 0,
      headingX: 1,
      headingY: 0,
      metrics: {
        taken: 0,
        planted: 0,
        spent: 0,
        strokes: 0,
        slings: 0,
        hits: 0,
        pressureCuts: 0,
        distance: 0,
        maxSpeed: 0,
        homeTime: 0,
        flowTime: 0,
        flowDistance: 0,
        childFlowTime: 0,
        childFlowDistance: 0,
      },
      heard: [],
      inspected: [],
      lastX: startX,
      lastY: startY,
    };
  }

  function emit(s, type, spot, extra) {
    s.events.push(Object.assign({ type, x: spot.x, y: spot.y }, extra));
  }

  function updateTargets(s) {
    // The displayed target is also the target consumed by the next input edge.
    let nest = -1;
    let nestDistance = Infinity;
    let school = -1;
    let schoolDistance = Infinity;
    if (s.cargo.length) {
      for (const n of s.nests) {
        if (n.voice !== null) continue;
        const d = dist(s, n);
        const reach = n.id === s.targetNest ? 128 : 108;
        if (d <= reach && d < nestDistance) {
          nest = n.id;
          nestDistance = d;
        }
      }
    }
    for (const f of s.schools) {
      if (f.status !== "wild") continue;
      const d = dist(s, f);
      const reach = f.id === s.drawId ? 231 : 206;
      if (d <= reach && d < schoolDistance) {
        school = f.id;
        schoolDistance = d;
      }
    }
    s.targetNest = nest;
    s.feedTarget = school;
  }

  function feed(s, held, dt) {
    const id = s.feedTarget;
    s.feeding = Boolean(held && id >= 0);
    if (s.drawId !== id) s.feedProgress = 0;
    s.drawId = id;
    if (!s.feeding) {
      s.feedProgress = Math.max(0, s.feedProgress - 2.4 * dt);
      return;
    }
    const f = s.schools[id];
    const closeness = 1 - clamp(dist(s, f) / 231, 0, 1);
    s.feedProgress += dt * (2.1 + 1.3 * closeness);
    if (s.feedProgress < 1) return;
    f.status = "carried";
    s.cargo.push(id);
    s.metrics.taken++;
    emit(s, "take", f, { id });
    s.drawId = -1;
    s.feedProgress = 0;
    s.feeding = false;
    updateTargets(s);
  }

  function launch(s, kind, dirX, dirY, speed, duration) {
    const l = Math.hypot(dirX, dirY) || 1;
    s.burstX = dirX / l;
    s.burstY = dirY / l;
    s.burstSpeed = speed;
    s.burst = duration;
    s.burstKind = kind;
    s.vx = s.burstX * speed;
    s.vy = s.burstY * speed;
  }

  function unit(x, y, fallbackX = 1, fallbackY = 0) {
    x = number(x, fallbackX);
    y = number(y, fallbackY);
    const originalNorm = Math.hypot(x, y);
    if (Number.isFinite(originalNorm) && Math.abs(originalNorm - 1) < 1e-12) return { x, y };
    const scale = Math.max(Math.abs(x), Math.abs(y));
    if (scale < 1e-9) return { x: fallbackX, y: fallbackY };
    x /= scale;
    y /= scale;
    const norm = Math.hypot(x, y);
    return { x: x / norm, y: y / norm };
  }

  function intent(s) {
    const n = s.nests[s.targetNest];
    const heading = unit(s.headingX, s.headingY);
    return {
      kind: n && n.voice === null && s.cargo.length ? "plant" : s.cargo.length ? "burst" : "stroke",
      voiceId: s.cargo.length ? s.cargo[0] : null,
      nestId: n && n.voice === null && s.cargo.length ? n.id : null,
      headingX: heading.x,
      headingY: heading.y,
    };
  }

  function copyIntent(value) {
    if (!value || !["stroke", "burst", "plant"].includes(value.kind)) return null;
    const direction = unit(value.headingX, value.headingY);
    const command = {
      kind: value.kind,
      voiceId: Number.isInteger(value.voiceId) ? value.voiceId : null,
      nestId: Number.isInteger(value.nestId) ? value.nestId : null,
      headingX: direction.x,
      headingY: direction.y,
    };
    if (typeof value.presentationId === "string" || Number.isFinite(value.presentationId))
      command.presentationId = value.presentationId;
    return command;
  }

  function cancelPending(s) {
    s.pendingPulse = null;
  }

  function decline(s, command, reason) {
    if (command && command.kind !== "stroke")
      emit(s, "action-declined", s, { reason, intent: Object.assign({}, command) });
  }

  function pulse(s, presented) {
    const command = copyIntent(presented === undefined ? intent(s) : presented);
    if (!command) {
      cancelPending(s);
      return;
    }
    s.pendingPulse = { intent: command, expiresAt: s.time + inputBuffer };
  }

  function performPending(s) {
    const pending = s.pendingPulse;
    if (!pending) return;
    const command = pending.intent;
    if (s.time > pending.expiresAt + 1e-8) {
      cancelPending(s);
      decline(s, command, "expired");
      return;
    }
    if (s.strokeCooldown > 1e-8) return;
    cancelPending(s);
    const extra = { intent: Object.assign({}, command) };
    if (command.kind === "stroke") {
      s.metrics.strokes++;
      s.strokeCooldown = 0.55;
      launch(s, "stroke", command.headingX, command.headingY, 585, 0.19);
      emit(s, "stroke", s, extra);
      return;
    }
    const cargoIndex = s.cargo.indexOf(command.voiceId);
    if (cargoIndex < 0) {
      decline(s, command, "voice-unavailable");
      return;
    }
    if (command.kind === "plant") {
      const n = s.nests[command.nestId];
      if (!n || n.voice !== null || dist(s, n) > giftGrace) {
        decline(s, command, "nursery-unavailable");
        return;
      }
      s.cargo.splice(cargoIndex, 1);
      n.voice = command.voiceId;
      n.color = s.schools[n.voice].color;
      n.armed = false;
      n.flowX = command.headingX;
      n.flowY = command.headingY;
      s.schools[n.voice].status = "planted";
      s.metrics.planted++;
      s.strokeCooldown = 0.25;
      emit(s, "plant", n, Object.assign(extra, { id: n.voice, nest: n.id }));
      updateTargets(s);
      return;
    }
    s.cargo.splice(cargoIndex, 1);
    s.schools[command.voiceId].status = "spent";
    s.metrics.spent++;
    s.strokeCooldown = 0.36;
    launch(s, "burst", command.headingX, command.headingY, 1120, 0.64);
    emit(s, "burst", s, Object.assign(extra, { id: command.voiceId }));
  }

  // Renderer and both swimmers use this one bounded geometric description.
  function flowPoint(n, signedDistance) {
    const u = clamp(number(signedDistance, 0), -flowExtent, flowExtent);
    const direction = unit(n.flowX, n.flowY);
    const bend = 52 * Math.sin(Math.PI * u / flowExtent);
    const bendSlope = 52 * Math.PI / flowExtent * Math.cos(Math.PI * u / flowExtent);
    const offsetX = direction.x * u - direction.y * bend;
    const offsetY = direction.y * u + direction.x * bend;
    const dx = direction.x - direction.y * bendSlope;
    const rawDY = direction.y + direction.x * bendSlope;
    const room = Math.max(12, offsetY >= 0 ? maxY - 28 - n.y : n.y - minY - 28);
    const bounded = Math.tanh(offsetY / room);
    const tangent = unit(dx, rawDY * (1 - bounded * bounded));
    return { x: n.x + offsetX, y: n.y + room * bounded, tx: tangent.x, ty: tangent.y };
  }

  function flowAt(s, point) {
    let best = null;
    for (const n of s.nests) {
      if (n.voice === null || Math.abs(point.x - n.x) > 570 || Math.abs(point.y - n.y) > 570) continue;
      let nearest = Infinity, closestU = 0;
      let a = flowPoint(n, -flowExtent);
      for (let i = 1; i <= 16; i++) {
        const u = -flowExtent + i * flowExtent / 8;
        const b = flowPoint(n, u);
        const dx = b.x - a.x, dy = b.y - a.y;
        const square = dx * dx + dy * dy;
        const t = square > 1e-9 ? clamp(((point.x-a.x)*dx + (point.y-a.y)*dy) / square, 0, 1) : 0;
        const distance = Math.hypot(point.x - a.x - dx*t, point.y - a.y - dy*t);
        if (distance < nearest) { nearest = distance; closestU = u - flowExtent/8 + t*flowExtent/8; }
        a = b;
      }
      if (nearest >= flowWidth) continue;
      const edge = clamp((flowExtent - Math.abs(closestU)) / 65, 0, 1);
      const taper = edge * edge * (3 - 2 * edge);
      const strength = Math.pow(1 - nearest / flowWidth, 2) * taper;
      if (strength < 0.002 || best && best.strength >= strength) continue;
      const center = flowPoint(n, closestU);
      best = Object.assign({
        nestId: n.id, voiceId: n.voice, distance: nearest, strength,
        u: closestU, width: flowWidth,
      }, center);
    }
    return best;
  }

  function assistance(field, dx, dy) {
    if (!field || Math.hypot(dx, dy) < 0.08) return null;
    const direction = unit(dx, dy);
    const alignment = direction.x * field.tx + direction.y * field.ty;
    if (Math.abs(alignment) <= 0.45) return null;
    const strength = field.strength * Math.pow((Math.abs(alignment) - 0.45) / 0.55, 2);
    if (strength < 0.008) return null;
    return {
      nestId: field.nestId, voiceId: field.voiceId, strength,
      direction: Math.sign(alignment) || 1,
    };
  }

  function closestOnRib(s, h) {
    const vx = h.bx - h.ax,
      vy = h.by - h.ay;
    const t = clamp(((s.x - h.ax) * vx + (s.y - h.ay) * vy) / (vx * vx + vy * vy), 0, 1);
    return { x: h.ax + t * vx, y: h.ay + t * vy };
  }

  function currents(s, dt) {
    for (const h of s.hazards) {
      if (Math.abs(s.x - h.x) > 785) continue;
      if (h.kind === "rib") {
        const influence = Math.max(0, 1 - dist(s, h) / (h.r * 2));
        s.vy += influence * (s.phase === "out" ? 405 : -470) * dt;
      }
      if (!h.active || s.recovery > 0) continue;
      let fromX = h.x,
        fromY = h.y;
      let hit;
      if (h.kind === "bell") {
        hit = Math.abs(dist(s, h) - h.ringRadius) <= h.ringWidth / 2 + 12;
      } else if (h.kind === "rib") {
        const point = closestOnRib(s, h);
        fromX = point.x;
        fromY = point.y;
        hit = dist(s, point) <= h.ribWidth / 2 + 12;
      } else {
        fromX = h.waveX;
        fromY = h.waveY;
        hit = Math.hypot(s.x - fromX, s.y - fromY) <= h.waveRadius + 12;
      }
      if (!hit) continue;
      if (s.burst > 0 && s.burstKind !== "stroke") {
        const cycle = Math.floor(s.time / h.period + h.offset);
        if (h.cutCycle !== cycle) {
          h.cutCycle = cycle;
          s.metrics.pressureCuts++;
          emit(s, "cut", s, { id: h.id, kind: h.kind });
        }
        continue;
      }
      let nx = s.x - fromX,
        ny = s.y - fromY;
      if (Math.hypot(nx, ny) < 1) {
        nx = -s.headingX;
        ny = -s.headingY;
      }
      const n = Math.hypot(nx, ny) || 1;
      nx /= n;
      ny /= n;
      s.vx = s.vx * 0.23 + nx * 345;
      s.vy = s.vy * 0.23 + ny * 345;
      s.x = clamp(s.x + nx * 8, 64, length - 64);
      s.y = clamp(s.y + ny * 8, minY, maxY);
      s.burst = 0;
      s.recovery = 1.02;
      s.metrics.hits++;
      emit(s, "hit", s, { id: h.id, kind: h.kind, nx, ny });
    }
  }

  function updateWater(s, dt = 0) {
    for (const h of s.hazards) {
      const wasWarning = h.warning;
      h.phase = (s.time / h.period + h.offset) % 1;
      const p = h.phase;
      if (h.kind === "bell") {
        h.y = h.anchorY + Math.sin(s.time * 0.59 + h.id * 1.7) * 13;
        h.warning = p >= 0.29 && p < 0.53;
        h.active = p >= 0.53 && p < 0.93;
        const age = clamp((p - 0.53) / 0.4, 0, 1);
        h.ringRadius = 17 + age * (h.r * 1.62 - 17);
        h.ringWidth = 13 + 7 * age;
      } else if (h.kind === "rib") {
        h.warning = p >= 0.25 && p < 0.53;
        h.active = p >= 0.53 && p < 0.85;
        const floor = h.id === 4;
        const direction = h.id === 3 ? -1 : 1;
        h.ax = h.x;
        h.ay = floor ? 836 : -26;
        h.by = h.anchorY + (floor ? -7 : 109);
        const sweep = clamp((p - 0.53) / 0.32, 0, 1);
        const retract = clamp((p - 0.85) / 0.15, 0, 1);
        const t = sweep * (1 - retract);
        h.bx = h.x + direction * (-190 + 390 * t * t * (3 - 2 * t));
        h.endX = h.x + direction * 200;
        h.endY = h.by;
        h.ribWidth = 23;
      } else {
        h.warning = p >= 0.11 && p < 0.58;
        h.tracking = p < 0.34;
        h.locked = p >= 0.34 && p < 0.58;
        h.active = p >= 0.58 && p < 0.96;
        if (h.tracking && dt > 0 && Math.abs(s.x - h.x) < 1100) {
          const dx = s.x - h.x,
            dy = s.y - h.y;
          const distance = Math.hypot(dx, dy);
          if (distance > 9) {
            const a = Math.atan2(h.aimDY, h.aimDX);
            const turn = wrap(Math.atan2(dy, dx) - a) * ease(7.5, dt);
            h.aimDX = Math.cos(a + turn);
            h.aimDY = Math.sin(a + turn);
          }
        }
        const reach = 608;
        const travel = clamp((p - 0.58) / 0.38, 0, 1);
        h.aimX = h.x + h.aimDX * reach;
        h.aimY = h.y + h.aimDY * reach;
        h.waveX = h.x + h.aimDX * reach * travel;
        h.waveY = h.y + h.aimDY * reach * travel;
        h.waveRadius = 24 + 26 * travel;
      }
      if (dt > 0 && h.warning && !wasWarning && Math.abs(s.x - h.x) < 750) {
        emit(s, "warning", h, { id: h.id, kind: h.kind });
      }
    }
  }

  function swim(s, input, dt) {
    let x = clamp(number(input.x, 0), -1, 1);
    let y = clamp(number(input.y, 0), -1, 1);
    const magnitude = Math.hypot(x, y);
    if (magnitude > 1) { x /= magnitude; y /= magnitude; }
    const steering = magnitude > 0.08;
    if (steering) {
      const direction = unit(x, y);
      s.headingX = direction.x;
      s.headingY = direction.y;
    }
    if (input.pulse) pulse(s, input.pulseIntent);
    performPending(s);
    s.riding = null;
    if (s.burst > 0) {
      const steer = s.burstKind === "sling" ? 0.45 : 1.35;
      if (steering) {
        const a = Math.atan2(s.burstY, s.burstX);
        const toward = clamp(wrap(Math.atan2(y, x) - a), -1.2, 1.2);
        s.burstX = Math.cos(a + toward * steer * dt);
        s.burstY = Math.sin(a + toward * steer * dt);
      }
      const fade = 0.7 + 0.3 * Math.min(1, s.burst / 0.24);
      s.vx = s.burstX * s.burstSpeed * fade;
      s.vy = s.burstY * s.burstSpeed * fade;
      s.burst = Math.max(0, s.burst - dt);
    } else {
      let targetX = x * 382, targetY = y * 330;
      const field = steering ? flowAt(s, s) : null;
      const ride = assistance(field, x, y);
      if (ride) {
        const speed = 740 * ride.strength * ride.direction;
        targetX += field.tx * speed;
        targetY += field.ty * speed;
        s.riding = ride;
      }
      const rate = steering ? 10.8 : 12.2;
      s.vx += (targetX - s.vx) * ease(rate, dt);
      s.vy += (targetY - s.vy) * ease(rate, dt);
    }
    currents(s, dt);
    s.lastX = s.x;
    s.lastY = s.y;
    s.x = clamp(s.x + s.vx * dt, 64, length - 64);
    s.y = clamp(s.y + s.vy * dt, minY, maxY);
    if ((s.x === 64 && s.vx < 0) || (s.x === length - 64 && s.vx > 0)) s.vx = 0;
    if ((s.y === minY && s.vy < 0) || (s.y === maxY && s.vy > 0)) s.vy = 0;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 24) {
      const facing = Math.atan2(s.vy, s.vx);
      s.angle = wrap(s.angle + wrap(facing - s.angle) * ease(15, dt));
    }
    const moved = Math.hypot(s.x - s.lastX, s.y - s.lastY);
    s.metrics.distance += moved;
    s.metrics.maxSpeed = Math.max(s.metrics.maxSpeed, speed);
    if (s.riding && s.riding.strength > 0.04 && speed > 100) {
      s.metrics.flowTime += dt;
      s.metrics.flowDistance += moved;
    }
  }

  function visitNests(s) {
    const ride = s.riding;
    if (ride && ride.strength > 0.12 && Math.hypot(s.vx, s.vy) > 170) {
      const n = s.nests[ride.nestId];
      if (s.previousRideNest !== n.id && s.time - n.lastLaunch >= 0.75) {
        n.lastLaunch = s.time;
        n.armed = false;
        s.metrics.slings++;
        emit(s, "sling", s, { id: n.voice, nest: n.id, strength: ride.strength, direction: ride.direction });
      }
      s.previousRideNest = n.id;
    } else s.previousRideNest = -1;
    for (const n of s.nests) if (dist(s, n) > 151) n.armed = true;
  }

  function learnVoice(s, id, source, spot, nestId = null) {
    if (s.learnedVoices.includes(id) || s.time < s.nextLearnAt) return false;
    s.learnedVoices.push(id);
    s.replyVoice = id;
    s.replyUntil = s.time + 2.4;
    s.nextLearnAt = s.time + 1.25;
    if (nestId !== null && !s.heard.includes(nestId)) s.heard.push(nestId);
    emit(s, "learn", spot, { id, source, nest: nestId });
    emit(s, "echo", spot, { id, source, nest: nestId });
    return true;
  }

  function childStep(s, dt) {
    const c = s.child;
    if (!c) return;
    c.modeFor = Math.max(0, c.modeFor - dt);
    if (c.modeFor <= 0) c.mode = "follow";
    if (c.mode === "follow") {
      const n = s.nests.find(n => n.voice !== null && !s.heard.includes(n.id) &&
        s.x > n.x - 12 && s.x < n.x + 455 && Math.abs(s.y - n.y) < 282);
      const f = s.schools.find(f => f.status !== "wild" && !s.inspected.includes(f.id) && dist(c, f) < 210);
      if (n) {
        c.mode = "guide"; c.modeFor = 1.1;
        c.goalX = n.x - 90; c.goalY = n.y;
      } else if (f) {
        s.inspected.push(f.id);
        c.mode = "listen"; c.modeFor = 0.62;
        c.goalX = f.x + 40; c.goalY = f.y - 12;
        emit(s, "listen", f, { id: f.id });
      }
    }
    let targetX = c.goalX, targetY = c.goalY;
    if (c.mode === "follow") {
      targetX = s.x - s.headingX * 71 - 9;
      targetY = s.y - s.headingY * 45 + 31 + Math.sin(s.time * 2.8) * 8;
      if (s.riding && dist(c, s) < 430) {
        const field = flowAt(s, s);
        if (field) {
          const onLine = flowPoint(s.nests[field.nestId], field.u - s.riding.direction * 95);
          targetX = onLine.x; targetY = onLine.y;
        }
      }
    }
    const dx = targetX - c.x, dy = targetY - c.y;
    const gap = Math.hypot(dx, dy);
    const ownerGap = dist(c, s);
    const speed = Math.min(gap * 6.2, ownerGap > 240 ? 1280 : 650);
    const direction = gap > 0.01 ? unit(dx, dy) : { x: 0, y: 0 };
    let targetVX = direction.x * speed, targetVY = direction.y * speed;
    const field = gap > 20 ? flowAt(s, c) : null;
    c.riding = assistance(field, direction.x, direction.y);
    if (c.riding) {
      const boost = 740 * c.riding.strength * c.riding.direction;
      targetVX += field.tx * boost; targetVY += field.ty * boost;
    }
    c.vx = number(c.vx, 0) + (targetVX - number(c.vx, 0)) * ease(12.2, dt);
    c.vy = number(c.vy, 0) + (targetVY - number(c.vy, 0)) * ease(12.2, dt);
    const beforeX = c.x, beforeY = c.y;
    c.x = clamp(c.x + c.vx * dt, 45, length - 45);
    c.y = clamp(c.y + c.vy * dt, minY - 15, maxY + 15);
    if (Math.hypot(c.vx, c.vy) > 9)
      c.angle = wrap(c.angle + wrap(Math.atan2(c.vy, c.vx) - c.angle) * ease(9, dt));
    if (c.riding && c.riding.strength > 0.04 && Math.hypot(c.vx, c.vy) > 100) {
      s.metrics.childFlowTime += dt;
      s.metrics.childFlowDistance += Math.hypot(c.x - beforeX, c.y - beforeY);
    }
    const nursery = s.nests.find(n => n.voice !== null && dist(c, n) < 205 && !s.learnedVoices.includes(n.voice));
    const school = s.schools.find(f => f.status === "wild" && dist(c, f) < 190 && !s.learnedVoices.includes(f.id));
    if (nursery) learnVoice(s, nursery.voice, "planted", c, nursery.id);
    else if (school) learnVoice(s, school.id, "wild", c);
    else if (ownerGap < 155) {
      const voice = s.cargo.find(id => !s.learnedVoices.includes(id));
      if (voice !== undefined) learnVoice(s, voice, "carried", c);
    }
    for (const n of s.nests)
      if (n.voice !== null && s.learnedVoices.includes(n.voice) && dist(c, n) < 205 && !s.heard.includes(n.id))
        s.heard.push(n.id);
  }

  function completionSnapshot(s, saved) {
    const validId = id => Number.isInteger(id) && id >= 0 && id < schools.length;
    const statuses = saved && Array.isArray(saved.status) ? s.schools.map((f, id) =>
      ["wild", "carried", "planted", "spent"].includes(saved.status[id]) ? saved.status[id] : "wild") :
      s.schools.map(f => f.status);
    const cargo = saved && Array.isArray(saved.cargo) ? [...new Set(saved.cargo.filter(validId))].filter(id => statuses[id] === "carried") : s.cargo.slice();
    const planted = saved && Array.isArray(saved.nests) ? saved.nests.slice(0, s.nests.length).map(id => validId(id) ? id : null) : s.nests.map(n => n.voice);
    const occupied = new Set();
    for (let i = 0; i < planted.length; i++) {
      const id = planted[i];
      if (id === null || statuses[id] !== "planted" || occupied.has(id)) planted[i] = null;
      else occupied.add(id);
    }
    while (planted.length < s.nests.length) planted.push(null);
    for (let id = 0; id < statuses.length; id++) {
      if (statuses[id] === "carried" && !cargo.includes(id)) statuses[id] = "wild";
      if (statuses[id] === "planted" && !occupied.has(id)) statuses[id] = "wild";
    }
    const metrics = {};
    for (const key of Object.keys(s.metrics)) metrics[key] = clamp(number(saved?.metrics?.[key], s.metrics[key]), 0, 1e12);
    metrics.taken = statuses.filter(status => status !== "wild").length;
    metrics.planted = statuses.filter(status => status === "planted").length;
    metrics.spent = statuses.filter(status => status === "spent").length;
    const learned = saved && Array.isArray(saved.learnedVoices) ? [...new Set(saved.learnedVoices.filter(validId))] : s.learnedVoices.slice();
    return Object.freeze({
      time: clamp(number(saved?.time, s.time), 0, s.time),
      metrics: Object.freeze(metrics), status: Object.freeze(statuses),
      cargo: Object.freeze(cargo), nests: Object.freeze(planted), learnedVoices: Object.freeze(learned),
    });
  }

  function explore(s) {
    if (s.phase !== "ended") return s;
    if (!s.completion) s.completion = completionSnapshot(s);
    if (s.completedAt === null) s.completedAt = s.completion.time;
    s.exploring = true;
    cancelPending(s);
    return s;
  }

  function progress(s) {
    if (s.phase === "out" && Math.hypot(s.x - cradleX, s.y - cradleY) < 173) {
      s.phase = "home";
      s.child = {
        x: cradleX,
        y: cradleY + 14,
        angle: Math.PI,
        vx: 0,
        vy: 0,
        riding: null,
        mode: "call",
        modeFor: 1.1,
        goalX: cradleX - 224,
        goalY: cradleY - 48,
      };
      s.metrics.homeTime = s.time;
      emit(s, "wake", s.child);
    } else if (
      s.phase === "home" &&
      Math.hypot(s.x - startX, s.y - startY) < 135 &&
      dist(s.child, s) < 248
    ) {
      s.phase = "ended";
      s.x = clamp(s.x, 64, length - 64);
      s.vx = 0;
      s.vy = 0;
      s.burst = 0;
      s.feeding = false;
      s.completedAt = s.time;
      s.completion = completionSnapshot(s);
      cancelPending(s);
      emit(s, "finish", s);
    }
  }

  function quantum(s, input, dt) {
    if (s.phase === "ended" && !s.exploring) return;
    s.time += dt;
    s.strokeCooldown = Math.max(0, s.strokeCooldown - dt);
    s.recovery = Math.max(0, s.recovery - dt);
    updateWater(s, dt);
    swim(s, input, dt);
    visitNests(s);
    updateTargets(s);
    feed(s, input.feed, dt);
    childStep(s, dt);
    progress(s);
  }

  function step(s, input, dt) {
    s.events.length = 0;
    if (!Number.isFinite(dt) || dt <= 0) return s;
    const duration = Math.min(dt, 0.12);
    const slices = Math.max(1, Math.ceil(duration * sampleRate - 1e-8));
    const held = Object.assign({}, input, { pulse: false });
    for (let i = 0; i < slices; i++) quantum(s, i === 0 ? input || {} : held, duration / slices);
    return s;
  }

  function save(s) {
    return {
      version: 1,
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
      angle: s.angle,
      time: s.time,
      phase: s.phase,
      headingX: s.headingX,
      headingY: s.headingY,
      targetNest: s.targetNest,
      drawId: s.drawId,
      feedProgress: s.feedProgress,
      cargo: s.cargo.slice(),
      status: s.schools.map((f) => f.status),
      nests: s.nests.map((n) => ({ voice: n.voice, armed: n.armed, lastLaunch: n.lastLaunch, flowX: n.flowX, flowY: n.flowY })),
      burst: s.burst,
      burstKind: s.burstKind,
      burstX: s.burstX,
      burstY: s.burstY,
      burstSpeed: s.burstSpeed,
      strokeCooldown: s.strokeCooldown,
      recovery: s.recovery,
      child: s.child ? Object.assign({}, s.child) : null,
      riding: s.riding ? Object.assign({}, s.riding) : null,
      previousRideNest: s.previousRideNest,
      learnedVoices: s.learnedVoices.slice(),
      replyVoice: s.replyVoice,
      replyUntil: s.replyUntil,
      nextLearnAt: s.nextLearnAt,
      exploring: s.exploring,
      completedAt: s.completedAt,
      completion: s.completion ? JSON.parse(JSON.stringify(s.completion)) : null,
      metrics: Object.assign({}, s.metrics),
      heard: s.heard.slice(),
      inspected: s.inspected.slice(),
      aims: s.hazards.filter((h) => h.kind === "eye").map((h) => [h.aimDX, h.aimDY]),
      cuts: s.hazards.map((h) => h.cutCycle),
    };
  }

  function create(saved) {
    const s = initial();
    let data = saved;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch { data = null; }
    }
    const valid = id => Number.isInteger(id) && id >= 0 && id < schools.length;
    if (data && data.version === 1 && Array.isArray(data.status)) {
      s.x = clamp(number(data.x, startX), 64, length - 64);
      s.y = clamp(number(data.y, startY), minY, maxY);
      s.lastX = s.x; s.lastY = s.y;
      s.time = clamp(number(data.time, 0), 0, 1e9);
      s.vx = clamp(number(data.vx, 0), -1800, 1800);
      s.vy = clamp(number(data.vy, 0), -1800, 1800);
      s.angle = wrap(number(data.angle, 0));
      const heading = unit(data.headingX, data.headingY);
      s.headingX = heading.x; s.headingY = heading.y;
      s.burst = clamp(number(data.burst, 0), 0, 2);
      const burst = unit(data.burstX, data.burstY);
      s.burstX = burst.x; s.burstY = burst.y;
      s.burstSpeed = clamp(number(data.burstSpeed, 0), 0, 1800);
      s.strokeCooldown = clamp(number(data.strokeCooldown, 0), 0, 2);
      s.recovery = clamp(number(data.recovery, 0), 0, 3);
      s.burstKind = ["sling", "burst", "stroke"].includes(data.burstKind) ? data.burstKind : "";
      for (const f of s.schools) if (data.status[f.id] === "spent") f.status = "spent";
      for (const n of s.nests) {
        const rec = data.nests && data.nests[n.id];
        if (!rec || !valid(rec.voice) || s.schools[rec.voice].status !== "wild") continue;
        n.voice = rec.voice;
        n.color = s.schools[rec.voice].color;
        n.armed = Boolean(rec.armed);
        n.lastLaunch = clamp(number(rec.lastLaunch, -30), -30, s.time);
        const direction = unit(rec.flowX, rec.flowY);
        n.flowX = direction.x; n.flowY = direction.y;
        s.schools[n.voice].status = "planted";
      }
      if (Array.isArray(data.cargo)) for (const id of data.cargo)
        if (valid(id) && s.schools[id].status === "wild") {
          s.cargo.push(id); s.schools[id].status = "carried";
        }
      if (valid(data.targetNest)) s.targetNest = data.targetNest;
      if (valid(data.drawId) && s.schools[data.drawId].status === "wild") {
        s.drawId = data.drawId;
        s.feedProgress = clamp(number(data.feedProgress, 0), 0, 1);
      }
      if (data.metrics) for (const key of Object.keys(s.metrics))
        s.metrics[key] = clamp(number(data.metrics[key], 0), 0, 1e12);
      s.metrics.taken = s.schools.filter(f => f.status !== "wild").length;
      s.metrics.planted = s.schools.filter(f => f.status === "planted").length;
      s.metrics.spent = s.schools.filter(f => f.status === "spent").length;
      const eyes = s.hazards.filter(h => h.kind === "eye");
      if (Array.isArray(data.cuts)) for (const h of s.hazards)
        h.cutCycle = clamp(Math.floor(number(data.cuts[h.id], -1)), -1, 1e9);
      eyes.forEach((h, index) => {
        const aim = data.aims && data.aims[index];
        if (!Array.isArray(aim)) return;
        const direction = unit(aim[0], aim[1], -1, 0);
        h.aimDX = direction.x; h.aimDY = direction.y;
      });
      for (const field of ["heard", "inspected", "learnedVoices"])
        if (Array.isArray(data[field])) s[field] = [...new Set(data[field].filter(valid))];
      s.replyVoice = valid(data.replyVoice) && s.learnedVoices.includes(data.replyVoice) ? data.replyVoice : null;
      s.replyUntil = clamp(number(data.replyUntil, 0), 0, s.time + 4);
      s.nextLearnAt = clamp(number(data.nextLearnAt, 0), 0, s.time + 2);
      function restoreRide(ride) {
        if (!ride || !valid(ride.nestId)) return null;
        const n = s.nests[ride.nestId];
        if (n.voice === null || n.voice !== ride.voiceId) return null;
        return { nestId: n.id, voiceId: n.voice, strength: clamp(number(ride.strength, 0), 0, 1), direction: ride.direction < 0 ? -1 : 1 };
      }
      s.riding = restoreRide(data.riding);
      s.previousRideNest = valid(data.previousRideNest) ? data.previousRideNest : -1;
      if (data.child && ["home", "ended"].includes(data.phase)) {
        s.phase = data.phase;
        const c = data.child;
        s.child = {
          x: clamp(number(c.x, s.x), 45, length - 45),
          y: clamp(number(c.y, s.y), minY - 15, maxY + 15),
          vx: clamp(number(c.vx, 0), -2200, 2200),
          vy: clamp(number(c.vy, 0), -2200, 2200),
          angle: wrap(number(c.angle, Math.PI)),
          riding: restoreRide(c.riding),
          mode: ["call", "listen", "guide"].includes(c.mode) ? c.mode : "follow",
          modeFor: clamp(number(c.modeFor, 0), 0, 3),
          goalX: clamp(number(c.goalX, s.x), 45, length - 45),
          goalY: clamp(number(c.goalY, s.y), minY - 15, maxY + 15),
        };
        if (s.phase === "ended") {
          s.completion = completionSnapshot(s, data.completion);
          s.completedAt = s.completion.time;
          s.exploring = data.exploring === true;
        }
      }
    }
    updateWater(s);
    updateTargets(s);
    return s;
  }

  function sample(s) {
    return {
      x: s.x,
      y: s.y,
      vx: s.vx,
      vy: s.vy,
      phase: s.phase,
      time: s.time,
      speed: Math.hypot(s.vx, s.vy),
      cargo: s.cargo.slice(),
      schools: s.schools.map((f) => f.status),
      nests: s.nests.map((n) => n.voice),
      feedTarget: s.feedTarget,
      targetNest: s.targetNest,
      feedProgress: s.feedProgress,
      child: s.child ? { x: s.child.x, y: s.child.y, vx: s.child.vx, vy: s.child.vy, mode: s.child.mode, riding: s.child.riding ? Object.assign({}, s.child.riding) : null } : null,
      intent: intent(s),
      pendingPulse: s.pendingPulse ? { intent: Object.assign({}, s.pendingPulse.intent), expiresAt: s.pendingPulse.expiresAt } : null,
      riding: s.riding ? Object.assign({}, s.riding) : null,
      learnedVoices: s.learnedVoices.slice(),
      replyVoice: s.replyVoice,
      replyUntil: s.replyUntil,
      exploring: s.exploring,
      completedAt: s.completedAt,
      completion: s.completion,
      metrics: Object.assign({}, s.metrics),
    };
  }
  window.TideSim = { create, step, save, sample, intent, flowPoint, flowAt, explore, cancelPending };
})();