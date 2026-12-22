import { it, expect } from "vitest";
import { AttackTracker, hopSize } from "../src/attack-tracker";
import { hz } from "../src/theory";
import { lessons } from "../src/technique/library";
import { timeline } from "../src/technique/score";
import {
  records,
  week,
  separated,
  timeOnly,
  type Take,
} from "../src/technique/training";
it.each([16000, 44100, 48000, 96000])(
  "dates clean repeated attacks from sample time at %i Hz",
  (rate) => {
    const seq = [40, 40, 52, 55, 59, 64, 76, 88];
    const tracker = new AttackTracker(rate),
      hop = hopSize(rate);
    const hits: number[] = [],
      at: number[] = [];
    for (let i = 0; i < rate * 1.1; i += hop) {
      const block = Float32Array.from({ length: hop }, (_, j) => {
        const t = (i + j) / rate,
          which = Math.floor(t * 8);
        return t % 0.125 < 0.105 && which < 8
          ? 0.23 * Math.sin(t * 2 * Math.PI * hz(seq[which]))
          : 0;
      });
      const r = tracker.push(block, (1000 * (i + hop)) / rate, 0.007);
      if (r.hit !== undefined) {
        hits.push(r.tones[0].m);
        at.push(r.hit);
      }
    }
    expect(hits).toEqual(seq);
    expect(at.every((x, i) => Math.abs(x - i * 125) < 15)).toBe(true);
  },
);
it("rejects silence, clipped samples and very quiet transients", () => {
  const a = new AttackTracker(48000);
  for (let i = 0; i < 40; i++)
    expect(
      a.push(new Float32Array(256).fill(i % 2 ? 1 : 0.001), i * 5, 0.007).hit,
    ).toBeUndefined();
});
it("isolates transition boundaries and limits automated ratings", () => {
  const l = lessons[0],
    p = timeline(l, 120, 4, 0, 0, 0, 2, 4);
  expect(p.events).toHaveLength(3);
  expect(p.duration).toBe(375);
  expect(separated(p.events, 125)).toBe(true);
  expect(separated(p.events, 124)).toBe(false);
  expect(() => timeline(l, 120, 4, 0, 0, 0, 4, 3)).toThrow();
  const r = timeOnly(
    p.events,
    p.events.map((e) => ({ ms: e.ms + 40, notes: [] })),
    40,
    p.step,
  );
  expect(r).toMatchObject({ timingOnly: true, correct: 3, jitter: 0 });
});
it("separates speed records and reports recurring problems", () => {
  const t: Take = {
    id: "test",
    session: "a",
    bpm: 90,
    ms: 31000,
    grade: "clean",
    full: true,
    group: 0,
    shift: 0,
    division: 4,
    nps: 6,
    first: 0,
    last: 0,
  };
  const rows: Take[] = [
    t,
    { ...t, ms: 3000, bpm: 120 },
    { ...t, mode: "Burst", full: false, bpm: 180 },
    { ...t, grade: "audio", bpm: 135 },
  ];
  expect(records(rows)).toEqual({
    sustained: 90,
    peak: 120,
    burst: 180,
    audio: 135,
  });
  const data = week(
    [1, 2].map((at) => ({ ...t, grade: "uneven" as const, at })),
    100,
  );
  expect(data.trouble?.[1]).toBe(2);
});
it("checks directed legato, same-finger slides and independent study content", () => {
  const seen = new Set<string>();
  for (const s of lessons) {
    const signature = JSON.stringify(s.bars);
    expect(seen.has(signature), s.id).toBe(false);
    seen.add(signature);
    for (const bar of s.bars)
      for (const [i, e] of bar.entries())
        for (const n of e.notes) {
          if (!["h", "r", "s"].includes(n.hand)) continue;
          const prior = bar[i - 1]?.notes.find((p) => p.s === n.s);
          expect(prior, s.id).toBeDefined();
          if (n.hand === "h") expect(n.f, s.id).toBeGreaterThan(prior!.f);
          if (n.hand === "r") expect(n.f, s.id).toBeLessThan(prior!.f);
          if (n.hand === "s") expect(n.finger, s.id).toEqual(prior!.finger);
        }
  }
});
it("checks a sweep and two upper voices independently in concert pitch", () => {
  const study = (id: string) =>
    lessons.find((x) => x.id === "work-" + id + "-0")!;
  expect(study("pivot").bars[0].map((e) => e.notes[0].midi)).toEqual([
    59, 62, 67, 71,
  ]);
  expect(
    study("invert").bars.map((b) => b[0].notes.map((n) => n.midi)),
  ).toEqual([
    [60, 64, 69],
    [62, 65, 69],
  ]);
  expect(study("color").bars[0][0].notes.map((n) => n.midi)).toEqual([
    48, 62, 64,
  ]);
});

