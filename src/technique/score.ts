import { ornamentTimeline } from "./ornaments";
import { tunings } from "../theory";
export const hands = [
  "?",
  "D",
  "U",
  "p",
  "i",
  "m",
  "a",
  "h",
  "r",
  "s",
  "T",
  "M",
  "v",
  "^",
  "X",
  "A",
  "K",
  "B",
  "R",
  "V",
  "N",
  "P",
  "G",
  "F",
] as const;
export type Hand = (typeof hands)[number];
export const gestures: Record<Hand, string> = {
  "?": "source fingering unspecified",
  D: "pick down",
  U: "pick up",
  p: "thumb",
  i: "index",
  m: "middle",
  a: "ring",
  h: "hammer",
  r: "pull off",
  s: "slide",
  T: "index tap",
  M: "middle tap",
  v: "thumb down",
  "^": "thumb up",
  X: "muted stroke",
  A: "artificial harmonic",
  K: "tapped harmonic",
  B: "whole bend",
  R: "pre-bend release",
  V: "vibrato",
  N: "natural harmonic",
  P: "pinch harmonic",
  G: "ghost stroke",
  F: "hammer from silence",
};
export type Position = {
  hold?: number;
  s: number;
  f: number;
  finger: number;
  hand: Hand;
  midi: number;
};
export type Grace<T = Position> = {
  placement: "before" | "on";
  fraction?: number;
  notes: T[];
};
export type Event = {
  ornaments?: { strings: number[]; steps: Grace[] }[];
  notes: Position[];
  duration: number;
  accent: boolean;
  art: "short" | "ring" | "normal";
  kind: "rest" | "strike" | "mute" | "body";
};
export type Study = {
  source?: {
    first: number;
    pulse: number;
    meters: [number, number][];
    warnings: string[];
  };
  id: string;
  group: number;
  title: string;
  level: number;
  skill: string;
  requires: string;
  why: string;
  mistake: string;
  clean: string;
  easy: string;
  hard: string;
  apply: string;
  bpm: number;
  meter: [number, number];
  sub: number;
  divisions: number[];
  tags: string[];
  tuning: "Standard";
  bars: Event[][];
  shifts: number[];
};
// A token is string, fret, fretting finger, then action. + means simultaneous.
// Prefix > accents, suffix ! shortens, ~ sustains. :n gives duration in grid units.
function parse(token: string): Event {
  const m = /^(>?)([^:!~]+)([!~]?)(?::([0-9]+))?$/.exec(token);
  if (!m) throw Error(token);
  const [, accent, body, art, d] = m;
  const notes =
    body === "-" || body === "x"
      ? []
      : body.split("+").map((code) => {
          const parts = /^([1-6])(\d{1,2})([0-4])(.?)$/.exec(code);
          if (!parts) throw Error(code);
          const [, string, fret, left, h] = parts;
          const s = +string,
            f = +fret,
            finger = +left,
            hand = h as Hand;
          if (
            !hands.includes(hand) ||
            f > 24 ||
            (!f && finger) ||
            (!finger && f && !["T", "M", "r"].includes(h))
          )
            throw Error(code);
          const harmonic =
            h === "N"
              ? ({ 12: 12, 7: 19, 5: 24 } as Record<number, number>)[f]
              : undefined;
          if (h === "N" && !harmonic) throw Error(code);
          const midi =
            tunings.Standard[6 - s] +
            (harmonic ?? f + ("AK".includes(h) ? 12 : h === "B" ? 2 : 0));
          return { s, f, finger, hand, midi };
        });
  if (new Set(notes.map((x) => x.s)).size !== notes.length)
    throw Error("Duplicate string " + token);
  return {
    notes,
    duration: Number(d || 1),
    accent: !!accent,
    art: art === "!" ? "short" : art === "~" ? "ring" : "normal",
    kind:
      body === "-"
        ? "rest"
        : body === "x"
          ? "body"
          : notes.some((x) => "XG".includes(x.hand))
            ? "mute"
            : "strike",
  };
}
export function measures(text: string, beats: number, sub: number) {
  const bars = text.split("|").map((bar) => bar.trim().split(/\s+/).map(parse));
  for (const bar of bars) {
    if (
      bar.some((x) => x.duration < 1) ||
      bar.reduce((a, x) => a + x.duration, 0) !== beats * sub
    )
      throw Error("Incomplete bar " + text);
    for (const e of bar) {
      const frets = e.notes.filter((n) => n.finger && n.f).map((n) => n.f);
      if (Math.max(...frets) - Math.min(...frets) > 4)
        throw Error("Excessive span");
      for (const n of e.notes)
        if (
          e.notes.some(
            (b) => b !== n && b.finger && b.finger === n.finger && b.f !== n.f,
          )
        )
          throw Error("Finger conflict " + text);
    }
  }
  return bars;
}
export function variation(study: Study, shift: number) {
  if (!study.shifts.includes(shift)) throw Error("Unavailable hand position");
  return study.bars.map((bar) =>
    bar.map((e) => ({
      ...e,
      notes: e.notes.map((n) => ({
        ...n,
        f: n.f + shift,
        midi: n.midi + shift,
      })),
    })),
  );
}
export type Timed = {
  grace?: "before" | "on";
  anchor?: number;
  event: Event;
  bar: number;
  unit: number;
  ms: number;
  length: number;
};
export function timeline(
  study: Study,
  bpm: number,
  division: number,
  first = 0,
  last = study.bars.length - 1,
  shift = 0,
) {
  if (
    !Number.isFinite(bpm) ||
    !Number.isInteger(first) ||
    !Number.isInteger(last) ||
    !study.divisions.includes(division) ||
    bpm < 30 ||
    bpm > 240 ||
    first < 0 ||
    last < first ||
    last >= study.bars.length
  )
    throw Error("Invalid loop");
  const bars = shift === 0 ? study.bars : variation(study, shift);
  const step = 60000 / bpm / division;
  let units = 0;
  const events: Timed[] = [];
  for (let bar = first; bar <= last; bar++) {
    let unit = 0;
    for (const event of bars[bar]) {
      events.push({
        event,
        bar,
        unit,
        ms: (units + unit) * step,
        length: event.duration * step,
      });
      unit += event.duration;
    }
    units += unit;
  }
  const duration = units * step;
  const performed = ornamentTimeline(events, 60000 / bpm, step);
  const notes = performed.reduce(
    (a, x) => a + (x.event.kind === "strike" ? x.event.notes.length : 0),
    0,
  );
  return {
    events: performed,
    duration,
    step,
    nps: (notes * 1000) / duration,
    beat: 60000 / bpm,
  };
}
