import { describe, it, expect } from "vitest";
import {
  midi,
  hz,
  note,
  pitch,
  pc,
  scales,
  spell,
  harmony,
  invert,
  board,
  tunings,
  voicing,
  chords,
  closest,
  major,
} from "../src/theory";
import { courses } from "../src/curriculum";
import { kinds, generate, defaults, check } from "../src/exercises";
import { stats, review, type Past } from "../src/progress";
import { yin, poly } from "../src/dsp";
describe("theory", () => {
  it("round trips scientific notation and frequencies", () => {
    for (let i = 0; i < 128; i++) {
      expect(midi(note(i, true))).toBe(i);
      expect(pitch(hz(i))).toEqual({ m: i, cents: 0 });
    }
    expect(midi("Cb4")).toBe(midi("B3"));
    expect(pc(-13)).toBe(11);
  });
  it("spells by degree", () => {
    expect(spell(5, major)).toEqual(["F", "G", "A", "B♭", "C", "D", "E"]);
    expect(spell(7, major)[6]).toBe("F♯");
    expect(spell(0, chords.dim7, "dim7")).toEqual(["C", "E♭", "G♭", "B♭♭"]);
    expect(scales.Dorian).toEqual([0, 2, 3, 5, 7, 9, 10]);
  });
  it("harmonizes and connects", () => {
    expect(harmony(48).map((h) => h.roman)).toEqual([
      "I",
      "ii",
      "iii",
      "IV",
      "V",
      "vi",
      "vii°",
    ]);
    expect(invert([48, 52, 55])).toEqual([52, 55, 60]);
    expect(closest([48, 52, 55], [53, 57, 60])).toEqual([48, 53, 57]);
  });
  it("maps strings and grips", () => {
    const p = board(tunings.Standard);
    expect(p).toHaveLength(150);
    expect(p.find((x) => x.id === "2-1")?.m).toBe(60);
    expect(board(tunings["Drop D"])[0].m).toBe(38);
    expect(voicing(p, [48, 52, 55])?.map((x) => pc(x.m))).toEqual([0, 4, 7]);
  });
});
describe("generator", () => {
  for (const kind of kinds)
    it(kind, () => {
      for (let seed = 500; seed < 520; seed++) {
        const q = generate(kind, defaults, tunings.Standard, seed);
        expect(generate(kind, defaults, tunings.Standard, seed)).toEqual(q);
        if (q.format === "choice") {
          expect(q.options).toContain(q.answer);
          expect(q.options.length).toBeGreaterThan(1);
        } else
          q.targets.forEach((v, i) =>
            expect(
              check(
                q,
                v,
                i,
                (q.format === "positions"
                  ? q.positions
                  : q.positions.slice(0, 1)
                ).map((x) => x.id),
              ),
            ).toBe("Correct"),
          );
      }
    });
  it("lessons have usable checks", () => {
    console.log(
      "lessons",
      courses.flatMap((c) => c.lessons).length,
      "kinds",
      kinds.length,
    );
    for (const c of courses)
      for (const l of c.lessons)
        for (let seed = 50; seed < 60; seed++) {
          expect(
            () =>
              generate(
                l.kind,
                { ...defaults, ...l.config },
                tunings.Standard,
                seed,
              ),
            l.id,
          ).not.toThrow();
        }
  });
  it("flags missing, extra and inverted tones", () => {
    const q = generate("Play chord", defaults, tunings.Standard, 42);
    expect(check(q, [48, 52])).toMatch(/Missing/);
    expect(check(q, [48, 52, 55, 61])).toMatch(/Unexpected/);
    expect(check(q, [48, 52, 55, 60])).toBe("Correct");
    expect(check({ ...q, bass: true }, [52, 55, 60])).toMatch(/bass/);
  });
});
it("schedules consistent recall", () => {
  const a = [0, 1, 2].map((at) => ({ ok: true, at, concept: "C" })) as Past;
  expect(stats(a).mastered).toBe(false);
  a[2].at = 86400000;
  expect(stats(a).mastered).toBe(true);
  expect(stats(a).level).toBe(2);
  a.push({ ...a[2], ok: false });
  expect(stats(a).due).toBe(87000000);
  expect(review(a)[0].level).toBe(1);
});
function synth(
  notes: number[],
  size: number,
  rate: number,
  strum = 0,
  noise = 0,
) {
  return Float32Array.from(
    { length: size },
    (_, i) =>
      noise * Math.sin(i * i) +
      notes.reduce((v, n, j) => {
        const seconds = (i - j * strum) / rate,
          w = 2 * Math.PI * hz(n) * seconds;
        return seconds < 0
          ? v
          : v +
              0.12 *
                Math.exp(-2 * seconds) *
                (Math.sin(w) + 0.28 * Math.sin(2 * w) + 0.16 * Math.sin(3 * w));
      }, 0),
  );
}
it("benchmarks mono", () => {
  const timings: number[] = [];
  let hits = 0,
    err = 0;
  for (const rate of [44100, 48000])
    for (let n = 38; n <= 88; n++) {
      const a = synth([n], 4096, rate, 0, 0.002),
        start = performance.now(),
        [x] = yin(a, rate);
      timings.push(performance.now() - start);
      if (x?.m === n) {
        hits++;
        err = Math.max(err, Math.abs(x.cents));
      }
    }
  console.log({
    hits,
    err,
    mean: timings.reduce((a, b) => a + b) / timings.length,
  });
  expect(hits).toBeGreaterThan(97);
});
it("benchmarks poly", () => {
  const cases = [
    [40, 47],
    [48, 52, 55],
    [45, 48, 52],
    [52, 55, 60],
    [48, 52, 55, 59],
    [40, 47, 52, 56, 59, 64],
    [41, 48, 53, 57, 60, 65],
    [48, 52, 55, 60],
    [50, 57, 62, 66],
    [45, 52, 57, 60, 64],
  ];
  let tp = 0,
    fp = 0,
    fn = 0,
    ms = 0,
    total = 0;
  for (const ns of cases)
    for (const delay of [0, 480, 1000]) {
      const a = synth(ns, 8192, 48000, delay, 0.005);
      const start = performance.now(),
        answer = poly(a, 48000).map((x) => x.m);
      ms += performance.now() - start;
      total++;
      tp += answer.filter((x) => ns.includes(x)).length;
      fp += answer.filter((x) => !ns.includes(x)).length;
      fn += ns.filter((x) => !answer.includes(x)).length;
    }
  console.log({ tp, fp, fn, mean: ms / total });
  expect(tp + fn).toBe(120);
  expect(tp).toBeGreaterThan(110);
  expect(fp).toBeLessThan(3);
});
it("recognizes sustained notes and a change of chord after the window clears", () => {
  const first = synth([45, 52, 60], 8192, 48000);
  const next = synth([48, 55, 64], 8192, 48000);
  expect(poly(first, 48000).map((x) => x.m)).toEqual([45, 52, 60]);
  const ring = first.slice();
  for (let n = 0; n < 4; n++) {
    ring.copyWithin(0, 2048);
    ring.set(next.slice(2048 * n, 2048 * (n + 1)), 6144);
  }
  expect(poly(ring, 48000).map((x) => x.m)).toEqual([48, 55, 64]);
  expect(yin(new Float32Array(4096), 48000)).toEqual([]);
});
it("round trips a progression and rejects impossible regions", () => {
  const song = [
    [48, 52, 55],
    [47, 50, 55],
    [45, 48, 52],
  ];
  expect(
    generate("Chord sequence", { ...defaults, song }, tunings.Standard, 20)
      .targets,
  ).toEqual(song);
  expect(() =>
    generate(
      "Voice a chord",
      { ...defaults, strings: "1" },
      tunings.Standard,
      20,
    ),
  ).toThrow();
});
it("covers every tuned lesson with adaptive variants", () => {
  for (const t of Object.values(tunings))
    for (const course of courses)
      for (const l of course.lessons) {
        expect(
          () =>
            generate(
              l.kind,
              { ...defaults, ...l.config, random: true },
              t,
              1729,
            ),
          l.id,
        ).not.toThrow();
      }
});
it("reports stressed plucked-string signals separately", () => {
  let seed = 4444;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
  function pluck(m: number, length: number) {
    const n = Math.round(48000 / hz(m) - 0.5);
    const a = Float32Array.from({ length }, (_, i) => (i < n ? rand() : 0));
    for (let i = n + 1; i < length; i++)
      a[i] = 0.498 * (a[i - n] + a[i - n - 1]);
    return a;
  }
  const samples = Array.from({ length: 49 }, (_, i) => pluck(i + 40, 8192));
  const hits = samples.filter(
    (a, i) => yin(a.slice(4096), 48000)[0]?.m === 40 + i,
  ).length;
  const cases = [
    [40, 47, 52, 56, 59, 64],
    [48, 52, 55],
    [45, 48, 52],
    [41, 48, 53, 57, 60, 65],
    [48, 52, 55, 59],
    [52, 55, 60],
  ];
  let tp = 0,
    fp = 0,
    fn = 0;
  for (const ns of cases) {
    const a = Float32Array.from({ length: 8192 }, (_, i) =>
      ns.reduce(
        (v, n, j) => v + (samples[n - 40][i - j * 450] || 0),
        rand() * 0.004,
      ),
    );
    const heard = poly(a, 48000).map((x) => x.m);
    tp += heard.filter((m) => ns.includes(m)).length;
    fp += heard.filter((m) => !ns.includes(m)).length;
    fn += ns.filter((m) => !heard.includes(m)).length;
  }
  console.log("plucked stress", { hits, tp, fp, fn });
  expect(tp + fn).toBe(cases.flat().length);
  expect(tp).toBeGreaterThanOrEqual(17);
  expect(fp).toBeLessThan(3);
});
it("recognizes inversions, spelled intervals and altered chord formulas", async () => {
  const { degreeOf, inversionOf, intervalName } = await import("../src/theory");
  expect(inversionOf([67, 52, 60, 64], 48, chords["Major triad"])).toBe(1);
  expect(degreeOf(59, 48, major)).toBe(7);
  expect(intervalName(6, 4)).toBe("Augmented 4th");
  expect(intervalName(6, 5)).toBe("Diminished 5th");
  expect(intervalName(14, 9)).toBe("Major 9th");
  expect(spell(0, chords["7♯9"], "7♯9")).toEqual(["C", "E", "G", "B♭", "D♯"]);
});

