import { useData, prefs } from "./store";
import { tunings, note } from "./theory";
import { type Config } from "./exercises";
import { ArrowLeft, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { play } from "./audio";
export function useProfile() {
  const data = useData(),
    s = prefs(data.rows),
    t = tunings[s.tuning] || s.custom;
  return { ...data, s, t };
}
export function Select<T extends string | number>({
  name,
  values,
  value,
  set,
  labels,
}: {
  name: string;
  values: readonly T[];
  value: T;
  set: (x: T) => void;
  labels?: string[];
}) {
  return (
    <label>
      {name}
      <select
        value={value}
        onChange={(e) => set(values[e.target.selectedIndex])}
      >
        {values.map((v, i) => (
          <option key={v} value={v}>
            {labels?.[i] ?? v}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Range({
  name,
  value,
  min,
  max,
  set,
  step = 1,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  set: (x: number) => void;
  step?: number;
}) {
  return (
    <label>
      {name} · {value}
      <input
        type="range"
        {...{ value, min, max, step }}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export const Back = ({
  go,
  title = "Back",
}: {
  go: () => void;
  title?: string;
}) => (
  <button className="bare" onClick={go}>
    <ArrowLeft size={17} />
    {title}
  </button>
);
export function Listen({
  seq,
  highlight,
}: {
  seq: number[][];
  highlight?: (v: number[]) => void;
}) {
  const { s } = useProfile();
  const [playing, set] = useState(false);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  function toggle() {
    if (playing) {
      stop.current();
      set(false);
      highlight?.([]);
      return;
    }
    const silence = play(seq);
    const beat = 60000 / s.bpm;
    const timers = seq.map((a, i) =>
      window.setTimeout(() => highlight?.(a), i * beat),
    );
    timers.push(
      window.setTimeout(
        () => {
          set(false);
          highlight?.([]);
          stop.current = () => {};
        },
        Math.max(seq.length * beat, (seq.length - 1) * beat + 950),
      ),
    );
    stop.current = () => {
      silence();
      timers.forEach((id) => clearTimeout(id));
    };
    set(true);
  }
  return (
    <button onClick={toggle}>
      <Volume2 size={18} />
      {playing ? "Stop" : "Listen"}
    </button>
  );
}
export function Region({
  c,
  set,
}: {
  c: Config;
  set: (p: Partial<Config>) => void;
}) {
  const { t, s } = useProfile();
  return (
    <>
      <Range
        name="First fret"
        min={0}
        max={c.hi}
        value={c.lo}
        set={(lo) => set({ lo })}
      />
      <Range
        name="Last fret"
        min={c.lo}
        max={s.frets}
        value={c.hi}
        set={(hi) => set({ hi })}
      />
      <div>
        <small>Strings · low to high</small>
        <div className="row tight">
          {t.map((n, i) => {
            const a = String(6 - i),
              on = c.strings.includes(a);
            return (
              <button
                key={i}
                aria-pressed={on}
                onClick={() =>
                  set({
                    strings: on ? c.strings.replace(a, "") || a : c.strings + a,
                  })
                }
              >
                {note(n)}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
