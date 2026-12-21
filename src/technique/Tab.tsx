import { useEffect, useRef } from "react";
import { note, tunings } from "../theory";
import { gestures, type Timed } from "./score";
export function Tab({
  events,
  index,
  division,
}: {
  events: Timed[];
  index: number;
  division: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current,
      active = el?.querySelector<HTMLElement>("[aria-current=true]");
    if (el && active) el.scrollLeft = active.offsetLeft - el.clientWidth * 0.35;
  }, [index]);
  const width = Math.max(
    58,
    ...events.map(
      (x) => x.event.notes.map((n) => n.hand).join("+").length * 10 + 24,
    ),
  );
  const labels = Array.from(
    new Set(events.flatMap((x) => x.event.notes.map((n) => n.hand))),
  );
  return (
    <>
      <div className="score" ref={ref} aria-label="Rhythmic guitar tablature">
        <div className="track fixed">
          <small>Beat</small>
          <small>Hand</small>
          {[...tunings.Standard].reverse().map((n, i) => (
            <b key={i}>{note(n)}</b>
          ))}
          <small>Fret LH</small>
        </div>
        {events.map(({ event: e, bar, unit }, i) => {
          const hand = e.notes.map((n) => n.hand).join("+");
          const symbol =
            e.kind === "body" ? "Hit" : e.kind === "rest" ? "Rest" : hand;
          return (
            <div
              key={i}
              style={{ width: width * e.duration }}
              className={
                "track " +
                (unit === 0 ? "boundary" : unit % division === 0 ? "pulse" : "")
              }
              aria-current={i === index}
            >
              <small>
                {unit === 0
                  ? "M" + (bar + 1) + " · 1"
                  : unit % division === 0
                    ? 1 + unit / division
                    : "·"}
              </small>
              <b>
                {e.accent ? "› " : ""}
                {symbol}
                {e.art === "short" ? "·" : e.art === "ring" ? "~" : ""}
              </b>
              {[1, 2, 3, 4, 5, 6].map((s) => {
                const n = e.notes.find((x) => x.s === s);
                return (
                  <div key={s} className="wire">
                    {n && (
                      <strong>
                        {e.kind === "mute"
                          ? "×"
                          : n.hand === "N"
                            ? "‹" + n.f + "›"
                            : n.f}
                      </strong>
                    )}
                  </div>
                );
              })}
              <small>
                {e.notes.map((n) => n.finger || "–").join("+") || "·"}
                {e.duration > 1 ? " ×" + e.duration : ""}
              </small>
            </div>
          );
        })}
      </div>
      <small>{labels.map((h) => h + " " + gestures[h]).join("  /  ")}</small>
      <details>
        <summary>Reading the score</summary>
        <p>
          High E is on top. Fret numbers sit on the strings. Read simultaneous
          hand and finger labels from bass to treble. Left hand 1–4 runs from
          index to little finger. A dash means open or picking-hand contact.
          Each column lasts one grid slot unless × gives a longer duration. ›
          accents, · after an action cuts short, ~ rings. For artificial and
          tapped harmonics, touch twelve frets above the shown held pitch. Use
          headphones for mic practice.
        </p>
      </details>
    </>
  );
}
