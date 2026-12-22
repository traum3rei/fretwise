import { useState } from "react";
import { gestures, type Timed } from "./score";
import { note } from "../theory";

// A position map intentionally shows contacts rather than inferring a grip.
export function Hands({
  events,
  index,
  left,
}: {
  events: Timed[];
  index: number;
  left: boolean;
}) {
  const [manual, select] = useState(0);
  const i = index >= 0 ? index : Math.min(manual, events.length - 1);
  const { event: e, bar } = events[i];
  const frets = e.notes.filter((n) => n.finger).map((n) => n.f);
  const lo = frets.length ? Math.max(1, Math.min(...frets) - 1) : 1;
  const x = (f: number) => (left ? 310 - f * 49 : 34 + f * 49);
  return (
    <details>
      <summary>Hand positions · step through the phrase</summary>
      <div className="between">
        <button disabled={index >= 0 || !i} onClick={() => select(i - 1)}>
          Previous contact
        </button>
        <small>
          M{bar + 1} · event {i + 1} / {events.length}
        </small>
        <button
          disabled={index >= 0 || i >= events.length - 1}
          onClick={() => select(i + 1)}
        >
          Next contact
        </button>
      </div>
      <svg
        role="img"
        aria-label="Finger contacts on six strings"
        viewBox="0 0 344 200"
        style={{ maxWidth: 490, width: "100%" }}
      >
        {Array.from({ length: 6 }, (_, k) => (
          <g key={k}>
            <line
              x1={x(0)}
              x2={x(6)}
              y1={37 + k * 28}
              y2={37 + k * 28}
              stroke="var(--dim)"
              strokeWidth={0.7 + k * 0.22}
            />
            <text
              x={left ? 329 : 14}
              y={41 + k * 28}
              textAnchor="middle"
              fill="var(--dim)"
              fontSize={12}
            >
              {k + 1}
            </text>
            <line x1={x(k)} x2={x(k)} y1="24" y2="190" stroke="var(--border)" />
            <text
              x={x(k + 0.5)}
              y={15}
              textAnchor="middle"
              fill="var(--dim)"
              fontSize={12}
            >
              {lo + k}
            </text>
          </g>
        ))}
        {e.notes
          .filter((n) => n.finger)
          .map((n) => (
            <g key={n.s}>
              <circle
                cx={x(n.f - lo + 0.5)}
                cy={9 + n.s * 28}
                r="12"
                fill="var(--lime)"
              />
              <text
                textAnchor="middle"
                x={x(n.f - lo + 0.5)}
                y={14 + n.s * 28}
                fontWeight="bold"
                fill="var(--bg)"
              >
                {n.finger}
              </text>
            </g>
          ))}
      </svg>
      {e.notes.map((n) => (
        <p key={n.s}>
          String {n.s} · {n.f ? "fret " + n.f : "open"} · {gestures[n.hand]} ·{" "}
          {e.kind === "mute" ? "silent pitch" : note(n.midi, true)}
        </p>
      ))}
      {!e.notes.length && (
        <p>{e.kind === "body" ? "Body percussion" : "Rest"}</p>
      )}
      <small>
        Dots show fretting fingers 1–4. Picking-hand taps are listed separately.
        Prepare the next position without clamping the neck.
      </small>
    </details>
  );
}
