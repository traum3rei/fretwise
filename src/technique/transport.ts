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
    start = ctx.currentTime + 0.09 + (count * plan.beat) / 1000;
  const bus = ctx.createGain();
  bus.gain.value = volume / 100;
  bus.connect(ctx.destination);
  const sources: OscillatorNode[] = [];
  function voice(
    ms: number,
    pitch: number,
    length: number,
    strength: number,
    endPitch = pitch,
  ) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    const t = start + ms / 1000,
      d = length / 1000;
    osc.type = pitch >= 100 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(hz(pitch), t);
    osc.frequency.exponentialRampToValueAtTime(hz(endPitch), t + d * 0.55);
    gain.gain.setValueAtTime(0.00001, t);
    gain.gain.linearRampToValueAtTime(strength, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.00001, t + d);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + d + 0.005);
    sources.push(osc);
  }
  for (let i = -count; i * plan.beat < plan.duration - 0.1; i++) {
    if (i < 0 || click) {
      const strong =
        accent &&
        (i === -count ||
          plan.events.some(
            (x) => x.unit === 0 && Math.abs(x.ms - i * plan.beat) < 1,
          ));
      voice(i * plan.beat, strong ? 111 : 103, 38, strong ? 0.28 : 0.15);
    }
  }
  if (guide)
    for (const { event: e, length, ms } of plan.events) {
      if (e.kind === "rest") continue;
      if (e.kind !== "strike") {
        voice(ms, e.kind === "body" ? 44 : 73, 65, 0.4, 35);
        continue;
      }
      for (const n of e.notes) {
        const d = e.art === "short" ? 0.4 : e.art === "ring" ? 1.5 : 1;
        const begin =
          n.hand === "B" ? n.midi - 2 : n.hand === "R" ? n.midi + 2 : n.midi;
        voice(
          ms,
          begin,
          length * d,
          (e.accent ? 0.42 : 0.27) / Math.sqrt(e.notes.length),
          n.midi,
        );
      }
    }
  return {
    elapsed: () => 1000 * (ctx.currentTime - start),
    stop: () => {
      bus.disconnect();
      for (const osc of sources)
        try {
          osc.stop();
        } catch {}
    },
  };
}
