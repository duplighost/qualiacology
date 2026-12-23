// "Pop! Goes the Weasel", as pinned on the drum. Time in eighth notes, pitch in MIDI, F major.
export const TUNE_LEN = 48, POP_AT = 36;
const F = 65; // F4
const mel = [ // [eighth, semitones from F5, length]
  [0, 0, 2], [2, 0, 1], [3, 2, 2], [5, 2, 1], [6, 4, 1], [7, 7, 1], [8, 4, 1], [9, 0, 2], [11, -5, 1],
  [12, 0, 2], [14, 0, 1], [15, 2, 2], [17, 2, 1], [18, 4, 3], [21, 0, 2], [23, -5, 1],
  [24, 0, 2], [26, 0, 1], [27, 2, 2], [29, 2, 1], [30, 4, 1], [31, 7, 1], [32, 4, 1], [33, 0, 3],
  [36, 9, 3], [39, 2, 2], [41, 5, 1], [42, 4, 3], [45, 0, 3],
];
// a little left hand, voiced so the bass walks: F E F, then D C F under the pop
const F_ = [65, 69, 72], C7 = [64, 70, 72], Bb = [62, 70, 77], C7r = [60, 70, 76];
const bars = [[F_, C7], [F_, F_], [F_, C7], [F_, F_], [F_, C7], [F_, F_], [Bb, C7r], [F_, F_]];
const acc = [];
bars.forEach((b, i) => b.forEach((c, j) => { const t = i * 6 + j * 3; acc.push([t, c[0], 0.5]); if (t === 36) acc.push([t, c[1], 0.4], [t, c[2], 0.4]); else acc.push([t + 1, c[1], 0.27], [t + 2, c[2], 0.27]); }));
export const MELODY = mel.map(([t, s, l]) => [t, F + 12 + s, l]);
// everything on the drum: [eighth, midi, loudness]
export const TUNE = [...mel.map(([t, s]) => [t, F + 12 + s, 1]), ...acc].sort((a, b) => a[0] - b[0]).filter((n, i, A) => !A.slice(0, i).some((m) => m[0] === n[0] && m[1] === n[1]));
