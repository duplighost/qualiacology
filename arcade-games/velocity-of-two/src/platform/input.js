import { pointInCircle, pointInRect } from './layout.js';

const KEY_GROUPS = Object.freeze({
  left: new Set(['KeyA', 'ArrowLeft']),
  right: new Set(['KeyD', 'ArrowRight']),
  up: new Set(['KeyW', 'ArrowUp']),
  down: new Set(['KeyS', 'ArrowDown']),
  fire: new Set(['KeyJ', 'KeyZ', 'Enter']),
  echo: new Set(['Space', 'KeyK', 'KeyX']),
  pause: new Set(['Escape', 'KeyP']),
});

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function normalizeStick(dx, dy, radius) {
  const safeRadius = Math.max(1, radius || 72);
  let x = dx / safeRadius;
  let y = dy / safeRadius;
  const magnitude = Math.hypot(x, y);
  if (magnitude > 1) {
    x /= magnitude;
    y /= magnitude;
  }
  if (Math.abs(x) < 0.035) x = 0;
  if (Math.abs(y) < 0.035) y = 0;
  return { x, y };
}

function localPoint(event, rect) {
  return {
    x: clamp(Number(event.clientX) - Number(rect.left || 0), 0, Number(rect.width) || 1),
    y: clamp(Number(event.clientY) - Number(rect.top || 0), 0, Number(rect.height) || 1),
  };
}

export function screenToAim(clientX, clientY, rect, backingWidth = rect.width, backingHeight = rect.height) {
  void backingWidth;
  void backingHeight;
  const width = Math.max(1, Number(rect.width) || 1);
  const height = Math.max(1, Number(rect.height) || 1);
  const normalizedX = ((Number(clientX) - Number(rect.left || 0)) / width) * 2 - 1;
  const normalizedY = 1 - ((Number(clientY) - Number(rect.top || 0)) / height) * 2;
  return {
    x: clamp(normalizedX, -1, 1),
    y: clamp(normalizedY, -1, 1),
  };
}

function keyMatches(code, group) {
  return KEY_GROUPS[group].has(code);
}

export class InputController {
  constructor() {
    this.keys = new Set();
    this.pointers = new Map();
    this.touchMove = { x: 0, y: 0 };
    this.touchAim = { x: 0, y: 0 };
    this.mouseAim = { x: 0, y: 0 };
    this.mouseFire = false;
    this.pendingEcho = false;
    this.pendingPause = false;
    this.detach = null;
  }

  handleKeyDown(event) {
    const code = event?.code;
    if (!code) return;
    if (Object.values(KEY_GROUPS).some((group) => group.has(code))) event.preventDefault?.();
    this.keys.add(code);
    if (!event.repeat && keyMatches(code, 'echo')) this.pendingEcho = true;
    if (!event.repeat && keyMatches(code, 'pause')) this.pendingPause = true;
  }

  handleKeyUp(event) {
    const code = event?.code;
    if (!code) return;
    if (Object.values(KEY_GROUPS).some((group) => group.has(code))) event.preventDefault?.();
    this.keys.delete(code);
  }

  handlePointerDown(event, rect, layout) {
    event.preventDefault?.();
    const point = localPoint(event, rect);
    const pointerType = event.pointerType || 'mouse';

    if (pointerType === 'mouse') {
      const aim = screenToAim(event.clientX, event.clientY, rect);
      this.mouseAim = aim;
      if (event.button === 2) this.pendingEcho = true;
      else if (event.button === 0) this.mouseFire = true;
      this.pointers.set(event.pointerId ?? -1, { role: 'mouse', ...point, button: event.button });
      return;
    }

    if (layout && pointInCircle(point.x, point.y, layout.echoButton)) {
      this.pendingEcho = true;
      this.pointers.set(event.pointerId, { role: 'echo', startX: point.x, startY: point.y, x: point.x, y: point.y });
      return;
    }
    if (layout && point.x >= layout.pauseButton.x && point.x <= layout.pauseButton.x + layout.pauseButton.width
      && point.y >= layout.pauseButton.y && point.y <= layout.pauseButton.y + layout.pauseButton.height) {
      this.pendingPause = true;
      this.pointers.set(event.pointerId, { role: 'pause', startX: point.x, startY: point.y, x: point.x, y: point.y });
      return;
    }

    const hasMove = [...this.pointers.values()].some((value) => value.role === 'move');
    const hasAim = [...this.pointers.values()].some((value) => value.role === 'aim');
    let role = 'ignored';
    if (!hasMove && (!layout || pointInRect(point.x, point.y, layout.moveRegion))) role = 'move';
    else if (!hasAim && (!layout || pointInRect(point.x, point.y, layout.aimRegion))) role = 'aim';
    else if (!hasAim && point.x >= (layout?.moveRegion?.x1 ?? rect.width * 0.5)) role = 'aim';
    else if (!hasMove) role = 'move';

    this.pointers.set(event.pointerId, {
      role,
      startX: point.x,
      startY: point.y,
      x: point.x,
      y: point.y,
      radius: layout?.joystickRadius ?? 72,
    });
    this.recomputeTouches();
  }

