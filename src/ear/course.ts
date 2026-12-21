import {
  chords,
  harmony,
  invert,
  intervals,
  major,
  note,
  scales,
  sevenths,
  transpose,
  triads,
} from "../theory";
import type { Entry } from "../progress";
export const course = [
  [
    "Match a pitch",
    "Sing the tone first. Slide from a nearby fret until the beating slows, then find the same register without sliding.",
    "Match one pitch, then retain it after a second tone.",
  ],
  [
    "Relative pitch",
    "Listen to distance from the reference. Reusing the same shape from a new anchor tests the relationship independently of note names.",
    "Copy both attacks in order, even after the anchor moves.",
  ],
  [
    "Intervals in motion",
    "Sing from low to high, reverse the direction, then separate two simultaneous voices by humming the lower one.",
    "Name the unsigned distance ascending, descending and together.",
  ],
  [
    "Degrees against home",
    "A tonic drone supplies the center. Hear how two wants to fall to one, and how seven leans upward. Hold the pull before naming it.",
    "Identify a degree after a drone or cadence.",
  ],
  [
    "Major and minor centers",
    "The third changes the quality of home. Ignore the first chord and listen for the final stable third.",
    "Distinguish major and minor arrivals in a cadence.",
  ],
  [
    "Scales and modal color",
    "Keep the same tonic under a phrase. Compare the raised sixth of Dorian with natural minor, then compare the raised fourth of Lydian with major.",
    "Name the collection and listen for its distinguishing degree.",
  ],
  [
    "Triad quality",
    "Hold the root mentally. A changing third separates major and minor. An altered fifth narrows or widens the frame.",
    "Recognize four triad qualities through changing registers.",
  ],
  [
    "Seventh colors",
    "First hear the triad. Then sing the highest voice back to the tonic. A major seventh is a half step below its octave.",
    "Separate dominant, major and minor sevenths before the diminished colors.",
  ],
  [
    "Upper structures",
    "Hear the guide tones first. A ninth adds a higher second, while a sixth can replace the seventh. Listen for both the third and the color.",
    "Distinguish added tones from dominant extensions.",
  ],
  [
    "Bass and inversions",
    "Sing the lowest voice before following the melody. The third in the bass softens the arrival. The fifth can make it feel suspended.",
    "Name the inversion of a major chord, then rebuild it from low to high.",
  ],
  [
    "Harmonic function",
    "After the tonic, listen for rest, preparation or a strong pull back. Here ii prepares and V points home.",
    "Name the role and then its numeral in this restricted vocabulary.",
  ],
  [
    "Cadence recognition",
    "An authentic cadence comes home from V. A deceptive cadence redirects V to vi. A half cadence stops on V, while IV to I gives a plagal arrival.",
    "Judge the last two chords rather than the opening.",
  ],
  [
    "Progression dictation",
    "Follow the lowest line through root-position chords. Sing it before touching the fretboard, then assign a numeral to each motion.",
    "Transcribe the numeral path and play the bass in order.",
  ],
  [
    "Melodic dictation",
    "Hear the opening cell as one gesture. Notice the repeated rhythm and the changed ending. Passing tones join stable tones on stronger beats.",
    "Echo the line or fill the gap after hearing its complete version.",
  ],
  [
    "Rhythm dictation",
    "Find the pulse in the count-in. Keep the smallest division moving through rests. Tap the attack pattern after the example.",
    "Repeat each onset on the pad or on a muted-length pitched guitar note.",
  ],
  [
    "Audiation and memory",
    "Sing an interval internally before sounding it. Then imagine an answer to a suspended ending. A melody note can act as different chord members.",
    "Build the unheard interval, resolve a tendency tone and support a melody as a chord third.",
  ],
] as const;
export const voices = ["Guitar", "Piano", "Neutral"] as const;
export type ToneColor = (typeof voices)[number];
export type Sound = { notes: number[]; beats: number; hold?: number };
export type Response = "identify" | "play" | "tap";
export type Challenge = {
  title: string;
  example: Sound[];
  answer: number[];
  options: string[];
  correct: string;
  why: string;
  kind: Response;
  root: number;
  rhythm: number[];
  label: string;
};
export type EarRecord = {
  seed: number;
  reproduce: boolean;
  unit: number;
  level: number;
  method: "recognition" | "touch" | "instrument" | "tap";
  score: number;
  label: string;
  ms: number;
};
export const earHistory = (rows: Entry[]) =>
  rows.flatMap((x) =>
    x.data.type === "ear" ? [{ ...x.data.value, at: x.at }] : [],
  );
