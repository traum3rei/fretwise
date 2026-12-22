import { cyclesOf } from "../src/technique/ornaments";
import { it, expect, vi } from "vitest";
import { lessons, families } from "../src/technique/library";
import { measures, timeline, variation } from "../src/technique/score";
import {
  assess,
  advance,
  best,
  takes,
  complete,
  routine,
  reliable,
  accurate,
  type Take,
} from "../src/technique/training";
import { history, type Entry } from "../src/progress";
import {
  demonstration,
  challenge,
  credit,
  earHistory,
  recall,
  course,
} from "../src/ear/course";
import { songs } from "../src/repertoire/songs";
import { musicXml, passage, fromAlpha } from "../src/repertoire/import";
import { courses } from "../src/curriculum";
import { check, generate, defaults } from "../src/exercises";
import { tunings } from "../src/theory";
// @ts-ignore local DOM harness
import { JSDOM } from "jsdom";
const get = (id: string) => lessons.find((x) => x.id === id)!;
it("covers each category with ordered studies and multiple optional songs", () => {
  expect(new Set(lessons.map((l) => l.id)).size).toBe(265);
  families.forEach((_, i) => {
    const studies = lessons.filter((s) => s.group === i);
    expect(studies).toHaveLength(
      [20, 25, 20, 25, 25, 20, 25, 20, 15, 25, 15, 30][i],
    );
    expect(
      studies.every(
        (s, j) => s.requires && (!j || s.level >= studies[j - 1].level),
      ),
    ).toBe(true);
    expect(
      songs.filter((x) => x.groups.includes(i)).length,
    ).toBeGreaterThanOrEqual(2);
  });
});
it.each(lessons.map((l) => l.id))(
  "validates tab, timing and shift invariants for %s",
  (id) => {
    const l = get(id);
    for (const shift of l.shifts) {
      const bars = variation(l, shift);
      for (const [i, bar] of bars.entries()) {
        expect(bar.reduce((n, x) => n + x.duration, 0)).toBe(
          l.meter[0] * l.sub,
        );
        bar.forEach((x, j) =>
          x.notes.forEach((n, k) => {
            const source = l.bars[i][j].notes[k];
            expect([n.hand, n.finger, n.s, n.f - shift]).toEqual([
              source.hand,
              source.finger,
              source.s,
              source.f,
            ]);
            const base = [0, 64, 59, 55, 50, 45, 40][n.s];
            const pitch =
              n.hand === "N"
                ? ({ 5: 24, 7: 19, 12: 12 } as Record<number, number>)[n.f]
                : n.f + ("KA".includes(n.hand) ? 12 : n.hand === "B" ? 2 : 0);
            expect(n.midi).toBe(base + pitch);
            expect(n.f).toBeLessThanOrEqual(24);
          }),
        );
      }
      for (const d of l.divisions) {
        const plan = timeline(l, 60, d, 1, 1, shift);
        expect(plan.events[0].ms).toBe(0);
        expect(plan.duration).toBeCloseTo((l.meter[0] * l.sub * 1000) / d);
        expect(plan.events.at(-1)!.ms + plan.events.at(-1)!.length).toBeCloseTo(
          plan.duration,
        );
      }
    }
  },
);
it("rejects malformed, unplayable and unsupported variations", () => {
  for (const bad of [
    "151D+173U",
    "151D+291m",
    "151D+293m:0",
    "1251D",
    "151h:3",
    "171N:0",
    "191N",
  ])
    expect(() => measures(bad, 1, 1)).toThrow();
  expect(() => variation(get("nodes"), 2)).toThrow();
  expect(() => timeline(get("hover"), 60, 6)).toThrow();
  expect(() => timeline(get("pima"), 90, 2, 1, 0)).toThrow();
});
it("counts simultaneous pitches and rests independently of BPM", () => {
  expect(timeline(get("hover"), 60, 2).nps).toBe(2);
  expect(timeline(get("spark"), 60, 2, 0, 0).nps).toBe(2);
  expect(timeline(get("offset"), 60, 1).duration).toBe(14000);
  expect(
    timeline(get("gears"), 60, 4)
      .events.slice(0, 4)
      .map((x) => x.ms),
  ).toEqual([0, 1000, 1500, 2000]);
});
it("aligns repeated attacks with latency, missing and additional notes", () => {
  const a = timeline(get("motor"), 60, 2).events.slice(0, 4);
  const hit = (ms: number, n = 69) => ({ ms, notes: [n] });
  const r = assess(a, [hit(90), hit(610), hit(760), hit(1600, 70)], 100, 500);
  expect(r).toMatchObject({
    correct: 2,
    missed: 1,
    extra: 1,
    wrong: 1,
    offsets: [-10, 10, null, 0],
    bias: 0,
  });
  expect(accurate(r, 500)).toBe(false);
  expect(assess(a, [], 0, 500).uncertain).toBe(true);
  expect(
    accurate(
      assess(a, [hit(50), hit(550), hit(1050), hit(1550)], 50, 500),
      500,
    ),
  ).toBe(true);
  expect(reliable(a, 150)).toBe(false);
});
it("matches a simultaneous chord without imposing attack order", () => {
  const a = timeline(get("spark"), 60, 2).events.slice(0, 1);
  expect(
    assess(a, [{ ms: 30, notes: [64, 60, 48] }], 30, 500).chordsRight,
  ).toBe(1);
  expect(assess(a, [{ ms: 30, notes: [64, 60] }], 30, 500).chordsRight).toBe(0);
  expect(reliable(timeline(get("nodes"), 50, 2).events, 600)).toBe(false);
});
it("increments after clean repetitions only, caps, backs off and preserves uncertainty", () => {
  const s = { round: 0, bpm: 60, wins: 0, errors: 0 };
  const a = advance(s, "clean", "Ladder", 62, 5, 2);
  expect(a.bpm).toBe(60);
  expect(advance(a, "uncertain", "Ladder", 62, 5, 2)).toEqual(a);
  expect(advance(a, "clean", "Ladder", 62, 5, 2).bpm).toBe(62);
  expect(advance(a, "clean", "Manual", 62, 5, 2).bpm).toBe(60);
  const b = advance(a, "uneven", "Ladder", 62, 5, 2);
  expect(advance(b, "uneven", "Ladder", 62, 5, 2).bpm).toBe(55);
});
it("persists grades apart from theory and excludes assisted, partial and tense records", () => {
  const base: Take = {
    id: "tap",
    group: 6,
    bpm: 70,
    nps: 2,
    grade: "clean",
    division: 2,
    ms: 1000,
    full: true,
    shift: 0,
    first: 0,
    last: 1,
    session: "test",
  };
  const rows: Entry[] = [
    base,
    { ...base, grade: "audio" as const, bpm: 150 },
    { ...base, grade: "tense" as const, bpm: 180 },
    { ...base, full: false, bpm: 160 },
  ].map((value, i) => ({
    id: String(i),
    at: i,
    data: { type: "technique", value },
  }));
  const a = takes(JSON.parse(JSON.stringify(rows)));
  expect(best(a)).toBe(70);
  expect(complete(a, "tap")).toBe(false);
  expect(complete([...a, base, base], "tap")).toBe(true);
  expect(history(rows)).toHaveLength(0);
  expect(earHistory(rows)).toHaveLength(0);
  const ids = routine(lessons, a, 3, 7, "Speed");
  expect(ids).toHaveLength(7);
  expect(get(ids[4]).group).toBe(7);
});
it("reads authorized MusicXML chords and rests at written offsets", () => {
  vi.stubGlobal("DOMParser", new JSDOM().window.DOMParser);
  const xml =
    "<score-partwise><part><measure><attributes><divisions>2</divisions><time><beats>2</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration></note><note><chord/><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration></note><note><rest/><duration>2</duration></note></measure></part></score-partwise>";
  const p = passage(musicXml(xml)[0], 1, 1, "local", 3);
  expect(p.bars[0][0].notes.map((n) => n.midi)).toEqual([60, 64]);
  expect(p.bars[0][1].kind).toBe("rest");
  expect(() =>
    passage(
      musicXml(xml.replace("2</duration>", "1</duration>"))[0],
      1,
      1,
      "bad",
      1,
    ),
  ).toThrow();
  vi.unstubAllGlobals();
});
it("adapts alphaTab's low-string-first numbering and quarter ticks", () => {
  const [part] = fromAlpha({
    title: "Fixture",
    tempo: 88,
    masterBars: [{ timeSignatureNumerator: 1, timeSignatureDenominator: 4 }],
    tracks: [
      {
        name: "Track",
        staves: [
          {
            capo: 0,
            tuning: [64, 59, 55, 50, 45, 40],
            bars: [
              {
                voices: [
                  {
                    isEmpty: false,
                    beats: [
                      {
                        displayDuration: 960,
                        notes: [{ string: 1, fret: 3, isDead: false }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });
  expect(passage(part, 1, 1, "fixture", 0).bars[0][0].notes[0]).toMatchObject({
    s: 6,
    f: 3,
    midi: 43,
  });
});
it("generates coherent ear challenges with one option per answer or a complete performance target", () => {
  for (let unit = 0; unit < course.length; unit++)
    for (const level of [1, 2, 3])
      for (const reproduce of [false, true])
        for (const seed of [0, 72351, 1234567, 817263]) {
          const q = challenge(unit, level, seed, reproduce);
          expect(
            q.example.every(
              (s) => s.notes.every(Number.isFinite) && s.beats > 0,
            ),
          ).toBe(true);
          if (q.kind === "identify") {
            expect(q.options.filter((x) => x === q.correct)).toHaveLength(1);
            expect(q.options.length).toBeGreaterThan(1);
          } else if (q.kind === "play")
            expect(q.answer.length).toBeGreaterThan(0);
          else expect(q.rhythm[0]).toBe(0);
        }
  expect(credit([60, 64], [60, 63])).toBe(0.5);
  expect(credit([60], [60, 60])).toBe(0.5);
  expect(recall([]).mastered).toBe(false);
});
function question(id: string, seed = 0) {
  const l = courses.flatMap((x) => x.lessons).find((x) => x.id === id)!;
  return generate(l.kind, { ...defaults, ...l.config }, tunings.Standard, seed);
}
it("checks independently derived CAGED intersections and rejects unrelated roots", () => {
  const expected = [["5-3"], ["3-5"], ["6-8", "1-8"], ["4-10"], ["2-13"]];
  for (let i = 0; i < 5; i++) {
    const q = question("links", i);
    expect(check(q, [], 0, expected[i])).toBe("Correct");
    expect(check(q, [], 0, [...expected[i], "5-15"])).not.toBe("Correct");
  }
});
it("accepts creative alternatives without allowing arbitrary phrases", () => {
  const motif = question("motif");
  expect(check(motif, [50])).toBe("Correct");
  expect(check(motif, [48])).not.toBe("Correct");
  const a = question("arrange");
  expect(check(a, [52], 1)).toBe("Correct");
  expect(check(a, [55], 1)).toBe("Correct");
  expect(check(a, [54], 1)).not.toBe("Correct");
});
it("requires the actual voice and appropriate altered resolution", () => {
  expect(check(question("inside"), [53, 59], 1)).toBe("Correct");
  expect(check(question("inside"), [53, 71], 1)).not.toBe("Correct");
  expect(check(question("counter"), [50, 65], 1)).toBe("Correct");
  expect(check(question("counter"), [50, 69], 1)).not.toBe("Correct");
  expect(check(question("alter"), [56])).toBe("Correct");
  expect(check(question("secondary"), [57, 61, 64, 67])).toBe("Correct");
  expect(check(question("secondary"), [57, 60, 64, 67])).not.toBe("Correct");
  expect(check(question("upper"), [48, 52, 58, 69])).toBe("Correct");
});
it("does not offer enharmonically ambiguous alternatives or aliases", () => {
  for (const id of ["stretch", "accidentals", "center", "steps"])
    for (let i = 0; i < 12; i++) {
      const q = question(id, i);
      expect(q.options.filter((x) => x === q.answer)).toHaveLength(1);
    }
  expect(question("stretch", 0).answer).toBe("F♯");
  expect(question("stretch", 1).answer).toBe("A♭");
  for (const scale of ["Ionian", "Aeolian", "Natural minor", "Major"]) {
    const q = generate(
      "Name the scale",
      { ...defaults, scale },
      tunings.Standard,
      771,
    );
    expect(q.options.includes("Ionian") && q.options.includes("Major")).toBe(
      false,
    );
    expect(
      q.options.includes("Aeolian") && q.options.includes("Natural minor"),
    ).toBe(false);
  }
});
it("voices every distractor against the same reference for musical feedback", () => {
  for (let unit = 0; unit < course.length; unit++)
    for (const level of [1, 2, 3]) {
      const q = challenge(unit, level, 54563);
      q.options.forEach((value, i) => {
        const alt = challenge(unit, level, 54563, false, i);
        expect(alt.root).toBe(q.root);
        expect(alt.correct).toBe(value);
        if (value !== q.correct) expect(alt.example).not.toEqual(q.example);
      });
    }
});
it("targets the Dorian sixth, Lydian fourth and Locrian fifth rather than the closing root", () => {
  for (const [index, semitones] of [
    [2, 9],
    [4, 6],
    [6, 6],
  ]) {
    const q = challenge(5, 3, 200, true, index);
    expect(q.answer).toEqual([q.root + semitones]);
    expect(q.example.at(-2)?.notes).toEqual(q.answer);
  }
});
it("rejects fractional bar indices and invalid tempi", () => {
  expect(() => timeline(lessons[0], 60, lessons[0].sub, 0.5)).toThrow();
  expect(() => timeline(lessons[0], NaN, lessons[0].sub)).toThrow();
});

it("keeps all guided examples separate from graded prompts", () => {
  course.forEach((_, i) => {
    const [text, sound] = demonstration(i);
    expect(text.length).toBeGreaterThan(30);
    expect(sound.length).toBeGreaterThan(1);
    expect(sound).not.toEqual(challenge(i, 1, 123).example);
  });
});
it("requires a fresh streak across days for retained listening skills", () => {
  const mark = {
    unit: 2,
    seed: 1,
    level: 1,
    method: "recognition" as const,
    score: 1,
    ms: 1000,
    label: "Perfect 5th",
    reproduce: false,
    at: 1,
  };
  const row = Array(4).fill(mark);
  expect(recall(row).mastered).toBe(false);
  expect(recall([...row, { ...mark, at: 86400001 }]).mastered).toBe(true);
  expect(recall([...row, { ...mark, score: 0, at: 100 }]).due).toBeCloseTo(
    600100,
  );
});

it("does not grant retention from a successful day before a lapse", () => {
  const good = {
    unit: 2,
    seed: 1,
    level: 1,
    method: "recognition" as const,
    score: 1,
    ms: 1000,
    label: "Perfect 5th",
    reproduce: false,
    at: 1,
  };
  const row = [
    good,
    { ...good, score: 0, at: 2 },
    ...Array(4).fill({ ...good, at: 86400001 }),
  ];
  expect(recall(row).mastered).toBe(false);
});

it("imports a whole alphaTab track with grace beats, rests and simultaneous voices", () => {
  const bass = { string: 1, fret: 0, isDead: false },
    top = { string: 6, fret: 3, isDead: false };
  const voices = [
    { isEmpty: false, beats: [{ displayDuration: 3840, notes: [bass] }] },
    {
      isEmpty: false,
      beats: [
        { displayDuration: 0, notes: [top] },
        { displayDuration: 120, graceType: 1, notes: [top] },
        { displayDuration: 960, notes: [top] },
        { displayDuration: 960, notes: [] },
        { displayDuration: 1920, notes: [{ ...top, fret: 5 }] },
      ],
    },
  ];
  const [p] = fromAlpha({
    title: "Study",
    tempo: 60,
    masterBars: Array.from({ length: 128 }, () => ({
      timeSignatureNumerator: 4,
      timeSignatureDenominator: 4,
    })),
    tracks: [
      {
        name: "Guitar",
        staves: [
          {
            capo: 0,
            tuning: [64, 59, 55, 50, 45, 40],
            bars: Array.from({ length: 128 }, (_, i) => ({
              voices: i === 9 ? [] : voices,
            })),
          },
        ],
      },
    ],
  });
  const s = passage(p, 1, 128, "long", 0);
  expect(s.bars[0][0].ornaments?.[0].steps.map((x) => x.placement)).toEqual([
    "before",
    "on",
  ]);
  const voicesAtStart = timeline(s, 60, s.sub).events.slice(0, 4);
  expect(
    voicesAtStart.map((t) => [t.ms, t.grace, t.event.notes[0].midi]),
  ).toEqual([
    [-90, "before", 67],
    [0, "on", 67],
    [0, undefined, 40],
    [90, undefined, 67],
  ]);
  expect(s.bars[0][0].notes.map((n) => n.midi)).toEqual([40, 67]);
  expect(s.bars[0][0].notes[0].hold).toBe(4);
  expect(s.bars[9][0].kind).toBe("rest");
  expect(timeline(s, 60, s.sub).duration).toBe(512000);
  expect(timeline(s, 60, s.sub, 100, 119).duration).toBe(80000);
  expect(passage(p, 12, 120, "partial", 0).source?.first).toBe(12);
});
it("collapses duplicate notes and revoices playable overlaps without changing pitch", () => {
  const notes = [7, 7, 0].map((fret) => ({ string: 1, fret, isDead: false }));
  const [p] = fromAlpha({
    title: "Study",
    tempo: 60,
    masterBars: [{ timeSignatureNumerator: 4, timeSignatureDenominator: 4 }],
    tracks: [
      {
        name: "Guitar",
        staves: [
          {
            capo: 0,
            tuning: [64, 59, 55, 50, 45, 40],
            bars: [
              {
                voices: [
                  { isEmpty: false, beats: [{ displayDuration: 3840, notes }] },
                ],
              },
            ],
          },
        ],
      },
    ],
  });
  const s = passage(p, 1, 1, "chord", 0);
  expect(s.bars[0][0].notes.map((n) => [n.s, n.midi])).toEqual([
    [5, 47],
    [6, 40],
  ]);
  expect(s.source?.warnings[0]).toContain("revoiced");
});
it("aligns MusicXML voices across a pickup and changing meter", () => {
  vi.stubGlobal("DOMParser", new JSDOM().window.DOMParser);
  const note = (step: string, n: number) =>
    "<note><pitch><step>" +
    step +
    "</step><octave>4</octave></pitch><duration>" +
    n +
    "</duration></note>";
  const xml =
    "<score-partwise><part><measure>" +
    note("C", 1) +
    "</measure><measure><attributes><time><beats>3</beats><beat-type>4</beat-type></time></attributes>" +
    note("C", 3) +
    "<backup><duration>3</duration></backup>" +
    note("E", 1) +
    note("G", 2) +
    "</measure><measure><attributes><time><beats>5</beats><beat-type>8</beat-type></time><divisions>2</divisions></attributes>" +
    note("A", 5) +
    "</measure></part></score-partwise>";
  const s = passage(musicXml(xml)[0], 1, 3, "pickup", 0);
  const plan = timeline(s, 60, s.sub);
  expect(plan.events.map((e) => e.ms)).toEqual([0, 1000, 2000, 4000]);
  expect(plan.duration).toBe(6500);
  expect(plan.events[1].event.notes.map((n) => n.midi)).toEqual([60, 64]);
  expect(timeline(s, 60, s.sub, 1, 2).duration).toBe(5500);
  vi.unstubAllGlobals();
});
it("isolates impossible string collisions and only replaces them with explicit consent", () => {
  const base = {
    displayDuration: 3840,
    notes: [{ string: 1, fret: 0, isDead: false }],
  };
  const [p] = fromAlpha({
    title: "Study",
    tempo: 60,
    masterBars: Array(3).fill({
      timeSignatureNumerator: 4,
      timeSignatureDenominator: 4,
    }),
    tracks: [
      {
        name: "Guitar",
        staves: [
          {
            capo: 0,
            tuning: [64, 59, 55, 50, 45, 40],
            bars: [
              base,
              {
                ...base,
                notes: [...base.notes, { string: 1, fret: 2, isDead: false }],
              },
              base,
            ].map((beat) => ({ voices: [{ isEmpty: false, beats: [beat] }] })),
          },
        ],
      },
    ],
  });
  expect(() => passage(p, 1, 3, "problem", 0)).toThrow(
    /Measure 2.*Conflicting/,
  );
  const s = passage(p, 1, 3, "rest", 0, true);
  expect(s.bars[1][0].kind).toBe("rest");
  expect(timeline(s, 60, s.sub).duration).toBe(12000);
  expect(s.source?.warnings[0]).toContain("M2");
  expect(() => passage(p, 1, 3, "problem", 0)).toThrow();
});

function ornamentStudy() {
  const note = (step: string, tag = "") =>
    "<note>" +
    tag +
    "<pitch><step>" +
    step +
    "</step><octave>4</octave></pitch>" +
    (tag.includes("grace") ? "" : "<duration>1</duration>") +
    "</note>";
  vi.stubGlobal("DOMParser", new JSDOM().window.DOMParser);
  try {
    const xml =
      "<score-partwise><part><measure><attributes><time><beats>2</beats><beat-type>4</beat-type></time></attributes>" +
      note("D", '<grace steal-time-previous="10"/>') +
      note("E") +
      note("F", '<grace steal-time-following="20"/>') +
      note("G") +
      "</measure><measure>" +
      note("A", '<grace slash="yes"/>') +
      note("G") +
      note("E") +
      "</measure></part></score-partwise>";
    return passage(musicXml(xml)[0], 1, 2, "clip-grace", 0);
  } finally {
    vi.unstubAllGlobals();
  }
}
it("keeps written bar lengths while borrowing from either side of the beat", () => {
  const study = ornamentStudy();
  expect(study.bars.map((b) => b.map((x) => x.duration))).toEqual([
    [1, 1],
    [1, 1],
  ]);
  const plan = timeline(JSON.parse(JSON.stringify(study)), 60, 1);
  expect(
    plan.events.map((t) => [t.grace ?? "main", t.ms, t.event.notes[0].midi]),
  ).toEqual([
    ["before", -100, 62],
    ["main", 0, 64],
    ["on", 1000, 65],
    ["main", 1200, 67],
    ["before", 1910, 69],
    ["main", 2000, 67],
    ["main", 3000, 64],
  ]);
  expect(plan.events[3].length).toBe(800);
  expect(plan.duration).toBe(4000);
  const fast = timeline(study, 120, 1);
  expect(fast.events[0].ms).toBe(-50);
  expect(fast.events[3].ms).toBe(600);
  expect(fast.duration).toBe(2000);
});
it("preserves pickups on each loop and excludes a grace belonging beyond a burst", () => {
  const study = ornamentStudy(),
    plan = timeline(study, 60, 1, 1, 1);
  expect(cyclesOf(plan.events, plan.duration, 2).map((t) => t.ms)).toEqual([
    -90, 0, 1000, 1910, 2000, 3000,
  ]);
  const burst = cyclesOf(timeline(study, 60, 1).events, 2000, 1);
  expect(burst.map((t) => t.ms)).toEqual([-100, 0, 1000, 1200]);
});
it("credits recognized grace notes separately, still requiring the principal and rejecting stray pitches", () => {
  const { events, step } = timeline(ornamentStudy(), 60, 1);
  const hits = events.map((e) => ({
    ms: e.ms + 80,
    notes: e.event.notes.map((n) => n.midi),
  }));
  const main = hits.filter((_, i) => !events[i].grace);
  expect(assess(events, hits, 80, step)).toMatchObject({
    graceHeard: 3,
    graceTotal: 3,
    correct: 4,
    extra: 0,
    expected: 4,
    bias: 0,
  });
  expect(assess(events, main, 80, step)).toMatchObject({
    graceHeard: 0,
    correct: 4,
    extra: 0,
    missed: 0,
    offsets: [0, 0, 0, 0],
  });
  expect(
    assess(
      events,
      hits.filter((_, i) => i !== 1),
      80,
      step,
    ),
  ).toMatchObject({ graceHeard: 3, correct: 3, missed: 1 });
  expect(
    assess(events, [{ ...hits[0], notes: [63] }, ...main], 80, step),
  ).toMatchObject({ graceHeard: 0, correct: 4, extra: 1 });
});
it("retains a grace chord across a MusicXML barline, including source string assignments", () => {
  vi.stubGlobal("DOMParser", new JSDOM().window.DOMParser);
  try {
    const xml =
      '<score-partwise><part><measure><note><rest/><duration>4</duration></note><note><grace slash="no"/><notations><technical><string>3</string><fret>7</fret></technical></notations></note><note><grace/><chord/><notations><technical><string>2</string><fret>5</fret></technical></notations></note></measure><measure><note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration></note></measure></part></score-partwise>';
    const plan = timeline(
      passage(musicXml(xml)[0], 2, 2, "clip-chord", 2),
      60,
      1,
    );
    expect(plan.events[0].grace).toBe("on");
    expect(plan.events[0].event.notes.map((n) => [n.s, n.f, n.midi])).toEqual([
      [3, 7, 62],
      [2, 5, 64],
    ]);
    expect(plan.events[1].ms).toBe(90);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("maps alphaTab before-beat groups in order and carries them into the next measure of that voice", () => {
  const beat = (fret: number, graceType = 0) => ({
    displayDuration: graceType ? 120 : 960,
    graceType,
    notes: [{ string: 6, fret, isDead: false }],
  });
  const [p] = fromAlpha({
    title: "Pickup",
    tempo: 60,
    masterBars: Array(2).fill({
      timeSignatureNumerator: 1,
      timeSignatureDenominator: 4,
    }),
    tracks: [
      {
        name: "Guitar",
        staves: [
          {
            capo: 0,
            tuning: [64, 59, 55, 50, 45, 40],
            bars: [[beat(0), beat(1, 2), beat(2, 2)], [beat(3)]].map(
              (beats) => ({ voices: [{ isEmpty: false, beats }] }),
            ),
          },
        ],
      },
    ],
  });
  const s = passage(p, 1, 2, "clip-gp", 0);
  const plan = timeline(s, 60, 1);
  expect(plan.events.map((t) => [t.ms, t.event.notes[0].f])).toEqual([
    [0, 0],
    [820, 1],
    [910, 2],
    [1000, 3],
  ]);
  expect(plan.duration).toBe(2000);
  expect(timeline(s, 60, 1, 1, 1).events.map((t) => t.ms)).toEqual([
    -180, -90, 0,
  ]);
});