  handlePointerMove(event, rect, layout) {
    event.preventDefault?.();
    const point = localPoint(event, rect);
    const record = this.pointers.get(event.pointerId);
    if ((event.pointerType || 'mouse') === 'mouse') {
      this.mouseAim = screenToAim(event.clientX, event.clientY, rect);
      if (record) {
        record.x = point.x;
        record.y = point.y;
      }
      return;
    }
    if (!record) return;
    record.x = point.x;
    record.y = point.y;
    record.radius = layout?.joystickRadius ?? record.radius ?? 72;
    this.recomputeTouches();
  }

  handlePointerUp(event, rect, layout) {
    void rect;
    void layout;
    event.preventDefault?.();
    const record = this.pointers.get(event.pointerId);
    if ((event.pointerType || 'mouse') === 'mouse') {
      if (event.button === 0 || record?.button === 0) this.mouseFire = false;
    }
    this.pointers.delete(event.pointerId);
    this.recomputeTouches();
  }

  handlePointerCancel(event, rect, layout) {
    this.handlePointerUp(event, rect, layout);
  }

  recomputeTouches() {
    this.touchMove = { x: 0, y: 0 };
    this.touchAim = { x: 0, y: 0 };
    for (const pointer of this.pointers.values()) {
      if (pointer.role === 'move') {
        this.touchMove = normalizeStick(pointer.x - pointer.startX, pointer.startY - pointer.y, pointer.radius);
      } else if (pointer.role === 'aim') {
        this.touchAim = normalizeStick(pointer.x - pointer.startX, pointer.startY - pointer.y, pointer.radius);
      }
    }
  }

  clear() {
    this.keys.clear();
    this.pointers.clear();
    this.touchMove = { x: 0, y: 0 };
    this.touchAim = { x: 0, y: 0 };
    this.mouseFire = false;
    this.pendingEcho = false;
    this.pendingPause = false;
  }

  readState(consumeEdges = false) {
    const keyboardX = (this.isHeld('right') ? 1 : 0) - (this.isHeld('left') ? 1 : 0);
    const keyboardY = (this.isHeld('up') ? 1 : 0) - (this.isHeld('down') ? 1 : 0);
    const hasTouchAim = [...this.pointers.values()].some((value) => value.role === 'aim');
    const state = {
      moveX: clamp(keyboardX + this.touchMove.x, -1, 1),
      moveY: clamp(keyboardY + this.touchMove.y, -1, 1),
      aimX: hasTouchAim ? this.touchAim.x : this.mouseAim.x,
      aimY: hasTouchAim ? this.touchAim.y : this.mouseAim.y,
      fire: this.mouseFire || this.isHeld('fire') || hasTouchAim,
      echoPressed: this.pendingEcho,
      pausePressed: this.pendingPause,
    };
    if (consumeEdges) {
      this.pendingEcho = false;
      this.pendingPause = false;
    }
    return state;
  }

  peek() {
    return this.readState(false);
  }

  sample() {
    return this.readState(true);
  }

  isHeld(group) {
    for (const code of KEY_GROUPS[group]) {
      if (this.keys.has(code)) return true;
    }
    return false;
  }

  attach(canvas, { getLayout = () => null, onFocusLost = null } = {}) {
    this.detach?.();
    const win = canvas.ownerDocument?.defaultView ?? globalThis.window;
    const getRect = () => canvas.getBoundingClientRect();
    const down = (event) => {
      try { canvas.setPointerCapture?.(event.pointerId); } catch {}
      this.handlePointerDown(event, getRect(), getLayout());
    };
    const move = (event) => this.handlePointerMove(event, getRect(), getLayout());
    const up = (event) => {
      try { canvas.releasePointerCapture?.(event.pointerId); } catch {}
      this.handlePointerUp(event, getRect(), getLayout());
    };
    const cancel = (event) => this.handlePointerCancel(event, getRect(), getLayout());
    const keyDown = (event) => this.handleKeyDown(event);
    const keyUp = (event) => this.handleKeyUp(event);
    const blur = () => {
      this.clear();
      onFocusLost?.();
    };
    const visibility = () => {
      if (canvas.ownerDocument?.hidden) blur();
    };
    const context = (event) => event.preventDefault();

    canvas.addEventListener('pointerdown', down, { passive: false });
    canvas.addEventListener('pointermove', move, { passive: false });
    canvas.addEventListener('pointerup', up, { passive: false });
    canvas.addEventListener('pointercancel', cancel, { passive: false });
    canvas.addEventListener('contextmenu', context);
    win?.addEventListener('keydown', keyDown, { passive: false });
    win?.addEventListener('keyup', keyUp, { passive: false });
    win?.addEventListener('blur', blur);
    canvas.ownerDocument?.addEventListener('visibilitychange', visibility);

    this.detach = () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('contextmenu', context);
      win?.removeEventListener('keydown', keyDown);
      win?.removeEventListener('keyup', keyUp);
      win?.removeEventListener('blur', blur);
      canvas.ownerDocument?.removeEventListener('visibilitychange', visibility);
      this.detach = null;
    };
    return this.detach;
  }
}
