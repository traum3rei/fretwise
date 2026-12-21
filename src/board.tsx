import { board, note, pc, type Pos } from "./theory";
import { prefs, useData } from "./store";
import { play } from "./audio";
import { useEffect, useRef } from "react";
export function Board({
  t,
  lo = 0,
  hi = 12,
  strings = "123456",
  selected = [],
  tones = [],
  root,
  display = "Notes",
  onTap,
  feedback = "",
  heat,
  only = false,
  labels,
}: {
  t: number[];
  lo?: number;
  hi?: number;
  strings?: string;
  selected?: string[];
  tones?: number[];
  root?: number;
  display?: string;
  onTap?: (p: Pos) => void;
  feedback?: string;
  heat?: Record<string, number>;
  only?: boolean;
  labels?: string[];
}) {
  const left = prefs(useData((s) => s.rows)).left;
  const positions = board(t, lo, hi),
    unit = hi === lo ? 200 : 54,
    w = (hi - lo + 1) * unit;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) {
      const f = Number(selected[0]?.split("-")[1] ?? lo);
      el.scrollLeft = (left ? hi - f : f - lo) * unit - el.clientWidth / 2 + 27;
    }
  }, [left, lo, hi, selected[0]]);
  const X = (f: number) => (left ? hi - f : f - lo) * unit + unit / 2;
  return (
    <div className="instrument">
      <div className="stringLabels">
        {[1, 2, 3, 4, 5, 6].map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <div className="neck" ref={ref}>
        <svg width={w} height="302" role="group" aria-label="Fretboard">
          {positions
            .filter((p) => p.s === 1)
            .map(({ f }) => (
              <g key={f}>
                <text x={X(f)} y="19">
                  {f || "Open"}
                </text>
                <path
                  d={"M" + (X(f) + (left ? unit / 2 : -unit / 2)) + " 28v270"}
                  stroke="#707673"
                  strokeWidth={f === 1 ? 5 : 1}
                />
                {[3, 5, 7, 9, 0].includes(f % 12) &&
                  f > 0 &&
                  (f % 12 ? [163] : [118, 208]).map((y) => (
                    <circle key={y} cx={X(f)} cy={y} r="5" fill="#414640" />
                  ))}
              </g>
            ))}
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <path
              key={s}
              d={"M0 " + (6 + s * 45) + "H" + w}
              stroke="#91958f"
              opacity={strings.includes(String(s)) ? 1 : 0.2}
              strokeWidth={0.6 + s * 0.32}
            />
          ))}
          {positions.map((p) => {
            const x = X(p.f),
              y = 6 + p.s * 45,
              index = tones.findIndex((n) => pc(n) === pc(p.m)),
              active = selected.includes(p.id),
              enabled = strings.includes(String(p.s));
            const hit = active || (!only && index >= 0 && enabled);
            const text =
              display === "Hidden"
                ? ""
                : display === "Degrees" && index >= 0
                  ? tones.length === 7 && tones[6] - tones[0] < 12
                    ? index + 1
                    : [
                        "1",
                        "♭2",
                        "2",
                        "♭3",
                        "3",
                        "4",
                        "♭5",
                        "5",
                        "♭6",
                        "6",
                        "♭7",
                        "7",
                      ][pc(p.m - (root ?? 0))]
                  : display === "Intervals" && root !== undefined
                    ? pc(p.m - root)
                    : (labels?.[index] ?? note(p.m));
            const tap = () => (onTap ? onTap(p) : play([[p.m]]));
            return enabled ? (
              <g
                key={p.id}
                role="button"
                aria-label={"String " + p.s + " fret " + p.f}
                tabIndex={0}
                transform={`translate(${x} ${y})`}
                onClick={tap}
                onKeyDown={(e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    tap();
                  }
                }}
              >
                <rect
                  x={-unit / 2}
                  y="-22"
                  width={unit}
                  height="44"
                  fill="transparent"
                />
                {(hit || heat?.[p.id] !== undefined) && (
                  <circle
                    r="17"
                    fill={
                      heat
                        ? "hsl(" + heat[p.id] * 100 + " 70% 65%)"
                        : active && feedback
                          ? feedback
                          : root !== undefined && pc(root) !== pc(p.m)
                            ? "#d5d9d3"
                            : "#baf678"
                    }
                  />
                )}
                <text
                  style={{
                    fill: hit ? "#111" : heat ? "transparent" : "#eee",
                    fontWeight: 700,
                  }}
                  y="5"
                >
                  {hit
                    ? text
                    : p.f === 0 && display !== "Hidden"
                      ? note(p.m)
                      : ""}
                </text>
              </g>
            ) : null;
          })}
        </svg>
      </div>
    </div>
  );
}
