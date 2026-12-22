import { outputContext } from "../audio";
import { hz } from "../theory";
import type { timeline } from "./score";

export function schedule(
  plan: ReturnType<typeof timeline>,
  guide: boolean,
  count: number,
  click: boolean,
  accent: boolean,
  volume: number,
) {
  const ctx = outputContext(),
    start =
      ctx.currentTime +
      0.09 +
      Math.max(count * plan.beat, -plan.events[0].ms) / 1000;
  const bus = ctx.createGain();
  bus.gain.value = volume / 100;
  bus.connect(ctx.destination);
  const sources = new Set<OscillatorNode>();
  function voice(
    ms: number,
    pitch: number,
    length: number,
    strength: number,
    endPitch = pitch,
  ) {
    if (length <= 0) return;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    const t = start + ms / 1000,
      d = length / 1000;
    osc.type = pitch >= 100 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(hz(pitch), t);
    osc.frequency.exponentialRampToValueAtTime(hz(endPitch), t + d * 0.55);
    gain.gain.setValueAtTime(0.00001, t);
    gain.gain.linearRampToValueAtTime(strength, t + Math.min(0.004, d / 3));
    gain.gain.exponentialRampToValueAtTime(0.00001, t + d);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + d + 0.005);
    sources.add(osc);
    osc.onended = () => sources.delete(osc);
  }
  // Keep the Web Audio queue bounded even for whole tracks. Each written
  // downbeat restarts the pulse, including after a pickup or meter change.
  const pulses = new Map(
    plan.events
      .filter((e) => !e.grace && e.unit === 0)
      .map((e) => [e.anchor ?? e.ms, e.pulseMs]),
  );
  const boundaries = [
    ...new Set(
      plan.events
        .filter((e) => !e.grace && e.unit === 0)
        .map((e) => e.anchor ?? e.ms),
    ),
  ];
  // On one string the next pluck cuts off the prior tone. Other voices ring.
  const nextAttack = new Map<number, number>();
  const gates = new Map<number, number[]>();
  for (let i = plan.events.length - 1; i >= 0; i--) {
    const t = plan.events[i];
    gates.set(
      i,
      t.event.notes.map((n) => {
        if (n.continued) return 0;
        const end = nextAttack.get(n.s) ?? plan.duration;
        nextAttack.set(n.s, t.ms);
        return end - t.ms;
      }),
    );
  }
  let bar = 0,
    clickAt = -count * plan.beat,
    next = 0;
  function fill() {
    const now = 1000 * (ctx.currentTime - start);
    const until = Math.min(plan.duration - 0.001, now + 600);
    while (clickAt <= until) {
      const downbeat = Math.abs(clickAt - boundaries[bar]) < 0.001;
      const strong =
        accent && (downbeat || Math.abs(clickAt + count * plan.beat) < 0.001);
      if ((clickAt < -0.001 || click) && clickAt >= now - 30)
        voice(clickAt, strong ? 111 : 103, 38, strong ? 0.28 : 0.15);
      clickAt += pulses.get(boundaries[bar]) ?? plan.beat;
      if (bar + 1 < boundaries.length && clickAt >= boundaries[bar + 1] - 0.001)
        clickAt = boundaries[++bar];
    }
    if (guide)
      while (next < plan.events.length && plan.events[next].ms <= until) {
        const { event: e, length, ms, grace } = plan.events[next++];
        if (ms < now - 30) continue;
        if (e.kind === "rest") continue;
        if (e.kind !== "strike") {
          voice(ms, e.kind === "body" ? 44 : 73, 65, 0.4, 35);
          continue;
        }
        for (const [j, n] of e.notes.entries()) {
          if (n.continued) continue;
          if (n.hand === "X") {
            voice(ms, 73, 65, 0.2, 35);
            continue;
          }
          const d = e.art === "short" ? 0.4 : e.art === "ring" ? 1.5 : 1;
          const begin =
            n.hand === "B" ? n.midi - 2 : n.hand === "R" ? n.midi + 2 : n.midi;
          voice(
            ms,
            begin,
            Math.min(
              gates.get(next - 1)![j],
              n.gateMs ?? (n.hold ? n.hold * plan.step : length * d),
            ),
            (grace ? 0.19 : e.accent ? 0.42 : 0.27) / Math.sqrt(e.notes.length),
            n.midi,
          );
        }
      }
  }
  fill();
  const timer = setInterval(fill, 80);
  return {
    elapsed: () => 1000 * (ctx.currentTime - start),
    stop: () => {
      clearInterval(timer);
      bus.disconnect();
      for (const osc of sources)
        try {
          osc.stop();
        } catch {}
    },
  };
}
