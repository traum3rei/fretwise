import type { Study, Timed } from "./score";
import type { Entry } from "../progress";
export type Hit = { ms: number; notes: number[] };
export type Result = {
  timingOnly?: boolean;
  graceHeard?: number;
  graceTotal?: number;
  correct: number;
  expected: number;
  wrong: number;
  extra: number;
  missed: number;
  bias: number;
  jitter: number;
  drift: number;
  chords: number;
  chordsRight: number;
  offsets: (number | null)[];
  uncertain: boolean;
};
export function assess(
  events: Timed[],
  heard: Hit[],
  latency: number,
  step: number,
): Result {
  const ref = events
    .filter((e) => e.event.kind === "strike")
    .map((e) => ({
      grace: e.grace,
      ms: e.ms,
      notes: e.event.notes.map((n) => n.midi),
    }));
  const same = (a: number[], b: number[]) =>
    a.length === b.length && a.every((x) => b.includes(x));
  const graceTotal = ref.filter((x) => x.grace).length;
  const tolerance = Math.min(180, step * 0.49);
  const n = ref.length,
    m = heard.length;
  const score = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const move = score.map(() => new Uint8Array(m + 1));
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      if (!i) {
        score[i][j] = j;
        move[i][j] = 2;
        continue;
      }
      // Ornament attacks can be shorter than the detector's stable window.
      // Let the alignment skip one without charging a missing principal note.
      const target = ref[i - 1];
      const skip = target.grace ? 0 : 1;
      if (!j) {
        score[i][j] = score[i - 1][j] + skip;
        move[i][j] = 1;
        continue;
      }
      const d = Math.abs(heard[j - 1].ms - latency - ref[i - 1].ms);
      const window = target.grace ? Math.min(65, tolerance) : tolerance;
      const matches = same(target.notes, heard[j - 1].notes);
      const cost =
        d > window || (!matches && target.grace)
          ? Infinity
          : d / window + (matches ? 0 : graceTotal ? 1.05 : 0);
      const options = [
        score[i - 1][j - 1] + cost,
        score[i - 1][j] + skip,
        score[i][j - 1] + 1,
      ];
      score[i][j] = Math.min(...options);
      move[i][j] = options.indexOf(score[i][j]);
    }
  let graceHeard = 0;
  let i = n,
    j = m,
    correct = 0,
    missed = 0,
    extra = 0,
    wrong = 0,
    chordsRight = 0;
  const offsets: (number | null)[] = Array(n).fill(null);
  while (i || j) {
    const action = move[i][j];
    if (action === 1) {
      if (!ref[--i].grace) missed++;
      continue;
    }
    if (action === 2) {
      j--;
      extra++;
      continue;
    }
    const a = ref[--i],
      b = heard[--j];
    if (a.grace) {
      graceHeard++;
      continue;
    }
    offsets[i] = Math.round(b.ms - latency - a.ms);
    if (same(a.notes, b.notes)) {
      correct++;
      if (a.notes.length > 1) chordsRight++;
    } else wrong++;
  }
  const times = offsets.filter((x): x is number => x !== null);
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const bias = mean(times),
    jitter = Math.sqrt(mean(times.map((x) => (x - bias) ** 2)));
  const drift = times.length > 1 ? times.at(-1)! - times[0] : 0;
  return {
    correct,
    expected: n - graceTotal,
    ...(graceTotal ? { graceTotal, graceHeard } : {}),
    wrong,
    extra,
    missed,
    bias: Math.round(bias),
    jitter: Math.round(jitter),
    drift,
    chords: ref.filter((x) => !x.grace && x.notes.length > 1).length,
    chordsRight,
    offsets: offsets.filter((_, k) => !ref[k].grace),
    uncertain: n === graceTotal || times.length < (n - graceTotal) * 0.5,
  };
}
export const reliable = (events: Timed[], step: number) =>
  events.length <= 256 &&
  // Split voice entries closer than the mic can separate need manual review.
  !events.some(
    (e, i) =>
      e.anchor !== undefined &&
      !e.grace &&
      events.slice(0, i).some((p) => !p.grace && p.anchor === e.anchor),
  ) &&
  events.every(
    (x) =>
      x.event.kind === "rest" ||
      (x.event.kind === "strike" &&
        x.event.notes.every((n) => !"AKPNBRVs".includes(n.hand))),
  ) &&
  step >= (events.some((e) => e.event.notes.length > 1) ? 400 : 240);
export const accurate = (r: Result, step: number) =>
  !r.uncertain &&
  r.correct === r.expected &&
  !r.extra &&
  r.offsets.every(
    (x) => x !== null && Math.abs(x) <= Math.min(90, step * 0.22),
  );
export const modes = [
  "Ladder",
  "Manual",
  "Burst",
  "Contrast",
  "Endurance",
] as const;
export type Mode = (typeof modes)[number];
export type Ladder = {
  bpm: number;
  wins: number;
  errors: number;
  round: number;
};
export type Grade = "clean" | "uneven" | "tense" | "audio" | "uncertain";
export function advance(
  state: Ladder,
  grade: Grade,
  mode: Mode,
  target: number,
  increment: number,
  needed: number,
): Ladder {
  if (grade === "uncertain") return state;
  const ok = grade === "clean" || grade === "audio";
  const wins = ok ? state.wins + 1 : 0,
    errors = ok ? 0 : state.errors + 1;
  const up = mode !== "Manual" && wins >= needed,
    down = mode !== "Manual" && errors >= 2;
  return {
    bpm: up
      ? Math.min(target, state.bpm + increment)
      : down
        ? Math.max(30, state.bpm - increment)
        : state.bpm,
    wins: up ? 0 : wins,
    errors: down ? 0 : errors,
    round: state.round + 1,
  };
}
export type Take = {
  mode?: Mode;
  startNote?: number;
  endNote?: number;
  cycles?: number;
  id: string;
  group: number;
  division: number;
  bpm: number;
  nps: number;
  ms: number;
  grade: Grade;
  full: boolean;
  shift: number;
  first: number;
  last: number;
  session: string;
  result?: Result;
};
export type Collection = { name: string; ids: string[]; minutes: number };
export function takes(rows: Entry[]) {
  return rows.flatMap((x) =>
    x.data.type === "technique" ? [{ ...x.data.value, at: x.at }] : [],
  );
}
export const best = (a: Take[]) =>
  Math.max(
    0,
    ...a.filter((x) => x.full && x.grade === "clean").map((x) => x.bpm),
  );