import { fromAlpha, musicXml, passage } from "../src/repertoire/import";
// @ts-ignore local DOM harness
import { JSDOM } from "jsdom";
import { vi } from "vitest";
it("sustains the bass through a tempo change but attacks a fresh loop entry", () => {
  vi.stubGlobal("DOMParser", new JSDOM().window.DOMParser);
  try {
    const tunings = ["D2", "A2", "D3", "G3", "B3", "E4"]
      .map(
        ([n, o], i) =>
          `<staff-tuning line="${i + 1}"><tuning-step>${n}</tuning-step><tuning-octave>${o}</tuning-octave></staff-tuning>`,
      )
      .join("");
    const bars = [60, 120]
      .map(
        (tempo, i) =>
          `<measure>${i ? "" : `<attributes><time><beats>1</beats><beat-type>4</beat-type></time><staff-details>${tunings}<capo>2</capo></staff-details></attributes>`}<sound tempo="${tempo}"/><note><duration>1</duration><tie type="${i ? "stop" : "start"}"/><notations><technical><string>6</string><fret>0</fret></technical></notations></note></measure>`,
      )
      .join("");
    const part = musicXml(
      "<score-partwise><part>" + bars + "</part></score-partwise>",
    )[0];
    const clip = passage(part, 1, 2, "clip-drop", 1);
    const a = timeline(clip, 60, 1);
    expect(a.duration).toBe(1500);
    expect(a.events[0].event.notes[0]).toMatchObject({
      midi: 40,
      gateMs: 1500,
    });
    expect(a.events[1].event.notes[0].continued).toBe(true);
    expect(
      timeline(clip, 60, 1, 1).events[0].event.notes[0].continued,
    ).toBeUndefined();
    expect(clip.bars[0][0].notes[0].gateMs).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});
it.each([7, 8])(
  "retains %i-string positions, marks and numbered endings",
  (count) => {
    const tuning = [64, 59, 55, 50, 45, 40, 35, 30].slice(0, count);
    const part = fromAlpha({
      title: "test",
      tempo: 90,
      masterBars: [0, 1, 2].map((i) => ({
        timeSignatureNumerator: 1,
        timeSignatureDenominator: 4,
        isRepeatStart: i === 0,
        repeatCount: i === 1 ? 2 : 0,
        alternateEndings: i,
      })),
      tracks: [
        {
          name: "gtr",
          staves: [
            {
              tuning,
              capo: 1,
              bars: [0, 1, 2].map((fret) => ({
                voices: [
                  {
                    isEmpty: false,
                    beats: [
                      {
                        displayDuration: 960,
                        notes: [
                          { string: 1, fret, isDead: false, isPalmMute: true },
                        ],
                      },
                    ],
                  },
                ],
              })),
            },
          ],
        },
      ],
    })[0];
    const clip = passage(part, 1, 3, "clip-wide", 1, false, true);
    expect(clip.source?.numbers).toEqual([1, 2, 1, 3]);
    expect(clip.bars[0][0].notes[0]).toMatchObject({
      s: count,
      midi: count === 7 ? 36 : 31,
      marks: ["PM"],
    });
    expect(() => passage(part, 1, 1, "clip", 1, false, true)).toThrow(
      /complete repeat/,
    );
    expect(passage(part, 1, 3, "clip", 1).bars.length).toBe(3);
  },
);
