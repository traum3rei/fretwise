import { assessLesson } from "./assessments";
import {
  degreeOf,
  inversionOf,
  board,
  pc,
  note,
  scales,
  chords,
  intervals,
  major,
  triads,
  sevenths,
  invert,
  transpose,
  harmony,
  closest,
  distance,
  voicing,
  spell,
  type Pos,
} from "./theory";
export const groups = {
  Fretboard: [
    "Name the note",
    "Locate a note",
    "Find all",
    "Octaves",
    "Same pitch",
    "String gap",
  ],
  Intervals: [
    "Measure interval",
    "Build interval",
    "Play interval",
    "Invert interval",
    "Hear interval",
  ],
  Scales: [
    "Scale degree",
    "Missing degree",
    "Build scale",
    "Play scale",
    "Name the scale",
    "Mode color",
    "Shift position",
  ],
  Chords: [
    "Build triad",
    "Triad quality",
    "Inversion",
    "Build seventh",
    "Voice a chord",
    "Chord tones",
    "Missing tone",
    "Outside tone",
    "Hear chord",
    "Play chord",
  ],
  Harmony: [
    "Harmonize",
    "Function",
    "Complete cadence",
    "Roman numeral",
    "Nearest inversion",
    "Fit a melody",
    "Borrowed chord",
    "Secondary dominant",
  ],
  Playing: [
    "Finish arpeggio",
    "Play arpeggio",
    "Echo melody",
    "Echo intervals",
    "Chord sequence",
    "Target tones",
    "Connect voicings",
  ],
} as const;
export type Kind = (typeof groups)[keyof typeof groups][number];
export const kinds = Object.values(groups).flat();
export const defaults = {
  assessment: "",
  root: 0,
  scale: "Major",
  quality: "Major triad",
  interval: 7,
  lo: 0,
  hi: 12,
  strings: "123456",
  level: 1,
  exact: false,
  timer: 0,
  random: false,
  inv: 0,
  shuffleIntervals: false,
  shuffleChords: false,
  song: [] as number[][],
};
export type Config = typeof defaults;
export type Question = {
  cross?: boolean;
  allowed?: number[][];
  kind: Kind;
  title: string;
  why: string;
  hint: string;
  options: string[];
  answer: string;
  targets: number[][];
  show: Pos[];
  positions: Pos[];
  format: "choice" | "sequence" | "set" | "positions" | "chord";
  sound: number[][];
  ear: boolean;
  exact: boolean;
  bass: boolean;
  optional: number[];
};
export const line = (a: number[]) => a.map((x) => [x]);
export const label = (a: number[], oct = false) =>
  a.map((n) => note(n, oct)).join(" · ");