const phrase = (notes: number[], rhythm: number[] = []): Sound[] =>
  notes.map((n, i) => ({ notes: [n], beats: rhythm[i % rhythm.length] ?? 1 }));
const group = (a: number[][], beats = 1): Sound[] =>
  a.map((notes) => ({ notes, beats }));
export function challenge(
  unit: number,
  level: number,
  seed: number,
  playIt = false,
  option?: number,
): Challenge {
  let state = seed >>> 0;
  const pick = <T>(a: T[]) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return a[Math.floor((a.length * state) / 4294967296)];
  };
  const root = pick([48, 50, 53, 55, 57, 60]),
    h = harmony(root);
  const select = <T>(a: T[]) => (option === undefined ? pick(a) : a[option]);
  const q: Challenge = {
    title: "",
    example: [],
    options: [],
    correct: "",
    answer: [],
    kind: "identify",
    root,
    why: "",
    rhythm: [],
    label: course[unit][0],
  };
  function name(
    title: string,
    options: string[],
    answer: string,
    why: string,
    sound: Sound[],
  ) {
    q.title = title;
    q.options = options;
    q.correct = answer;
    q.why = why;
    q.example = sound;
    q.label = answer;
  }
  function play(
    title: string,
    answer: number[],
    why: string,
    sound = phrase(answer),
  ) {
    q.title = title;
    q.answer = answer;
    q.why = why;
    q.example = sound;
    q.kind = "play";
  }
  const context = group([h[0].tones, h[4].tones, h[0].tones]);
  const bass = root - 12;
  const drone = (steps: number[]) =>
    phrase(transpose(steps, root), [0.75, 0.75, 0.5, 1]).map((s, i) =>
      i === 0 ? { ...s, notes: [bass, ...s.notes] } : s,
    );
  switch (unit) {
    case 0: {
      const m = root + pick(level === 1 ? [0, 5, 7] : [1, 3, 4, 6, 8, 10]);
      play(
        "Match the first pitch in the same octave.",
        [m],
        "Sing the reference and compare its height with your answer.",
        phrase(
          level === 1 ? [m] : level === 2 ? [m, root] : [m, root, root + 5],
        ),
      );
      break;
    }
    case 1:
    case 2: {
      const pool = [
        2,
        4,
        5,
        7,
        ...(level > 1 ? [1, 3, 9, 12] : []),
        ...(level > 2 ? [6, 8, 10, 11] : []),
      ];
      const n = select(pool),
        pair = level === 2 ? [root + n, root] : [root, root + n];
      const sound = level === 3 ? group([pair], 2) : phrase(pair);
      const why =
        intervals[n] +
        " spans " +
        n +
        " semitones. Sing the lower note and count up from there.";
      if (unit === 1 || playIt)
        play(
          level === 3
            ? "Separate the pair. Play low then high."
            : "Reproduce both notes in order.",
          pair,
          why,
          sound,
        );
      else
        name(
          "Which interval separates the two pitches?",
          pool.map((i) => intervals[i]),
          intervals[n],
          why,
          sound,
        );
      q.label = intervals[n];
      break;
    }
    case 3: {
      const pool =
          level === 1
            ? [0, 2, 4]
            : level === 2
              ? [0, 1, 2, 3, 4, 5]
              : [0, 1, 2, 3, 4, 5, 6],
        d = select(pool);
      const sound =
        level === 1
          ? [{ notes: [bass], beats: 1, hold: 3 }, ...phrase([root + major[d]])]
          : [...context, ...phrase([root + major[d]])];
      const why =
        "Degree " +
        (d + 1) +
        " is " +
        major[d] +
        " semitones above home. Resolve it by step toward a tonic chord tone.";
      if (playIt)
        play(
          "Play the last pitch above the tonic.",
          [root + major[d]],
          why,
          sound,
        );
      else
        name(
          "Which major degree follows the reference?",
          pool.map((i) => String(i + 1)),
          String(d + 1),
          why,
          sound,
        );
      q.label = "Degree " + (d + 1);
      break;
    }
    case 4: {
      const quality = select(["Major", "Minor"]),
        a = quality === "Major" ? major : scales["Natural minor"];
      const home = harmony(root, a);
      name(
        "Which quality is home?",
        ["Major", "Minor"],
        quality,
        "The final third sits " + a[2] + " semitones above the root.",
        group([
          ...(level > 1 ? [home[3].tones] : []),
          h[4].tones,
          home[0].tones,
        ]),
      );
      break;
    }
    case 5: {
      const opts = [
        "Major",
        "Natural minor",
        ...(level >= 2 ? ["Dorian", "Mixolydian"] : []),
        ...(level === 3 ? ["Lydian", "Phrygian", "Locrian"] : []),
      ];
      const selected = select(opts),
        a = scales[selected];
      const color: Record<string, number> = {
        Major: 2,
        "Natural minor": 2,
        Dorian: 5,
        Mixolydian: 6,
        Lydian: 3,
        Phrygian: 1,
        Locrian: 4,
      };
      const d = color[selected];
      const steps = [0, 2, 4, 5, 6, 4, 3, 1, 0, d, 0].map((i) => a[i]);
      if (playIt) {
        play(
          "Find the highlighted color by ear. Play the penultimate pitch before the return home.",
          [root + a[d]],
          selected +
            " • degree " +
            (d + 1) +
            " is " +
            a[d] +
            " semitones from home.",
          drone(steps),
        );
        q.label = selected;
        break;
      }
      name(
        "Which mode colors this tonic?",
        opts,
        selected,
        "Compare the steps from home • " +
          a.join(" / ") +
          " semitones. Check the second, third, fourth, sixth and seventh.",
        drone(steps),
      );
      break;
    }
    case 6:
    case 7:
    case 8:
    case 9: {
      const pool =
        unit === 6
          ? triads.slice(0, level + 1)
          : unit === 7
            ? sevenths.slice(0, level === 3 ? 6 : level + 2)
            : unit === 8
              ? ["add9", "6", "9", "7♭9", "7♯9"].slice(0, level + 2)
              : ["Major triad"];
      const quality = unit === 9 ? pool[0] : select(pool),
        a = chords[quality],
        index = unit === 9 ? select([0, 1, 2]) : 0;
      const tones = invert(transpose(a, root), index);
      if (unit === 6 && level === 3 && root < 55) tones[tones.length - 1] += 12;
      if (unit === 9 && level >= 2 && root <= 48) tones[2] += 12;
      if (unit === 9 && level === 3 && root >= 53) tones[0] -= 12;
      const sound = [...phrase([root]), ...group([tones], 2)];
      const why =
        quality +
        " uses " +
        a.join(" / ") +
        " semitones from the root. Bass • " +
        note(tones[0], true) +
        ".";
      if (playIt)
        play(
          "Rebuild the final chord low to high, matching register.",
          tones,
          why,
          sound,
        );
      else if (unit === 9) {
        const options = [
          "Root position",
          "First inversion",
          "Second inversion",
        ];
        name("Which voice is lowest?", options, options[index], why, sound);
      } else
        name(
          "What quality follows the reference root?",
          pool,
          quality,
          why,
          sound,
        );
      q.label = unit === 9 ? "Bass " + index : quality;
      break;
    }
    case 10: {
      const options =
        level === 1 ? ["Tonic", "Predominant", "Dominant"] : ["I", "ii", "V"];
      const i = select([0, 1, 2]),
        g = h[[0, 1, 4][i]];
      name(
        "After I, identify the final chord.",
        options,
        options[i],
        g.roman + " serves the " + g.role.toLowerCase() + " role here.",
        group([h[0].tones, g.tones]),
      );
      break;
    }
    case 11: {
      const options = ["Authentic", "Half", "Plagal", "Deceptive"].slice(
          0,
          level + 1,
        ),
        i = select(options.map((_, j) => j));
      const a = [
        [4, 0],
        [1, 4],
        [3, 0],
        [4, 5],
      ][i];
      name(
        "How does the phrase end?",
        options,
        options[i],
        "Listen to the bass path " + a.map((n) => h[n].roman).join(" → ") + ".",
        group([h[0].tones, ...a.map((n) => h[n].tones)]),
      );
      break;
    }
    case 12: {
      const paths =
        level === 1
          ? [
              [0, 4, 0],
              [0, 3, 0],
              [0, 4, 5],
            ]
          : [
              [0, 1, 4, 0],
              [0, 5, 3, 4],
              [0, 3, 4, 5],
              [0, 5, 4, 0],
            ];
      const path = select(paths),
        title = (v: number[]) => v.map((i) => h[i].roman).join(" → ");
      const sound = group(path.map((i) => h[i].tones));
      if (playIt || level === 3)
        play(
          "Play the bass line of the progression.",
          path.map((i) => h[i].tones[0]),
          title(path) + " • each bass is a root.",
          sound,
        );
      else
        name(
          "Transcribe the chords in order.",
          paths.map(title),
          title(path),
          "Compare each root to the opening tonic. Check whether the last chord resolves.",
          sound,
        );
      break;
    }
    case 13: {
      const cell = pick([
        [0, 2, 4],
        [4, 2, 0],
        [0, 4, 7],
      ]);
      const notes = transpose(
        level === 1
          ? [...cell, 0]
          : level === 2
            ? [...cell, ...cell.slice(0, 2), 2, 0]
            : [...cell, ...cell, 9, 7, 5, 4, 2, 0],
        root,
      );
      const sound = phrase(
        notes,
        level === 1
          ? [1]
          : level === 2
            ? [0.5, 0.5, 1]
            : pick([
                [0.5, 0.5, 1],
                [0.75, 0.25, 1],
                [0.5, 1, 0.5],
              ]),
      );
      if (level === 3)
        for (const i of [0, 3, 6, 9]) {
          sound[i].notes.push(...h[i === 6 ? 4 : 0].tones.map((n) => n - 12));
          sound[i].hold = 1;
        }
      if (level === 2 && !playIt) {
        const gap = pick([1, 3, 4]);
        play(
          "Hear the phrase twice. Play only the missing pitch in the repeat.",
          [notes[gap]],
          "Compare this place to the opening cell.",
          [
            ...sound,
            { notes: [], beats: 1 },
            ...sound.map((v, i) => (i === gap ? { ...v, notes: [] } : v)),
          ],
        );
      } else
        play(
          "Transcribe the highest line in its original octave.",
          notes,
          "Sing the opening three notes as one gesture. Check where the melody comes home.",
          sound,
        );
      break;
    }
    case 14: {
      const rhythm = pick(
        level === 1
          ? [
              [0, 1, 2, 3],
              [0, 1, 1.5, 3],
            ]
          : level === 2
            ? [
                [0, 0.5, 1.5, 2, 3.5],
                [0, 1, 1.5, 2.5, 3],
              ]
            : [
                [0, 0.25, 0.75, 1.5, 2, 2.75, 3.5],
                [0, 1 / 3, 2 / 3, 2, 2.5, 3],
              ],
      );
      q.kind = "tap";
      q.rhythm = rhythm;
      q.title =
        "After the example, repeat the rhythm. Your first attack starts the clock.";
      q.example = [
        ...phrase([105, 105, 105, 111]),
        ...rhythm.map((x, i) => ({
          notes: [root],
          beats: (rhythm[i + 1] ?? 4) - x,
        })),
      ];
      q.why =
        "Attack positions from beat one • " +
        rhythm.map((x) => +(1 + x).toFixed(2)).join(" / ");
      q.label =
        level === 1
          ? "Quarter and eighth"
          : level === 2
            ? "Offbeat eighths"
            : rhythm[1] === 0.25
              ? "Sixteenths"
              : "Triplets";
      break;
    }
    case 15: {
      if (level === 1) {
        const distance = pick([3, 4, 5, 7, 9]);
        play(
          "Imagine a " +
            intervals[distance] +
            " above the reference, then play the imagined note.",
          [root + distance],
          "Sing the distance before checking it.",
          phrase([root]),
        );
      }
      if (level === 2)
        play(
          "Resolve the leading tone upward to the nearest tonic.",
          [root + 12],
          "The major seventh rises one semitone.",
          [...context, ...phrase([root + 7, root + 9, root + 11])],
        );
      if (level === 3) {
        const i = pick([0, 1, 3, 4]);
        play(
          "After the cadence, harmonize the final melody pitch as a third. Play its diatonic triad low to high.",
          h[i].tones,
          "Stack a third below and above the melody. This gives " +
            h[i].roman +
            ".",
          [...context, ...phrase([root + 4, root + 2, h[i].tones[1]])],
        );
      }
      break;
    }
  }
  if (playIt && q.kind === "identify") {
    const melody = q.example.at(-1)!.notes;
    const why = q.correct + " • " + q.why;
    play(
      "Reproduce the last sound, lowest note first. Exclude the optional drone.",
      melody,
      why,
      q.example,
    );
    q.correct = "";
    q.options = [];
  }
  return q;
}
export function credit(expected: number[], actual: number[]) {
  return (
    expected.filter((m, i) => actual[i] === m).length /
    Math.max(1, actual.length, expected.length)
  );
}
export function recall(a: ReturnType<typeof earHistory>) {
  let run = 0,
    days = 0;
  for (const x of a) {
    run = x.score === 1 ? run + 1 : 0;
    days = run ? Math.min(60, 2 ** (run - 1)) : 10 / 1440;
  }
  return {
    due: (a.at(-1)?.at ?? 0) + days * 86400000,
    level: run >= 5 ? 3 : run >= 2 ? 2 : 1,
    mastered:
      run >= 4 &&
      new Set(a.slice(-run).map((x) => Math.floor(x.at / 86400000))).size >= 2,
  };
}

