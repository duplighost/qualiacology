/** BOUNDARY DISPUTE — authored circuit, interface language and tuning profiles.
 * winLine is the rival's acknowledgement when the human player wins.
 * lossLine is the rival's acknowledgement when the human player loses.
 * AI fields describe intent; simulation.js owns all actual rule enforcement.
 */
export const CIRCUIT_TITLE = 'The Open Line Circuit';

export const OPPONENTS = [
  {
    id: 'nell', name: 'Nell Mercer', title: 'The regular',
    tagline: 'First return is yours. What you do with it is your problem.',
    winLine: 'All right. You can keep that corner.',
    lossLine: 'You found the ball. Now find somewhere to send it.',
    points: 3,
    palette: { floorA: '#174e62', floorB: '#a34b3e', ink: '#101b29', accent: '#f3bd63', background: '#0b1420', light: '#f4eee0' },
    ai: { speed: 7.1, reaction: 0.30, error: 0.72, cutRate: 0.22, aggression: 0.18, angle: 0.26, adapt: 0 },
  },
  {
    id: 'sasha', name: 'Sasha Morel', title: 'The angle',
    tagline: 'The side rail is playing too.',
    winLine: 'That angle was rude. I respect it.',
    lossLine: 'Look where it goes after the wall.',
    points: 4,
    palette: { floorA: '#204c7c', floorB: '#9b3f43', ink: '#111d2d', accent: '#d4db87', background: '#0a1421', light: '#f4eee0' },
    ai: { speed: 8.0, reaction: 0.24, error: 0.52, cutRate: 0.30, aggression: 0.34, angle: 0.88, adapt: 0 },
  },
  {
    id: 'anton', name: 'Anton Solis', title: 'The claimant',
    tagline: 'You weren’t using all that floor, were you?',
    winLine: 'Fine. I may have asked for too much.',
    lossLine: 'A little more room. That was all I wanted.',
    points: 4,
    palette: { floorA: '#145b60', floorB: '#973a34', ink: '#101b27', accent: '#ef9866', background: '#0b1420', light: '#f6ecd9' },
    ai: { speed: 8.2, reaction: 0.23, error: 0.47, cutRate: 0.78, aggression: 0.86, angle: 0.48, adapt: 0.08 },
  },
  {
    id: 'cleo', name: 'Cleo Park', title: 'The counter',
    tagline: 'Lovely new territory. Who’s covering the back?',
    winLine: 'You left me less than I thought.',
    lossLine: 'You moved the line. I moved the ball.',
    points: 4,
    palette: { floorA: '#284f78', floorB: '#783b43', ink: '#101926', accent: '#dfbd65', background: '#09121d', light: '#f4eee0' },
    ai: { speed: 8.8, reaction: 0.18, error: 0.38, cutRate: 0.12, aggression: 0.52, angle: 0.80, adapt: 0.16 },
  },
  {
    id: 'rafi', name: 'Rafi Calder', title: 'The defender',
    tagline: 'We can keep doing this. Can you?',
    winLine: 'There it is. You made a way through.',
    lossLine: 'One more exchange would have been interesting.',
    points: 4,
    palette: { floorA: '#20575d', floorB: '#854239', ink: '#101d27', accent: '#cbd29a', background: '#0b151f', light: '#f3eddf' },
    ai: { speed: 8.4, reaction: 0.22, error: 0.31, cutRate: 0.42, aggression: 0.10, angle: 0.72, adapt: 0.22 },
  },
  {
    id: 'ines', name: 'Ines Vale', title: 'The champion',
    tagline: 'You’ve had five courts to make your argument.',
    winLine: 'Your court. For now.',
    lossLine: 'You showed me that shot already.',
    points: 5,
    palette: { floorA: '#1d4874', floorB: '#843a40', ink: '#0b1422', accent: '#f0c475', background: '#070e19', light: '#fff1d7' },
    ai: { speed: 9.0, reaction: 0.17, error: 0.30, cutRate: 0.46, aggression: 0.48, angle: 0.80, adapt: 0.78 },
  },
];

/** All numeric difficulty fields are multipliers of simulation base values.
 * In contrast, opponent ai.speed is world units/s and ai.reaction is seconds.
 * Difficulties preserve scoring and boundary rules. Expert is optional.
 */
export const DIFFICULTIES = {
  relaxed: {
    label: 'Relaxed', description: 'More reach and more time to read the next shot.',
    playerSpeed: 1, reach: 1.2, aiSpeed: 0.86,
    reactionMultiplier: 1.28, errorMultiplier: 1.24, ballSpeed: 0.86,
  },
  standard: {
    label: 'Standard', description: 'A quick, fair match. Every corner counts.',
    playerSpeed: 1, reach: 1, aiSpeed: 1,
    reactionMultiplier: 1, errorMultiplier: 1, ballSpeed: 1,
  },
  expert: {
    label: 'Expert', description: 'Quicker exchanges and less forgiving rivals.',
    playerSpeed: 1, reach: 0.95, aiSpeed: 1.09,
    reactionMultiplier: 0.86, errorMultiplier: 0.82, ballSpeed: 1.10,
  },
};

export const HELP = {
  objective: 'Meet the ball. Choose your return. Make room to win.',
  firstReturn: 'Meet the ball. Returns are automatic.',
  firstCut: 'Hold CUT at contact to claim more court.',
  firstDrive: 'Release CUT for speed. Punish an open angle.',
  boundaryGrace: 'Move back into your half to claim again.',
  rules: [
    'Only a ball passing an end line scores. Side rails bounce it back.',
    'A cut changes the dividing line. The dashed line shows where it is going.',
    'Meet the ball off-center or move sideways to angle your return.',
    'More court gives you room to attack. A slower cut gives your rival time.',
    'A moving line never scores against you. Keep moving toward your own side.',
  ],
  controls: {
    keyboard: [
      { key: 'WASD / arrows', action: 'Move' },
      { key: 'Space', action: 'Hold for CUT' },
      { key: 'Shift', action: 'Dash' },
      { key: 'Enter', action: 'Serve / continue' },
      { key: 'Escape', action: 'Pause' },
    ],
    touch: [
      { key: 'Left thumb', action: 'Move from wherever you touch' },
      { key: 'CUT', action: 'Hold through contact' },
      { key: 'DASH', action: 'Tap to burst in your movement direction' },
    ],
    mouse: [
      { key: 'Hold / drag on court', action: 'Move toward the pointer' },
      { key: 'Right button', action: 'Hold for CUT' },
    ],
    gamepad: [
      { key: 'Left stick', action: 'Move' },
      { key: 'South button', action: 'Hold for CUT' },
      { key: 'East button', action: 'Dash' },
      { key: 'Start', action: 'Pause' },
    ],
  },
  practice: 'Free Court · no score, no progression.',
  ending: 'Six courts. Every point played. The next dispute is yours.',
};