const unique = <T>(a: T[]) => Array.from(new Set(a));
export function generate(
  kind: Kind,
  c: Config,
  t: number[],
  seed: number,
): Question {
  let failure: unknown;
  for (
    let attempt = 0;
    attempt < (c.random || c.shuffleIntervals || c.shuffleChords ? 48 : 1);
    attempt++
  ) {
    try {
      return candidate(kind, c, t, seed + attempt * 15485863);
    } catch (err) {
      failure = err;
    }
  }
  throw failure;
}
function candidate(kind: Kind, c: Config, t: number[], seed: number): Question {
  let state = seed | 0;
  const rand = () =>
    ((state = (Math.imul(state, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const shuffle = <T>(a: T[]) =>
    a
      .map((v) => ({ v, n: rand() }))
      .sort((a, b) => a.n - b.n)
      .map((x) => x.v);
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)];
  const p = board(t, c.lo, c.hi, c.strings);
  const fail = (): never => {
    throw Error(
      "No solution here. Widen the fret range, include more strings or change the key.",
    );
  };
  if (!p.length) fail();
  const r = 48 + (c.random ? pick(unique(p.map((x) => pc(x.m)))) : c.root),
    key = note(r),
    scale = scales[c.scale],
    S = transpose(scale, r);
  const family =
    kind === "Build triad" || kind === "Triad quality"
      ? triads
      : kind === "Build seventh"
        ? sevenths
        : Object.keys(chords).filter((k) => chords[k].length <= 4);
  const quality = c.shuffleChords
    ? pick(family)
    : kind === "Build triad" || kind === "Triad quality"
      ? triads.includes(c.quality)
        ? c.quality
        : pick(triads)
      : kind === "Build seventh"
        ? sevenths.includes(c.quality)
          ? c.quality
          : pick(sevenths)
        : c.quality;
  const C = transpose(chords[quality], r),
    iv = c.shuffleIntervals
      ? 1 + Math.floor(rand() * (c.level === 1 ? 7 : c.level === 2 ? 12 : 21))
      : c.interval;
  const q: Question = {
    kind,
    title: "",
    why: "",
    hint: "",
    answer: "",
    options: [],
    targets: [],
    show: [],
    positions: [],
    format: "sequence",
    sound: [],
    ear: false,
    exact: c.exact,
    bass: false,
    optional: [],
  };
  const point = (x: Pos) => "string " + x.s + ", fret " + x.f;
  const choice = (
    title: string,
    answer: string,
    pool: string[],
    why: string,
  ) => {
    q.title = title;
    q.format = "choice";
    q.answer = answer;
    q.options = shuffle([
      answer,
      ...shuffle(unique(pool).filter((x) => x !== answer)).slice(
        0,
        2 + c.level,
      ),
    ]);
    q.why = why;
  };
  if (c.assessment && assessLesson(c.assessment, q, p, t, seed, choice))
    return q;
  const ns = Array.from({ length: 12 }, (_, i) => note(i));
  function target(
    title: string,
    a: number[],
    format: Question["format"] = "sequence",
    why = "",
  ) {
    q.title = title;
    q.format = format;
    q.targets = format === "sequence" ? line(a) : [a];
    q.why = why || "Target tones • " + label(a, q.exact);
  }
  const x = pick(p),
    d = pick(scale),
    h = harmony(r, c.scale === "Natural minor" ? scale : major),
    j = Math.floor(rand() * 7),
    g = h[j],
    ch = (i: number) => note(h[i].tones[0]) + " " + h[i].q;
  const hk = key + (c.scale === "Natural minor" ? " minor" : " major");
  const degree = degreeOf(r + d, r, scale);
  const qs = key + " " + c.scale,
    qc = key + " " + quality;
  switch (kind) {
    case "Name the note":
      q.show = [x];
      q.sound = [[x.m]];
      choice(
        "Which note is highlighted?",
        note(x.m),
        ns,
        point(x) +
          " is " +
          x.f +
          " semitones above " +
          note(t[6 - x.s], true) +
          ".",
      );
      break;
    case "Locate a note":
    case "Find all": {
      const a = p.filter((y) => pc(y.m) === pc(r));
      if (!a.length) fail();
      if (kind === "Find all") {
        q.positions = a;
        target(
          "Find all " + a.length + " occurrences of " + key,
          a.map((y) => y.m),
          "positions",
        );
      } else {
        q.exact = false;
        target("Find any " + key, [r]);
      }
      break;
    }
    case "Octaves":
    case "Same pitch":
    case "String gap":
    case "Measure interval":
    case "Build interval":
    case "Play interval": {
      const pair = shuffle(p).flatMap((a) =>
        p
          .filter((b) =>
            kind === "String gap"
              ? a.s === b.s + 1 && a.f === b.f
              : kind === "Same pitch"
                ? a.s !== b.s && a.m === b.m
                : b.m - a.m === (kind === "Octaves" ? 12 : iv),
          )
          .map((b) => [a, b]),
      )[0];
      if (!pair) fail();
      const [a, b] = pair;
      q.show = [a];
      q.exact = true;
      if (kind === "String gap" || kind === "Measure interval") {
        q.show.push(b);
        q.sound = line([a.m, b.m]);
        const gap = Math.abs(b.m - a.m);
        choice(
          "What separates these pitches?",
          intervals[gap] || gap + " semitones",
          intervals.slice(1),
          label([a.m, b.m], true) + " • " + gap + " semitones.",
        );
      } else if (kind === "Same pitch") {
        q.positions = p.filter((y) => y.m === a.m && y.s !== a.s);
        target(
          "Match " + note(a.m, true) + " on another string",
          [a.m],
          "sequence",
          "Try " + point(b),
        );
      } else
        target(
          "From " +
            note(a.m, true) +
            ", " +
            (kind === "Play interval" ? "play both notes a " : "go up a ") +
            (kind === "Octaves" ? "perfect octave" : intervals[iv]),
          kind === "Play interval" ? [a.m, b.m] : [b.m],
          "sequence",
          "One solution ends at " + point(b),
        );
      break;
    }
    case "Invert interval":
    case "Hear interval": {
      const n = kind === "Invert interval" ? (iv === 12 ? 12 : pc(iv)) : iv;
      q.sound = line([r, r + n]);
      q.ear = kind === "Hear interval";
      choice(
        q.ear ? "Which interval did you hear?" : "Invert a " + intervals[n],
        intervals[q.ear ? n : 12 - n],
        intervals.slice(1),
        n + " semitones up leaves " + (12 - pc(n)) + " to the next octave.",
      );
      break;
    }
    case "Scale degree":
    case "Missing degree": {
      const a = S.filter((n) => n !== r + d);
      q.sound = line(a);
      choice(
        qs +
          " • " +
          (kind === "Scale degree"
            ? "Find degree " + degree
            : "What is missing from " + label(a) + "?"),
        note(r + d),
        ns,
        "Degree " + degree + " is " + d + " semitones above the tonic.",
      );
      break;
    }
    case "Build scale":
    case "Play scale":
      q.exact = kind === "Play scale" || c.exact;
      target(
        (kind === "Play scale" ? "Ascend through " : "Map all tones of ") + qs,
        kind === "Play scale" ? [...S, r + 12] : S,
        kind === "Play scale" ? "sequence" : "set",
      );
      break;
    case "Name the scale":
      q.sound = line(S);
      choice(
        "Name this scale • " + spell(r, scale).join(" "),
        c.scale,
        Object.keys(scales).filter(
          (k) =>
            !["Ionian", "Aeolian"].includes(k) &&
            !(
              (k === "Major" && c.scale === "Ionian") ||
              (k === "Natural minor" && c.scale === "Aeolian")
            ),
        ),
        scale.join(" – ") + " semitones from the root.",
      );
      break;
    case "Mode color": {
      const base = scale.includes(3) ? scales["Natural minor"] : major,
        n = scale.find((v) => !base.includes(v)) ?? scale.at(-1)!;
      choice(
        qs + " • Which of these colors belongs?",
        note(r + n),
        ns.filter((v) => !S.map((m) => note(m)).includes(v)),
        n + " semitones from the center.",
      );
      break;
    }
    case "Shift position": {
      const a =
        shuffle(p).find(
          (y) =>
            S.some((z) => pc(z) === pc(y.m)) &&
            p.some(
              (b) =>
                b.f >= y.f + 4 && b.m > y.m && S.some((z) => pc(z) === pc(b.m)),
            ),
        ) || fail();
      q.show = [a];
      q.positions = p.filter(
        (b) => b.f >= a.f + 4 && b.m > a.m && S.some((z) => pc(z) === pc(b.m)),
      );
      target(
        qs + " • Find a higher scale tone at least four fret numbers higher",
        [q.positions[0].m],
      );
      break;
    }
    case "Build triad":
    case "Build seventh":
    case "Chord tones":
      target("Select the tones of " + qc, C, "set");
      break;
    case "Triad quality":
    case "Hear chord":
      q.sound = [C];
      q.ear = kind === "Hear chord";
      choice(
        q.ear ? "Identify the chord quality" : label(C) + " • Which triad?",
        quality,
        kind === "Triad quality" ? triads : Object.keys(chords),
        qc + " • " + chords[quality].join(", ") + " semitones.",
      );
      break;
    case "Inversion": {
      const n = Math.floor(rand() * Math.min(C.length, 4)),
        v = invert(C, n),
        opts = [
          "Root position",
          "First inversion",
          "Second inversion",
          "Third inversion",
        ];
      q.sound = [v];
      choice(
        qc + " • " + label(v, true) + " from low to high",
        opts[inversionOf(v, r, chords[quality])],
        opts.slice(0, C.length),
        note(v[0]) + " is in the bass.",
      );
      break;
    }
    case "Play chord":
    case "Voice a chord": {
      const tones = invert(C, c.inv % C.length);
      if (kind === "Play chord" && tones.length > 4)
        q.optional = tones.filter(
          (n) => [5, 7].includes(pc(n - r)) && n !== tones[0],
        );
      const v =
        voicing(
          p,
          tones.filter((n) => !q.optional.includes(n)),
        ) || fail();
      q.bass = kind === "Voice a chord" || c.inv !== 0;
      q.exact = q.bass || c.exact;
      target(
        (q.bass ? "Voice " : "Play ") +
          qc +
          (q.bass
            ? " • " +
              label(
                v.map((y) => y.m),
                true,
              )
            : ""),
        v.map((y) => y.m),
        "chord",
        v.map(point).join(" / "),
      );
      break;
    }
    case "Missing tone":
    case "Outside tone": {
      const missing = pick(C),
        outside = pick(ns.filter((n) => !C.some((y) => note(y) === n)));
      if (kind === "Missing tone")
        choice(
          qc +
            " • Add the missing tone to " +
            label(C.filter((y) => y !== missing)),
          note(missing),
          ns,
          label(C),
        );
      else {
        const pool = shuffle([...C.map((n) => note(n)), outside]);
        choice("Which tone is outside " + qc + "?", outside, pool, label(C));
      }
      break;
    }
    case "Harmonize":
    case "Roman numeral":
    case "Function":
      q.sound = [g.tones];
      if (kind === "Harmonize")
        choice(
          hk + " • Build degree " + (j + 1),
          ch(j),
          h.map((_, i) => ch(i)),
          g.roman + " stacks alternate scale tones.",
        );
      else if (kind === "Roman numeral")
        choice(
          ch(j) + " in " + hk,
          g.roman,
          h.map((y) => y.roman),
          "Degree " + (j + 1) + " • " + g.q,
        );
      else
        choice(
          "Usual function of " + g.roman + " in " + hk + "?",
          g.role,
          h.map((y) => y.role),
          ch(j) + " • " + g.role + " family (context can change this).",
        );
      break;
    case "Complete cadence":
      q.sound = [h[1].tones, h[4].tones];
      choice(
        hk + " • Resolve " + h[1].roman + " → " + h[4].roman + " to the tonic",
        ch(0),
        h.map((_, i) => ch(i)),
        "The bass returns from degree five to one.",
      );
      break;
    case "Nearest inversion": {
      const a = g.tones,
        b = h[(j + 3) % 7].tones,
        v = closest(a, b);
      choice(
        "Closest to " + label(a, true) + " by total voice travel?",
        label(v, true),
        [0, 1, 2]
          .flatMap((i) => [0, -12].map((z) => transpose(invert(b, i), z)))
          .filter((z) => distance(a, z) > distance(a, v))
          .map((z) => label(z, true)),
        distance(a, v) + " semitones total.",
      );
      q.sound = [a];
      break;
    }
    case "Fit a melody":
      choice(
        hk + " • Support melody " + note(g.tones[1]) + " as the third",
        ch(j),
        h.map((_, i) => ch(i)),
        label(g.tones),
      );
      break;
    case "Borrowed chord":
      choice(
        "Borrow iv from parallel minor in " + key + " major",
        note(r + 5) + " Minor",
        harmony(r).map((y) => note(y.tones[0]) + " " + y.q),
        "Lower degree six to darken IV.",
      );
      break;
    case "Secondary dominant": {
      const i = pick([1, 3, 4, 5]);
      choice(
        "Root of V7/" + h[i].roman + " in " + hk + "?",
        note(h[i].tones[0] + 7),
        ns,
        "Go a fifth above " + ch(i),
      );
      break;
    }
    case "Finish arpeggio":
      q.sound = line(C.slice(0, -1));
      target("Finish " + qc + " • " + label(C.slice(0, -1)) + " …", [
        C[C.length - 1],
      ]);
      break;
    case "Play arpeggio":
      q.exact = true;
      target(
        "Arpeggiate " + qc + " from the bass",
        invert(C, c.inv % C.length),
      );
      break;
    case "Echo melody":
    case "Echo intervals":
      q.ear = true;
      q.exact = true;
      target("Echo the phrase starting on " + key, [
        r,
        ...Array.from({ length: c.level + 1 }, () =>
          kind === "Echo melody" ? pick(S) : r + pick([iv, 0, 5]),
        ),
      ]);
      break;
    case "Target tones":
      q.sound = [h[1].tones, h[4].tones, h[0].tones];
      target(
        "Play each third • " + [1, 4, 0].map(ch).join(" → "),
        q.sound.map((a) => a[1]),
      );
      break;
    case "Connect voicings":
    case "Chord sequence": {
      const a = [0, 3, 4, 0];
      q.format = "chord";
      q.title = a.map(ch).join(" → ");
      q.bass = kind === "Connect voicings";
      if (c.song?.length) {
        q.targets = c.song;
        q.title = c.song.map((v) => label(v)).join(" → ");
        q.why = "Play each group together, then move to the next harmony.";
        break;
      }
      for (const i of a) {
        const v =
          q.bass && q.targets.length
            ? closest(q.targets.at(-1)!, h[i].tones)
            : h[i].tones;
        q.targets.push(v);
      }
      if (q.bass) q.title += " • Bass " + label(q.targets.map((v) => v[0]));
      q.why = q.targets.map((v) => label(v)).join(" → ");
      break;
    }
  }
  if (q.format !== "choice") {
    if (
      kind === "Build scale" ||
      kind === "Build triad" ||
      kind === "Build seventh" ||
      kind === "Chord tones"
    )
      q.why =
        "From the root • " +
        (kind === "Build scale" ? scale : chords[quality]).join(" / ") +
        " semitones. " +
        q.why;
    if (q.format === "positions")
      q.why = "Each string repeats the pitch class every twelve frets.";
    if (q.format === "sequence" && q.targets.length > 1 && q.exact)
      q.why = "Target pitches • " + label(q.targets.flat(), true);
    if (!q.sound.length)
      q.sound = q.format === "set" ? line(q.targets[0]) : q.targets;
    if (!q.positions.length) {
      if (
        q.format === "chord" &&
        kind !== "Voice a chord" &&
        kind !== "Play chord"
      ) {
        const grips = q.targets.map((tones) => {
          const sorted = [...tones].sort((a, b) => a - b);
          const shape = voicing(p, sorted);
          if (shape) return shape;
          if (!q.bass)
            for (let k = 1; k < tones.length; k++) {
              const alt = voicing(p, invert(sorted, k));
              if (alt) return alt;
            }
          return fail();
        });
        if (q.exact) {
          q.targets = grips.map((v) => v.map((x) => x.m));
          q.sound = q.targets;
          q.title += " • " + q.targets.map((v) => label(v, true)).join(" → ");
        }
      }
      const all = q.targets.flat();
      if (q.exact) {
        const shift =
          [0, -12, 12, -24, 24].find((z) =>
            all.every((m) => p.some((y) => y.m === m + z)),
          ) ?? fail();
        if (shift) {
          q.targets = q.targets.map((v) => transpose(v, shift));
          q.sound = q.sound.map((v) => transpose(v, shift));
          q.why = label(q.targets.flat(), true);
        }
      } else if (!all.every((m) => p.some((y) => pc(y.m) === pc(m)))) fail();
    }
  }
  q.hint = q.positions.length
    ? "Try " + point(q.positions[0])
    : q.answer
      ? "Answer • " + q.answer + " — " + q.why
      : label(q.targets.flat(), q.exact);
  return q;
}
export function check(
  q: Question,
  played: number[],
  step = 0,
  ids: string[] = [],
) {
  if (q.allowed)
    return played.length === 1 && q.allowed[step]?.includes(played[0])
      ? "Correct"
      : "Try a different voice";
  const expected = q.targets[step],
    map = (m: number) => (q.exact ? m : pc(m));
  if (q.format === "positions")
    return new Set(ids).size !== ids.length ||
      ids.some((id) => !q.positions.some((y) => y.id === id))
      ? "Outside the target"
      : ids.length === q.positions.length
        ? "Correct"
        : "Keep going";
  if (q.positions.length)
    return ids.length === 1 && q.positions.some((x) => ids.includes(x.id))
      ? "Correct"
      : "Try a different position";
  if (
    q.bass &&
    expected.map(pc).every((n) => played.map(pc).includes(n)) &&
    pc(Math.min(...played)) !== pc(expected[0])
  )
    return "Correct tones, wrong bass";
  const extra = played.filter(
    (n) => ![...expected, ...q.optional].some((x) => map(n) === map(x)),
  );
  if (extra.length) return "Unexpected " + label(extra, q.exact);
  const missing = expected.filter(
    (x) => !played.some((n) => map(n) === map(x)),
  );
  if (missing.length) {
    const third =
      missing.length === 1 &&
      pc(missing[0] - expected[0]) === 3 &&
      q.format === "chord" &&
      !q.bass;
    return (
      "Missing " + label(missing, q.exact) + (third ? " (minor third)" : "")
    );
  }
  if (
    q.format === "chord" &&
    ids.length &&
    new Set(ids.map((id) => id.split("-")[0])).size !== ids.length
  )
    return "Choose one tone per string";
  if (q.bass && map(Math.min(...played)) !== map(expected[0]))
    return "Correct tones, wrong bass";
  return "Correct";
}
