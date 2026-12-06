/* Authored encounter data. Gameplay and rendering share every solid footprint. */

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const DIFFICULTIES = freeze({
  assisted: { label: 'Assisted', name: 'Assisted', delayScale: 1.28, damageScale: 0.65, maxHealth: 12 },
  normal: { label: 'Normal', name: 'Normal', delayScale: 1, damageScale: 1, maxHealth: 10 },
  hard: { label: 'Reprise', name: 'Reprise', delayScale: 0.88, damageScale: 1.35, maxHealth: 10 }
});

const follower = (x, z, delayOffset = 0) => ({ type: 'follower', x, z, delayOffset });
const strider = (x, z, delayOffset = 0) => ({ type: 'strider', x, z, delayOffset });
const anchor = (x, z, delayOffset = 0) => ({ type: 'anchor', x, z, delayOffset });
const pillar = (x, z, radius = 1.35, height = 4.8) => ({ x, z, radius, height, kind: 'pillar' });
const plinth = (x, z, radius = 1.65, height = 1.4) => ({ x, z, radius, height, kind: 'plinth' });
const rect = (x, z) => ({ minX: -x, maxX: x, minZ: -z, maxZ: z });

export const LEVELS = freeze([
  {
    id: 0, name: 'The First Answer', subtitle: 'I · A motion becomes a promise',
    objective: 'Let one reply pass through another performer.',
    hint: 'Jab toward both figures. Their marked paths stay fixed. Step aside.',
    shape: 'rect', radius: 15, bounds: rect(13, 12),
    spawn: { x: 0, z: 8 }, exit: { x: 0, z: -10, radius: 2 },
    palette: { stone: '#bb867a', sand: '#e3bda0', sky: '#a6b6bf', accent: '#f7d6a0' },
    environment: 'terrace', obstacles: [], maxListeners: 2, delayScale: 1.38, boss: false,
    waves: [[follower(0, -5, 0), follower(0.35, -0.8, 0.48)]]
  },
  {
    id: 1, name: 'A Place Between', subtitle: 'II · Choose who hears you',
    objective: 'Arrange bodies through the open central lane.',
    hint: 'Your facing selects listeners. Stone blocks a command and its reply.',
    shape: 'rect', radius: 17, bounds: rect(15, 14),
    spawn: { x: 0, z: 10 }, exit: { x: 0, z: -12, radius: 2 },
    palette: { stone: '#ae7e70', sand: '#dcc2a3', sky: '#afbdc2', accent: '#f0bc83' },
    environment: 'pillars', obstacles: [pillar(-4.6, 0, 1.8, 6.4), pillar(4.6, 0, 1.8, 6.4)],
    maxListeners: 2, delayScale: 1.22, boss: false,
    waves: [[follower(0.4, -7, 0), follower(-0.2, -2, 0.4), follower(8.2, -4, 0.16)]]
  },
  {
    id: 2, name: 'The Wide Reply', subtitle: 'III · Make room with your whole body',
    objective: 'Use a sweep to place the next receiver.',
    hint: 'K sweeps around you. A copied sweep threatens the whole marked circle.',
    shape: 'circle', radius: 16.5, bounds: rect(16.5, 16.5),
    spawn: { x: 0, z: 12 }, exit: { x: 0, z: -13.8, radius: 2 },
    palette: { stone: '#ab7569', sand: '#d3a989', sky: '#91a6b2', accent: '#edbc8b' },
    environment: 'rotunda', obstacles: [plinth(-7.8, -0.7, 1.7), plinth(7.8, 0.7, 1.7)],
    maxListeners: 3, delayScale: 1.15, boss: false,
    waves: [
      [follower(-3.2, -5, 0), follower(0, -0.8, 0.3), follower(4, -5.8, 0.16)],
      [follower(-5, -7.2, 0.3), follower(4.8, -7.2, 0), follower(0.3, -2.8, 0.24)]
    ]
  },
  {
    id: 3, name: 'Long Division', subtitle: 'IV · A long stride has a long commitment',
    objective: 'Cross the striders’ lanes, then punish their recovery.',
    hint: 'A close evade through a reply opens a strong counter. Space never commands a reply.',
    shape: 'rect', radius: 21, bounds: rect(11.5, 19),
    spawn: { x: 0, z: 15 }, exit: { x: 0, z: -16.5, radius: 2 },
    palette: { stone: '#9f766c', sand: '#cdb198', sky: '#a5b3b6', accent: '#efc091' },
    environment: 'colonnade', obstacles: [pillar(-7.6, -7, 1.25, 7), pillar(7.6, -7, 1.25, 7), pillar(-7.6, 7, 1.25, 7), pillar(7.6, 7, 1.25, 7)],
    maxListeners: 3, delayScale: 1.05, boss: false,
    waves: [
      [strider(-3.4, -9, 0), follower(0.3, -3, 0.33), strider(3.7, -8, 0.24)],
      [strider(-3, -11, 0), strider(3.2, -9, 0.29), follower(0, -3.2, 0.13), follower(5, 4, 0.42)]
    ]
  },
  {
    id: 4, name: 'Weight of an Answer', subtitle: 'V · Heavy feet; generous openings',
    objective: 'Make the anchors’ occupied ground work for you.',
    hint: 'Anchors turn slowly and recover slowly. Their hatched circles are solid warnings.',
    shape: 'circle', radius: 17.5, bounds: rect(17.5, 17.5),
    spawn: { x: 0, z: 13 }, exit: { x: 0, z: -15, radius: 2 },
    palette: { stone: '#ad6d5a', sand: '#d5a780', sky: '#b49c99', accent: '#e9b683' },
    environment: 'octagon', obstacles: [plinth(0, -1.5, 2.05, 1.7)],
    maxListeners: 3, delayScale: 1.04, boss: false,
    waves: [
      [anchor(-5.8, -3.8, 0.14), follower(-2.7, 3, 0), follower(5, -5, 0.25)],
      [anchor(-7, -6, 0), anchor(6.8, -4, 0.26), follower(-2.4, 4, 0.34), follower(3, 3, 0.1)]
    ]
  },
  {
    id: 5, name: 'Off the Beat', subtitle: 'VI · Different bodies keep different time',
    objective: 'Sequence long, short and heavy replies through the offsets.',
    hint: 'You can command a second body while the first is already committed.',
    shape: 'rect', radius: 21, bounds: rect(18, 15),
    spawn: { x: -11.5, z: 10 }, exit: { x: 12, z: -12.4, radius: 2 },
    palette: { stone: '#9e665b', sand: '#c99376', sky: '#b18f8a', accent: '#f3bb80' },
    environment: 'offset', obstacles: [pillar(-5, 1.2, 1.85, 5), plinth(5.2, -5.2, 2.1, 1.7), pillar(9.5, 6.2, 1.3, 4.9)],
    maxListeners: 3, delayScale: 1, boss: false,
    waves: [
      [follower(-10, -4, 0.2), strider(0, -9, 0), anchor(8.5, -1.5, 0.12), follower(-1, 7, 0.4)],
      [strider(-11, -7, 0), anchor(-0.8, -6.5, 0.22), follower(8, -9, 0.11), strider(13, 1, 0.37), follower(2, 6.5, 0.3)]
    ]
  },
  {
    id: 6, name: 'The Unwritten Part', subtitle: 'VII · They can answer for themselves now',
    objective: 'Use the protection your released company offers.',
    hint: 'Allies protect your next crossing. They never change a committed enemy path.',
    shape: 'circle', radius: 18.5, bounds: rect(18.5, 18.5),
    spawn: { x: 0, z: 14 }, exit: { x: 0, z: -16, radius: 2 },
    palette: { stone: '#9e7269', sand: '#d7b79b', sky: '#969fab', accent: '#f4d1a2' },
    environment: 'support', obstacles: [plinth(-7, -1, 1.6), plinth(7, -1, 1.6)],
    maxListeners: 3, delayScale: 0.99, boss: false,
    waves: [
      [strider(-7, -9, 0), follower(-3.2, -3.2, 0.31), anchor(4.5, -5.5, 0.19), follower(7, 6, 0.4)],
      [anchor(-8, -6, 0.1), strider(0, -11, 0), follower(-2, -4, 0.33), strider(9, -7, 0.24), follower(5.3, 5, 0.37)]
    ]
  },
  {
    id: 7, name: 'Two Ways Through', subtitle: 'VIII · Your route is part of the answer',
    objective: 'Trade the open crossing for the protection of the partition.',
    hint: 'The center opening joins both lanes. A pillar blocks listening as well as impact.',
    shape: 'rect', radius: 23, bounds: rect(19, 15),
    spawn: { x: -11, z: 11.5 }, exit: { x: 11, z: -12.3, radius: 2 },
    palette: { stone: '#8e6d69', sand: '#c29c85', sky: '#9ca3b5', accent: '#e5b48b' },
    environment: 'split', obstacles: [pillar(0, -9, 2.05, 5.7), pillar(0, -4.6, 2.05, 5.7), pillar(0, 6.7, 2.1, 5.7), pillar(0, 11.1, 2.1, 5.7)],
    maxListeners: 3, delayScale: 0.97, boss: false,
    waves: [
      [strider(-11, -9, 0), follower(-8, -3, 0.29), anchor(10, -4, 0.12), follower(6, 3, 0.37)],
      [anchor(-11, -7, 0.17), strider(-5.8, 3.5, 0), follower(-12, 5.8, 0.33), strider(10, -9, 0.26), follower(8, -2, 0.39)]
    ]
  },
  {
    id: 8, name: 'Counterpoint', subtitle: 'IX · Nothing here is unfamiliar',
    objective: 'Compose three complete exchanges with the whole company.',
    hint: 'Preserve your space. A clean arrangement matters more than extra attacks.',
    shape: 'rect', radius: 24, bounds: rect(19, 17.5),
    spawn: { x: 0, z: 14 }, exit: { x: 0, z: -15, radius: 2 },
    palette: { stone: '#9d756e', sand: '#d1ad90', sky: '#7e91a9', accent: '#f6c893' },
    environment: 'theatre', obstacles: [pillar(-12, 3, 1.9, 7), pillar(12, 3, 1.9, 7), plinth(-5.5, -6.3, 1.4), plinth(5.5, -6.3, 1.4)],
    maxListeners: 3, delayScale: 0.95, boss: false,
    waves: [
      [strider(-5, -11, 0), follower(0, -4, 0.32), anchor(8, -5, 0.17), follower(-8, 1, 0.4)],
      [anchor(-9, -7, 0.13), strider(0, -12, 0), strider(9, -8, 0.29), follower(3, -3, 0.38), follower(-4, 3, 0.24)],
      [strider(-12, -9, 0), anchor(-4, -2, 0.19), follower(0, -9, 0.33), anchor(8, -3, 0.28), follower(-6, 7, 0.43), strider(11, 7, 0.34)]
    ]
  },
  {
    id: 9, name: 'Your Own Step', subtitle: 'X · Let the final answer be yours',
    objective: 'Break the leader’s three phrases, then take your own step.',
    hint: 'The leader repeats the last four moves you taught it. The displayed phrase stays fixed for each phase.',
    shape: 'circle', radius: 20, bounds: rect(20, 20),
    spawn: { x: 0, z: 15 }, exit: { x: 0, z: -17.3, radius: 2 },
    palette: { stone: '#b18175', sand: '#e2bea0', sky: '#9fb0bd', accent: '#ffdeb0' },
    environment: 'finale', obstacles: [plinth(-11.6, -2, 1.65), plinth(11.6, -2, 1.65)],
    maxListeners: 3, delayScale: 1, boss: true,
    waves: [[{ type: 'leader', x: 0, z: -6 }, follower(-6, -1.7, 0.34), follower(6, -1.7, 0.46)]]
  }
]);
