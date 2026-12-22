import type { Grace, Position, Timed } from "./score";

// Durations belong to performance time only. Keep the written pulse and bar
// numbers untouched, including when a pickup comes before the first downbeat.
function lengths(group: Grace[], donor: number, beat: number) {
  const values = group.map((g) =>
    g.fraction !== undefined ? donor * g.fraction : Math.min(90, beat / 8),
  );
  const total = values.reduce((a, b) => a + b, 0);
  const scale = total ? Math.min(1, (donor * 0.5) / total) : 1;
  return values.map((n) => n * scale);
}

export function ornamentTimeline(
  written: Timed[],
  beat: number,
  step: number,
): Timed[] {
  if (!written.some((t) => t.event.ornaments?.length)) return written;
  const out: Timed[] = [];
  for (const [i, t] of written.entries()) {
    if (!t.event.ornaments?.length) {
      out.push(t);
      continue;
    }
    beat = t.pulseMs ?? beat;
    step = t.length / t.event.duration;
    const delays = new Map<number, number>();
    for (const { strings, steps } of t.event.ornaments) {
      let delay = 0;
      for (const placement of ["before", "on"] as const) {
        const group = steps.filter((x) => x.placement === placement);
        if (!group.length) continue;
        const donor =
          placement === "on" ? t.length : (written[i - 1]?.length ?? beat);
        const durations = lengths(group, donor, beat);
        let ms =
          t.ms -
          (placement === "before" ? durations.reduce((a, b) => a + b, 0) : 0);
        group.forEach((g, j) => {
          const length = durations[j];
          out.push({
            ...t,
            grace: placement,
            anchor: t.ms,
            ms,
            length,
            event: {
              notes: g.notes,
              kind: "strike",
              duration: 0,
              accent: false,
              art: "normal",
            },
          });
          ms += length;
        });
        if (placement === "on") delay = ms - t.ms;
      }
      for (const s of strings) delays.set(s, delay);
    }
    // A thumb or bass voice on the same beat must not be delayed along with
    // the ornamented melody.
    const byDelay = new Map<number, Position[]>();
    for (const n of t.event.notes) {
      const d = delays.get(n.s) ?? 0;
      const group = byDelay.get(d) ?? [];
      group.push(
        n.hold && d
          ? { ...n, hold: Math.max(n.hold / 2, n.hold - d / step) }
          : n,
      );
      byDelay.set(d, group);
    }
    for (const [d, notes] of byDelay) {
      out.push({
        ...t,
        anchor: t.ms,
        ms: t.ms + d,
        length: t.length - d,
        event: { ...t.event, notes },
      });
    }
  }
  return out.sort((a, b) => a.ms - b.ms);
}

// Repeated passages may start with a grace pickup in the preceding cycle.
// Do not pull ornaments across the end of a burst that omits their anchor.
export function cyclesOf(events: Timed[], length: number, cycles: number) {
  const part = events.filter(
    (e) => (e.anchor ?? e.ms) < length - 0.1 && e.ms < length - 0.1,
  );
  const lead = -part[0].ms;
  const tail = length - part.at(-1)!.ms;
  const scale = cycles > 1 && lead > 0 ? Math.min(1, (tail * 0.5) / lead) : 1;
  return Array.from({ length: cycles }, (_, k) =>
    part.map((e) => {
      const factor = e.ms < 0 ? scale : 1;
      return {
        ...e,
        ms: e.ms * factor + k * length,
        ...(e.anchor === undefined ? {} : { anchor: e.anchor + k * length }),
        length: Math.min(e.length * factor, length - e.ms),
      };
    }),
  ).flat();
}
