import type { EarRecord } from "./ear/course";
import type { Take, Collection } from "./technique/training";
import { defaults, type Kind, type Config } from "./exercises";
import { tunings } from "./theory";
export const settings = {
  tuning: "Standard",
  custom: tunings.Standard,
  frets: 24,
  left: false,
  light: false,
  bpm: 90,
  volume: 40,
  device: "",
  channel: 0,
  threshold: 0.007,
  tolerance: 40,
  settle: 3,
};
export type Settings = typeof settings;
export type Attempt = {
  kind: Kind;
  concept: string;
  lesson: string;
  session: string;
  ok: boolean;
  ms: number;
  source: "touch" | "audio";
  positions: string[];
  seed: number;
  config: Config;
};
export type Entry = {
  id: string;
  at: number;
  data:
    | { type: "ear"; value: EarRecord }
    | { type: "technique"; value: Take }
    | { type: "routine"; value: Collection }
    | { type: "attempt"; value: Attempt }
    | { type: "settings"; value: Settings }
    | {
        type: "save";
        value: {
          name: string;
          config: Config;
          kind: Kind;
          song: number[][];
          tool: string;
        };
      };
};
export function history(rows: Entry[]) {
  return rows.flatMap((e) =>
    e.data.type === "attempt" ? [{ ...e.data.value, at: e.at }] : [],
  );
}
export type Past = ReturnType<typeof history>;
export function stats(a: Past) {
  let streak = 0,
    days = 0,
    due = 0,
    wins = 0;
  for (const x of a) {
    if (x.ok) {
      wins++;
      streak++;
      days = streak === 1 ? 1 : Math.min(90, Math.round(days * 2.2));
    } else {
      streak = 0;
      days = 10 / 1440;
    }
    due = x.at + days * 86400000;
  }
  const rate = wins / (a.length || 1);
  return {
    rate,
    due,
    streak,
    level: streak >= 5 ? 3 : streak >= 2 ? 2 : 1,
    mastered:
      streak >= 3 &&
      rate >= 0.8 &&
      new Set(a.filter((x) => x.ok).map((x) => Math.floor(x.at / 86400000)))
        .size >= 2,
  };
}
export function review(a: Past, now = Date.now()) {
  return Array.from(new Set(a.map((x) => x.concept)))
    .map((id) => {
      const b = a.filter((x) => x.concept === id),
        s = stats(b);
      return {
        ...s,
        last: b.at(-1)!,
        priority: (s.due <= now ? 2 : 0) + 1 - s.rate + 1 / (1 + s.streak),
      };
    })
    .sort((x, y) => y.priority - x.priority);
}
export const completed = (a: Past, id: string) =>
  a.filter((x) => x.lesson === id && x.ok).length >= 3;
export const initial = { ...defaults };
