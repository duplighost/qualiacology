(function attachScore(root) {
  const WIAV = root.WIAV ||= {};
  function gradeForScore(value) {
    if (value >= 90000) return 'S';
    if (value >= 50000) return 'A';
    if (value >= 25000) return 'B';
    return 'C';
  }
  function createScoreState() {
    return { total:0,combo:1,comboTimer:0,continuity:1,grace:1,velocity:0,flourish:0,grade:'C',events:[],nearHazardActive:false,landingActive:false };
  }
  function updateScore(score, frame) {
    const dt = frame.dt ?? 0;
    const speedRatio = Math.max(0, Math.min(1.5, (frame.speed || 0) / Math.max(1, frame.maxSpeed || 1)));
    const grace = Math.max(0, 1 - Math.min(1, frame.steeringJerk || 0));
    score.velocity = score.velocity * 0.94 + speedRatio * 0.06;
    score.grace = score.grace * 0.95 + grace * 0.05;
    score.continuity = frame.continuous === false ? Math.max(0, score.continuity - dt * 0.7) : Math.min(1, score.continuity + dt * 0.08);
    if (frame.continuous === false) score.combo = 1;
    score.total += dt * (520 + 780 * speedRatio) * score.combo * (0.6 + score.grace * 0.4);
    if (frame.wakeCross) { score.total += 850 * score.combo; score.combo = Math.min(8, score.combo + 0.65); score.comboTimer = 4; score.flourish += 1; score.events.push('wake-cross'); }
    if (frame.nearHazard && !score.nearHazardActive) { score.total += 420 * score.combo; score.combo = Math.min(8, score.combo + 0.25); score.comboTimer = 3; score.flourish += 0.4; score.events.push('near-hazard'); }
    if (frame.cleanLanding && !score.landingActive) { score.total += 260 * score.combo; score.combo = Math.min(8, score.combo + 0.15); score.comboTimer = 2.5; score.events.push('clean-landing'); }
    score.nearHazardActive=Boolean(frame.nearHazard);score.landingActive=Boolean(frame.cleanLanding);
    score.comboTimer = Math.max(0, score.comboTimer - dt);
    if (score.comboTimer === 0) score.combo = Math.max(1, score.combo - dt * 0.45);
    score.grade = gradeForScore(score.total);
    if (score.events.length > 16) score.events.splice(0, score.events.length - 16);
    return score;
  }
  WIAV.gradeForScore = gradeForScore;
  WIAV.createScoreState = createScoreState;
  WIAV.updateScore = updateScore;
})(globalThis);
