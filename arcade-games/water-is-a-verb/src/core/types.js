(function attachTypes(root) {
  const WIAV = root.WIAV ||= {};
  WIAV.ACTIONS = Object.freeze({
    MOVE_X: 'moveX', MOVE_Y: 'moveY', JUMP: 'jump', SURGE: 'surge',
    CAMERA_X: 'cameraX', CAMERA_Y: 'cameraY', PAUSE: 'pause',
  });
  WIAV.GAME_VERSION = 1;
})(globalThis);