// Separate, fixed teaching material. No reference to the current assessment.
export function demonstration(unit: number): [string, Sound[]] {
  const C = [48, 52, 55],
    F = [53, 57, 60],
    G = [55, 59, 62],
    A = [57, 60, 64];
  const pause = { notes: [], beats: 1 };
  const lessons: [string, Sound[]][] = [
    [
      "Hum the first note through the silence. The second matches it. The last is one fret higher.",
      [...phrase([55]), pause, ...phrase([55, 56])],
    ],
    [
      "Two starting points, the same whole step. Sing the second pair with the first pair’s shape.",
      phrase([52, 54, 57, 59], [1, 2]),
    ],
    [
      "A perfect fifth goes up, down, then sounds together. Hold the lower pitch in your voice.",
      [...phrase([48, 55, 55, 48]), ...group([[48, 55]], 2)],
    ],
    [
      "With C underneath, sing 1–2–3–2–1. Notice how the final step releases the tension.",
      group([60, 62, 64, 62, 60].map((m) => [48, m])),
    ],
    [
      "Hear the same dominant lead to two tonics. Follow E dropping to E flat on the second arrival.",
      group([G, C, G, [48, 51, 55]], 1.5),
    ],
    [
      "One minor phrase twice. The raised sixth in the second pass changes natural minor to Dorian.",
      group([51, 55, 56, 55, 48, 51, 55, 57, 55, 48].map((n) => [36, n])),
    ],
    [
      "A major triad turns minor, then diminished. First the middle voice drops, then the top.",
      group([C, [48, 51, 55], [48, 51, 54]], 2),
    ],
    [
      "Major seventh, dominant seventh, minor seventh. Follow the top voice first, then the third.",
      group(
        [
          [...C, 59],
          [...C, 58],
          [48, 51, 55, 58],
        ],
        2,
      ),
    ],
    [
      "Major triad, add9, dominant ninth. The last two share the high D. Listen for B flat entering underneath.",
      group([C, [...C, 62], [...C, 58, 62]], 2),
    ],
    [
      "Sing C, E, G below the same major triad as it rotates. The bass tells you which inversion you hear.",
      group([C, [52, 55, 60], [55, 60, 64]], 2),
    ],
    [
      "Home, preparation, tension, release. Sing the roots of I–ii–V–I.",
      group([C, [50, 53, 57], G, C], 1.5),
    ],
    [
      "Compare V–I with V–vi. Both arrivals contain E, but the second bass steps upward.",
      group([G, C, G, A], 1.5),
    ],
    [
      "I–vi–IV–V in C. Hear the chords, then the isolated roots. Play them along on the second pass.",
      [...group([C, A, F, G]), pause, ...phrase([48, 57, 53, 55])],
    ],
    [
      "The second cell keeps the rhythm but answers the rising third with a falling third. Hum each group as one gesture.",
      phrase([48, 52, 50, 52, 48, 50], [0.5, 0.5, 1]),
    ],
    [
      "Four clicks, then attacks on one, the and of two, and four. Keep tapping quarter notes through the gaps.",
      phrase([105, 105, 105, 111, 55, 55, 55], [1, 1, 1, 1, 1.5, 1.5, 1]),
    ],
    [
      "Hear the leading tone over V. Sing the next pitch during the rest, then compare with the resolution.",
      [...group([C, G]), ...phrase([59]), pause, ...phrase([60])],
    ],
  ];
  return lessons[unit];
}