describe("capture window", () => {
  it.each([8000, 12000, 16000, 44100, 48000, 96000])(
    "keeps a full hop at %i Hz",
    async (rate) => {
      const { AnalysisWindow } = await import("../src/analysis-window");
      const stream = new AnalysisWindow();
      const frames = Array.from({ length: 4 }, (_, hop) =>
        stream.analyze({
          block: Float32Array.from(
            { length: 2048 },
            (_, j) =>
              0.4 * Math.sin((2 * Math.PI * hz(40) * (hop * 2048 + j)) / rate),
          ),
          rate,
          multi: false,
          threshold: 0.01,
        }),
      );
      expect(frames[0].onset).toBe(true);
      expect(frames[3].onset).toBe(false);
      expect(frames[3].tones[0]?.m).toBe(40);
      expect(frames[3].peak).toBeCloseTo(0.4, 2);
      expect(
        stream.analyze({
          block: new Float32Array(2048),
          rate,
          multi: false,
          threshold: 0.01,
        }).tones,
      ).toEqual([]);
    },
  );
  it("resets onset history even when a rate change keeps the same window size", async () => {
    const { AnalysisWindow } = await import("../src/analysis-window");
    const stream = new AnalysisWindow();
    const block = new Float32Array(2048).fill(0.1);
    const read = (rate: number) =>
      stream.analyze({ block, rate, multi: false, threshold: 0.2 }).onset;
    expect([read(44100), read(44100), read(48000)]).toEqual([
      true,
      false,
      true,
    ]);
  });
});
