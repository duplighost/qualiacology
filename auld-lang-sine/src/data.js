// Auld Lang Sine — data: the town's wishes, the constellations they become, the score, and tuning.
// Everything a designer would want to change lives in this file.
(function () {
  'use strict';
  const A = (window.ALS = window.ALS || {});

  // The whole game is drawn in a fixed 1920x1080 space and scaled to the window.
  A.W = 1920;
  A.H = 1080;
  A.HOR = 790; // waterline

  // ------------------------------------------------------------------ tuning
  A.T = {
    SHOW: 180, // the show is the last three minutes of the year
    SKY_TOP: 70, // highest a shell can burst
    FIRE_Y: 610, // lowest a shell can burst: nothing goes off over the rooftops
    R_LOW: 42, // burst radius at the fire line...
    R_HIGH: 115, // ...and at the top of the sky. Higher is bigger, so waiting pays.
    ONBEAT: 0.085, // seconds either side of a beat that count as "in the pocket"
    ONBEAT_R: 1.3, // radius bonus for an in-the-pocket shell
    RACK: 5, // shells ready at once
    RELOAD: 3, // seconds to reload one shell in acts three and four (a shell that lands in the pocket reloads itself)
    RELOAD_EARLY: [0.4, 1.2, 2.2], // ...and while waiting, in act one and in act two: room to play before shells get scarce
    GRAND_R: 275, // radius of the grand willow
    GRAND_COST: 16, // applause needed to earn one
    GRAND_MAX: 2,
    FREE_FROM: -10, // from the countdown on, shells are free
    LANTERN_RISE: [36, 50], // px per second
    LANTERN_LIFE: [14, 18], // seconds before it starts to sink
    LANTERN_LIFE_LATE: [10.5, 12.5], // the last act burns faster
  };

  // ------------------------------------------------------------------ wishes
  // Twelve threads of six wishes. Each thread is one constellation: wish k becomes star k of its shape.
  // `shape.pts` are in a unit box (y down); `shape.lines` join star indices; `at` is the box's
  // top-left corner in the sky and `size` its width and height. `town` is what the player is told
  // when the constellation is whole; scene.js makes it visibly true.
  const THREADS = [
    {
      id: 'ferry', town: 'The ferry is running.', name: 'The Ferry', hue: 200, at: [74, 52], size: [176, 138],
      shape: { pts: [[0, 0.62], [0.22, 0.98], [0.78, 0.98], [1, 0.62], [0.5, 0.62], [0.5, 0.02]], lines: [[0, 1], [1, 2], [2, 3], [0, 4], [4, 3], [4, 5], [5, 3]] },
      wishes: [
        ['That Ines says yes to the ferry.', 'Tomas'],
        ['That Dad finally lets me steer.', 'Ines'],
        ['One more summer on the water.', 'Tomas'],
        ['A new bell for the old ferry.', 'Ines'],
        ['That the ferry never gets a bridge.', 'the regulars'],
        ['Calm water for whoever’s still out.', 'the harbormaster'],
      ],
    },
    {
      id: 'oven', town: 'The bakery is open.', name: 'The Oven', hue: 24, at: [372, 52], size: [176, 138],
      shape: { pts: [[0.08, 1], [0.08, 0.42], [0.5, 0.04], [0.92, 0.42], [0.92, 1], [0.5, 0.68]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 5], [5, 4]] },
      wishes: [
        ['An oven that doesn’t quit in March.', 'Odile'],
        ['Odile’s cardamom buns. Forever.', 'half the town'],
        ['That someone takes in the dog who sleeps by my oven.', 'Odile'],
        ['Less rain on market days.', 'the cheese stall'],
        ['A shop of my own, with a blue door.', 'Lise'],
        ['No more fish pie. Please.', 'Class 3, unanimous'],
      ],
    },
    {
      id: 'dog', town: 'Pip has a dog.', name: 'The Dog', hue: 44, at: [676, 52], size: [176, 138],
      shape: { pts: [[0, 0.22], [0.3, 0.45], [0.8, 0.45], [1, 0.06], [0.3, 1], [0.8, 1]], lines: [[0, 1], [1, 2], [2, 3], [1, 4], [2, 5]] },
      wishes: [
        ['A dog. Any dog. I WILL walk it.', 'Pip, age 7'],
        ['That Pip forgets about the dog.', 'Pip’s mum'],
        ['…or that we just get the dog.', 'Pip’s mum, again'],
        ['A door that opens.', 'a dog, probably'],
        ['That the cat comes back.', 'Wren'],
        ['That the cat stays gone.', 'the fishmonger'],
      ],
    },
    {
      id: 'light', town: 'The lighthouse is lit.', name: 'The Light', hue: 52, at: [972, 52], size: [176, 138],
      shape: { pts: [[0.32, 1], [0.68, 1], [0.5, 0.3], [0, 0.12], [1, 0.12], [0.5, 0]], lines: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [2, 5]] },
      wishes: [
        ['A letter. Even a short one.', 'Maren, at the light'],
        ['To climb the lighthouse to the very top.', 'Sol, age 9'],
        ['That the lamp never goes dark on my watch.', 'Maren'],
        ['Someone to share the stairs with.', 'Maren'],
        ['To see one whale. One.', 'Mirek'],
        ['A window that faces the sea.', 'Lise’s mother'],
      ],
    },
    {
      id: 'dance', town: 'He asked.', name: 'The Dance', hue: 338, at: [1282, 52], size: [176, 138],
      shape: { pts: [[0.5, 1], [0.04, 0.4], [0.27, 0.04], [0.5, 0.3], [0.73, 0.04], [0.96, 0.4]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
      wishes: [
        ['The nerve to ask her.', 'Jun'],
        ['That he’d just ask already.', 'Marguerite'],
        ['A table for two that isn’t taken.', 'Jun'],
        ['To dance once without counting.', 'Marguerite'],
        ['To say sorry first.', 'unsigned'],
        ['To be braver than last year.', 'unsigned'],
      ],
    },
    {
      id: 'band', town: 'The band plays on.', name: 'The Band', hue: 286, at: [1700, 52], size: [176, 138],
      shape: { pts: [[0.06, 0.9], [0.28, 0.8], [0.28, 0.16], [0.94, 0.02], [0.94, 0.66], [0.72, 0.76]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
      wishes: [
        ['That the band stays together.', 'Fitz, fiddle'],
        ['A piano that holds its tune through winter.', 'Mrs. Abara'],
        ['That my brother’s trumpet breaks. Gently.', 'Nell'],
        ['To play one song all the way through.', 'Nell’s brother'],
        ['One more verse.', 'the whole back row'],
        ['To learn the words this time.', 'the back row'],
      ],
    },
    {
      id: 'gull', town: 'The Gull is home.', name: 'The Gull', hue: 186, at: [226, 214], size: [164, 124],
      shape: { pts: [[0, 0.5], [0.25, 0.12], [0.5, 0.48], [0.75, 0.12], [1, 0.5], [0.5, 0.92]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]] },
      wishes: [
        ['That the Gull comes home by spring.', 'Ana'],
        ['To stop checking the horizon. Not yet, though.', 'Ana'],
        ['That he knew.', 'unsigned'],
        ['That the catch is kind.', 'the night crew'],
        ['That everyone gets home.', 'the bus driver'],
        ['To finish the boat I started in ’19.', 'Anders'],
      ],
    },
    {
      id: 'clock', town: 'The clock keeps time.', name: 'The Clock', hue: 36, at: [528, 214], size: [164, 124],
      shape: { pts: [[0.5, 0], [0.98, 0.36], [0.8, 0.95], [0.2, 0.95], [0.02, 0.36], [0.5, 0.52]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [5, 0]] },
      wishes: [
        ['That the clock keeps time another year.', 'Bram, who winds it'],
        ['Someone young enough for the stairs.', 'Bram'],
        ['To be the one who rings midnight.', 'Sol, age 9'],
        ['Knees that forgive me.', 'Old Hale'],
        ['To finally read the big book.', 'Old Hale'],
        ['A year with nothing to report.', 'the doctor'],
      ],
    },
    {
      id: 'kite', town: 'The snow is sticking.', name: 'The Kite', hue: 128, at: [826, 214], size: [164, 124],
      shape: { pts: [[0.5, 0], [0.16, 0.34], [0.84, 0.34], [0.5, 0.7], [0.64, 0.88], [0.44, 1]], lines: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 2], [3, 4], [4, 5]] },
      wishes: [
        ['To pass. Just to pass.', 'Teo'],
        ['Snow that sticks.', 'Class 3'],
        ['To be tall by June.', 'Wren'],
        ['A bike with gears.', 'Teo’s sister'],
        ['That the fireworks never end.', 'Class 3'],
        ['A year worth writing down.', 'the schoolteacher'],
      ],
    },
    {
      id: 'hand', town: 'The game goes on.', name: 'The Winning Hand', hue: 8, at: [1276, 214], size: [164, 124],
      shape: { pts: [[0.5, 1], [0, 0.3], [0.24, 0.08], [0.5, 0], [0.76, 0.08], [1, 0.3]], lines: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [3, 4], [4, 5]] },
      wishes: [
        ['To beat Nan at cards. Once.', 'everyone'],
        ['To keep winning.', 'Nan'],
        ['An early spring.', 'the gardeners'],
        ['That the roof holds.', 'No. 14'],
        ['A quieter rooster next door.', 'No. 15'],
        ['That No. 15 learns to love him.', 'No. 16, and the rooster'],
      ],
    },
    {
      id: 'cradle', town: 'A nightlight upstairs.', name: 'The Cradle', hue: 222, at: [1508, 214], size: [164, 124],
      shape: { pts: [[0, 0.42], [0.28, 0.94], [0.72, 0.94], [1, 0.42], [0.1, 0], [0.56, 0.12]], lines: [[0, 1], [1, 2], [2, 3], [0, 3], [0, 4], [4, 5]] },
      wishes: [
        ['To sleep till nine.', 'a new father'],
        ['To hear her laugh like that again.', 'a new father, also'],
        ['Ten fingers, ten toes. That’s all.', 'due in April'],
        ['That she remembers my name tomorrow.', 'Eli'],
        ['More of this.', 'unsigned'],
        ['That somebody hears this.', 'unsigned'],
      ],
    },
    {
      id: 'door', town: 'The door is open.', name: 'The Open Door', hue: 160, at: [1736, 214], size: [164, 124],
      shape: { pts: [[0.22, 1], [0.22, 0], [0.7, 0], [0.7, 1], [1, 0.14], [1, 0.88]], lines: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 3]] },
      wishes: [
        ['That old friends find the door unlocked.', 'the innkeeper'],
        ['A seat kept for whoever’s late.', 'the innkeeper'],
        ['To call her back this time.', 'unsigned'],
        ['To be remembered kindly.', 'unsigned'],
        ['That we all meet here again next year.', 'everyone, more or less'],
        ['One more song before the lights come up.', 'Fitz, again'],
      ],
    },
  ];
  A.THREADS = THREADS;

  // Flat list: wish id = thread * 6 + k. Each knows where its star goes.
  A.WISHES = [];
  THREADS.forEach((th, ti) => {
    th.index = ti;
    th.ids = [];
    th.wishes.forEach((w, k) => {
      const p = th.shape.pts[k];
      th.ids.push(A.WISHES.length);
      A.WISHES.push({ id: A.WISHES.length, text: w[0], who: w[1], thread: ti, k, x: th.at[0] + p[0] * th.size[0], y: th.at[1] + p[1] * th.size[1] });
    });
  });

  // ------------------------------------------------------------------ music
  // F major pentatonic, low to high. A shell's height picks its note.
  const PENTA = [53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81];
  // One colour per scale degree (F G A C D), so you can see the notes.
  const HUES = [42, 8, 318, 198, 150];
  const M = (A.MUSIC = { PENTA, HUES });
  M.mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  M.pitchIndexAtY = (y) => {
    const u = (A.T.FIRE_Y - y) / (A.T.FIRE_Y - A.T.SKY_TOP);
    return Math.max(0, Math.min(PENTA.length - 1, Math.round(u * (PENTA.length - 1))));
  };
  M.yOfMidi = (m) => {
    let b = 0;
    for (let i = 1; i < PENTA.length; i++) if (Math.abs(PENTA[i] - m) < Math.abs(PENTA[b] - m)) b = i;
    return A.T.FIRE_Y - (b / (PENTA.length - 1)) * (A.T.FIRE_Y - A.T.SKY_TOP);
  };

  // The three minutes before midnight: 120 BPM, two bars per chord.
  M.CHORDS = [
    { pad: [53, 57, 60, 67], bass: 41 }, // F add9
    { pad: [50, 57, 60, 65], bass: 38 }, // Dm7
    { pad: [58, 62, 65, 69], bass: 34 }, // Bb maj7
    { pad: [55, 60, 62, 67], bass: 36 }, // C sus
  ];

  // After midnight: the old tune, 96 BPM, in F. [beat offset in bar, midi note, length in beats].
  // (The melody is traditional and centuries out of copyright. No words are used anywhere.)
  const TUNE = [
    [[3, 60, 1]],
    [[0, 65, 1.5], [1.5, 65, 0.5], [2, 65, 1], [3, 69, 1]],
    [[0, 67, 1.5], [1.5, 65, 0.5], [2, 67, 1], [3, 69, 1]],
    [[0, 65, 1.5], [1.5, 65, 0.5], [2, 69, 1], [3, 72, 1]],
    [[0, 74, 3], [3, 74, 1]],
    [[0, 72, 1.5], [1.5, 69, 0.5], [2, 69, 1], [3, 65, 1]],
    [[0, 67, 1.5], [1.5, 65, 0.5], [2, 67, 1], [3, 69, 1]],
    [[0, 65, 1.5], [1.5, 62, 0.5], [2, 62, 1], [3, 60, 1]],
    [[0, 65, 3], [3, 74, 1]],
    [[0, 72, 1.5], [1.5, 69, 0.5], [2, 69, 1], [3, 65, 1]],
    [[0, 67, 1.5], [1.5, 65, 0.5], [2, 67, 1], [3, 74, 1]],
    [[0, 72, 1.5], [1.5, 69, 0.5], [2, 69, 1], [3, 72, 1]],
    [[0, 74, 3], [3, 74, 1]],
    [[0, 72, 1.5], [1.5, 69, 0.5], [2, 69, 1], [3, 65, 1]],
    [[0, 67, 1.5], [1.5, 65, 0.5], [2, 67, 1], [3, 69, 1]],
    [[0, 65, 1.5], [1.5, 62, 0.5], [2, 62, 1], [3, 60, 1]],
    [[0, 65, 4]],
  ];
  M.FINALE_BEAT = 60 / 96;
  M.MEL = []; // every melody note with its time after midnight
  M.MEL_AT_STEP = {}; // eighth-note step -> notes
  TUNE.forEach((bar, i) =>
    bar.forEach(([o, m, d]) => {
      const n = { beat: i * 4 + o, midi: m, len: d, tau: (i * 4 + o) * M.FINALE_BEAT };
      M.MEL.push(n);
      (M.MEL_AT_STEP[n.beat * 2] = M.MEL_AT_STEP[n.beat * 2] || []).push(n);
    })
  );
  M.FINALE_END_BEAT = 68; // the last chord lands here
  const cF = { pad: [53, 57, 60, 65], bass: 41 };
  const cC = { pad: [52, 55, 60, 64], bass: 36 };
  const cBb = { pad: [53, 58, 62, 65], bass: 34 };
  M.FINALE_CHORDS = [cF, cC, cF, cBb, cF, cC, { pad: cBb.pad, bass: 34, pad2: cC.pad, bass2: 36 }, cF];
  M.OUTRO_CHORDS = [cF, cBb, cF, cC];

  // Sections of the night, by seconds from midnight.
  // 0 warm-up (real-clock waits only) · 1-4 the four acts · 5 the countdown · 6 after midnight
  M.sectionAt = (t) => (t < -180 ? 0 : t < -148 ? 1 : t < -100 ? 2 : t < -52 ? 3 : t < -10 ? 4 : t < 0 ? 5 : 6);
  M.beatLen = (t) => (t < 0 ? 0.5 : M.FINALE_BEAT);
})();