export function complete(a: Take[], id: string) {
  return (
    a.filter((x) => x.id === id && x.full && x.grade === "clean").length >= 3
  );
}
export const stages = [
  "Warm-up",
  "Fretting coordination",
  "Picking coordination",
  "Speed",
  "Specialty",
  "Groove",
  "Application",
];
export function routine(
  all: Study[],
  history: Take[],
  level: number,
  focus: number,
  goal: "Control" | "Speed" | "Musicality",
) {
  const used = new Set<string>();
  const pick = (groups: number[], max = level) => {
    const choices = all.filter(
      (s) => groups.includes(s.group) && s.level <= max,
    );
    function rank(s: Study) {
      const a = history.filter((x) => x.id === s.id && x.grade !== "uncertain");
      const clean = a.filter((x) => x.grade === "clean").length;
      const need = 1 - (clean + 1) / (a.length + 2);
      const pace = best(a) / s.bpm;
      return (
        need * 4 +
        (s.level === max ? 0.6 : 0) +
        (goal === "Speed" ? Math.max(0, 1.3 - pace) : 0) -
        (used.has(s.id) ? 5 : 0) -
        (history.slice(-4).some((x) => x.id === s.id) ? 1 : 0)
      );
    }
    const selected = choices.sort((a, b) => rank(b) - rank(a))[0];
    used.add(selected.id);
    return selected.id;
  };
  return [
    pick([0], 1),
    pick([0, 2]),
    pick([1, 3, 4]),
    pick(goal === "Speed" ? [1, 2] : [0, 1, 3]),
    pick([focus], Math.max(level, all.find((s) => s.group === focus)!.level)),
    pick([9]),
    pick(goal === "Musicality" && level >= 3 ? [11] : [4, 10, 11]),
  ];
}

// Separated, unornamented single attacks only. The detector never sees this
// filter. A performance can only advance automatically after exact alignment.
export function separated(events: Timed[], step: number) {
  return (
    step >= 125 &&
    events.length > 0 &&
    events.length <= 256 &&
    events.every(
      (e) =>
        !e.grace &&
        e.event.art !== "ring" &&
        (e.event.kind === "rest" ||
          (e.event.kind === "strike" &&
            e.event.notes.length === 1 &&
            e.event.notes.every(
              (n) =>
                !n.marks?.length &&
                !n.hold &&
                n.midi >= 40 &&
                n.midi <= 88 &&
                ["D", "U", "i", "p", "m", "a", "?"].includes(n.hand),
            ))),
    )
  );
}
export function timeOnly(
  events: Timed[],
  hits: Hit[],
  latency: number,
  step: number,
) {
  const result = assess(
    events
      .filter((e) => !e.grace && e.event.kind !== "rest")
      .map((e) => ({ ...e, event: { ...e.event, kind: "strike", notes: [] } })),
    hits,
    latency,
    step,
  );
  return { ...result, timingOnly: true };
}
export function records(rows: Take[]) {
  const max = (a: Take[]) => a.reduce((n, x) => Math.max(n, x.bpm), 0);
  const clean = rows.filter((x) => x.grade === "clean");
  return {
    peak: best(rows),
    sustained: max(clean.filter((x) => x.full && x.ms >= 30000)),
    burst: max(clean.filter((x) => x.mode === "Burst")),
    audio: max(rows.filter((x) => x.grade === "audio" && x.full)),
  };
}
export function week(rows: ReturnType<typeof takes>, now = Date.now()) {
  const days = 7 * 86400000;
  const current = rows.filter(
    (x) => x.at > now - days && x.at <= now && x.grade !== "uncertain",
  );
  const last = rows.filter(
    (x) =>
      x.at > now - 2 * days && x.at <= now - days && x.grade !== "uncertain",
  );
  const minutes = (a: Take[]) => a.reduce((n, t) => n + t.ms, 0) / 60000;
  const measured = current.flatMap((x) =>
    x.result && !x.result.uncertain ? [x.result] : [],
  );
  const weak = new Map<string, number>();
  for (const x of current) {
    const key = [x.id, x.first, x.last, x.startNote ?? 0, x.endNote ?? -1].join(
      "/",
    );
    if (x.grade === "uneven" || x.grade === "tense")
      weak.set(key, (weak.get(key) ?? 0) + 1);
  }
  const trouble = [...weak.entries()]
    .filter((x) => x[1] >= 2)
    .sort((a, b) => b[1] - a[1])[0];
  return {
    minutes: minutes(current),
    prior: minutes(last),
    clean: current.filter((x) => x.grade === "clean").length,
    days: new Set(current.map((x) => Math.floor(x.at / 86400000))).size,
    audio: current.filter((x) => x.grade === "audio").length,
    spread: measured.length
      ? Math.round(measured.reduce((n, x) => n + x.jitter, 0) / measured.length)
      : null,
    trouble,
  };
}
