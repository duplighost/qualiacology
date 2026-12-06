function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function computeTouchLayout(width, height, safeInsets = {}) {
  const w = Math.max(240, finite(width, 390));
  const h = Math.max(240, finite(height, 844));
  const insets = {
    top: Math.max(0, finite(safeInsets.top)),
    right: Math.max(0, finite(safeInsets.right)),
    bottom: Math.max(0, finite(safeInsets.bottom)),
    left: Math.max(0, finite(safeInsets.left)),
  };
  const orientation = w >= h ? 'landscape' : 'portrait';
  const usableWidth = Math.max(1, w - insets.left - insets.right);
  const usableHeight = Math.max(1, h - insets.top - insets.bottom);
  const topControl = Math.max(48, Math.min(58, usableWidth * 0.1));
  const pauseSize = Math.max(48, Math.min(56, usableWidth * 0.12));
  const split = insets.left + usableWidth * (orientation === 'landscape' ? 0.46 : 0.45);
  const echoRadius = clamp(Math.min(usableWidth, usableHeight) * 0.105, 32, 46);
  const margin = orientation === 'landscape' ? 18 : 16;

  return {
    width: w,
    height: h,
    orientation,
    safeInsets: insets,
    joystickRadius: clamp(Math.min(w, h) * 0.17, 58, 88),
    moveRegion: {
      x0: insets.left,
      y0: insets.top + topControl,
      x1: split,
      y1: h - insets.bottom,
    },
    aimRegion: {
      x0: split,
      y0: insets.top + topControl,
      x1: w - insets.right,
      y1: h - insets.bottom,
    },
    echoButton: {
      x: w - insets.right - echoRadius - margin,
      y: h - insets.bottom - echoRadius - margin,
      radius: echoRadius,
    },
    pauseButton: {
      x: w - insets.right - pauseSize,
      y: insets.top,
      width: pauseSize,
      height: pauseSize,
    },
  };
}

export function pointInRect(x, y, rect) {
  return x >= rect.x0 && x <= rect.x1 && y >= rect.y0 && y <= rect.y1;
}

export function pointInCircle(x, y, circle) {
  const dx = x - circle.x;
  const dy = y - circle.y;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}
