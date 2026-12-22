import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { AttackTracker, hopSize } from "../src/attack-tracker";
import { AnalysisWindow } from "../src/analysis-window";
import { hz } from "../src/theory";

type Hit = { at: number; notes: number[]; latency: number };
function empty() {
  return {
    tp: 0,
    miss: 0,
    extra: 0,
    complete: 0,
    tests: 0,
    error: 0,
    delay: 0,
    matched: 0,
    onsets: 0,
    attacks: 0,
    duration: 0,
    cpu: 0,
  };
}
const results: Record<string, ReturnType<typeof empty>> = {};
function trial(
  label: string,
  notes: number[][],
  gap: number,
  rate: number,
  noise: number,
  style: string,
) {
  const poly = notes.some((n) => n.length > 1);
  const hop = poly ? 2048 : hopSize(rate);
  const mono = new AttackTracker(rate),
    bank = new AnalysisWindow();
  const start = 100,
    ms = start + notes.length * gap + 120;
  const a = new Float32Array(Math.ceil((ms * rate) / 1000));
  let seed = 1021;
  for (let j = 0; j < a.length; j++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    a[j] = noise * (seed / 2147483648 - 1);
  }
  notes.forEach((group, i) =>
    group.forEach((m, k) => {
      const at = Math.round(
        ((start + i * gap + (style === "strum" ? k * 19 : 0)) * rate) / 1000,
      );
      const duration =
        (gap * ({ legato: 1, overlap: 1.55 }[style] ?? 0.84)) / 1000;
      for (let j = 0; j < rate * duration && at + j < a.length; j++) {
        const t = j / rate,
          phase = t * 2 * Math.PI * hz(m);
        const env =
          Math.min(1, t * 900, (duration - t) * 500) *
          Math.exp(-t * (style === "legato" ? 1 : 6));
        a[at + j] +=
          ((env * 0.23) / group.length) *
          (Math.sin(phase) +
            0.31 * Math.sin(2 * phase + 0.3) +
            0.19 * Math.sin(3 * phase) +
            0.08 * Math.sin(4 * phase));
      }
    }),
  );
  const heard: Hit[] = [],
    attacks: number[] = [];
  let prev = "",
    run = 0,
    sent = "",
    first = 0;
  const cpu = process.cpuUsage();
  for (let j = hop; j <= a.length; j += hop) {
    const block = a.subarray(j - hop, j),
      now = (j * 1000) / rate;
    if (poly) {
      const r = bank.analyze({ block, rate, multi: true, threshold: 0.007 });
      const chord = r.tones
        .filter((t) => t.confidence >= 0.72 && Math.abs(t.cents) <= 40)
        .map((t) => t.m);
      const key = chord.join();
      if (r.onset || !key) {
        sent = "";
        run = 0;
      }
      if (r.onset && r.level > 0.007) attacks.push(now);
      run = prev === key ? run + 1 : 1;
      prev = key;
      if (run === 1) first = now;
      if (run >= 3 && key && sent !== key) {
        heard.push({ at: first, notes: chord, latency: now });
        sent = key;
      }
    } else {
      const r = mono.push(block, now, 0.007);
      if (r.attack !== undefined) attacks.push(r.attack);
      if (r.hit !== undefined)
        heard.push({ at: r.hit, notes: r.tones.map((t) => t.m), latency: now });
    }
  }
  const elapsed = process.cpuUsage(cpu);
  for (const key of [
    ...(!poly && gap >= 125 && !["legato", "overlap"].includes(style)
      ? ["separated ≥125ms"]
      : []),
    label,
    style,
    "rate " + rate,
    "noise " + noise,
    poly ? "all chords" : "all mono",
  ]) {
    const r = (results[key] ??= empty());
    r.cpu += (elapsed.user + elapsed.system) / 1000;
    r.duration += ms;
    r.tests++;
    const rest = [...heard];
    let exact = true;
    for (const [i, target] of notes.entries()) {
      const at = start + i * gap;
      const idx = rest.findIndex((h) => Math.abs(h.at - at) < gap * 0.49);
      const h = idx < 0 ? undefined : rest.splice(idx, 1)[0];
      const hits = h?.notes.filter((n) => target.includes(n)).length ?? 0;
      r.tp += hits;
      r.miss += target.length - hits;
      r.extra += (h?.notes.length ?? 0) - hits;
      if (h) {
        r.matched++;
        r.delay += h.latency - at;
        r.error += Math.abs(h.at - at);
      }
      if (hits !== target.length || hits !== h?.notes.length) exact = false;
      if (attacks.some((t) => Math.abs(t - at) < gap * 0.4)) r.onsets++;
      r.attacks++;
    }
    r.extra += rest.reduce((n, h) => n + h.notes.length, 0);
    if (exact && !rest.length) r.complete++;
  }
}
it("profiles timestamped synthetic performances", () => {
  const profiles = {
    repeat: [40, 40, 40, 40, 64, 64, 64, 64],
    alternate: [40, 52, 40, 52, 59, 64, 59, 64],
    chromatic: [45, 46, 47, 48, 49, 50, 51, 52],
    legato: [55, 57, 59, 57, 55, 59, 57, 55],
    crossing: [45, 52, 57, 60, 64, 60, 57, 52],
    arpeggio: [48, 52, 55, 60, 64, 67, 72, 76],
    overlap: [55, 62, 59, 64, 55, 62, 59, 64],
  };
  for (const rate of [16000, 44100, 48000])
    for (const noise of [0, 0.008]) {
      for (const sub of [2, 3, 4, 6])
        for (const bpm of [60, 90, 120, 150, 180])
          for (const [name, ns] of Object.entries(profiles)) {
            trial(
              sub + " per beat at " + bpm,
              ns.map((n) => [n]),
              60000 / bpm / sub,
              rate,
              noise,
              name,
            );
          }
      trial(
        "range",
        Array.from({ length: 49 }, (_, i) => [40 + i]),
        195,
        rate,
        noise,
        "chromatic range",
      );
      for (const name of ["dyad", "triad", "strum"])
        trial(
          "chords 500ms",
          [
            [40, 47, 55],
            [45, 52, 60],
            [48, 55, 64],
            [43, 50, 59],
          ].map((a) => a.slice(0, name === "dyad" ? 2 : 3)),
          500,
          rate,
          noise,
          name,
        );
    }
  const pct = (n: number, d: number) => ((100 * n) / (d || 1)).toFixed(1);
  const rows = Object.entries(results).map(([key, r]) =>
    [
      key,
      r.tests,
      pct(r.tp, r.tp + r.extra),
      pct(r.tp, r.tp + r.miss),
      pct(r.complete, r.tests),
      r.miss,
      r.extra,
      (r.error / (r.matched || 1)).toFixed(1),
      (r.delay / (r.matched || 1)).toFixed(1),
      pct(r.onsets, r.attacks),
      pct(r.cpu, r.duration),
    ].join(" | "),
  );
  writeFileSync(
    "BENCHMARK.md",
    `# Synthetic guitar benchmark

Run npm run benchmark. These are deterministic harmonic plucks with two uniform noise amplitudes, 16, 44.1 and 48 kHz, and a 100 ms lead. Legato uses contiguous enveloped notes. The crossing test simulates a change of register. No real guitar recordings are included. Results do not establish device accuracy. Each row aggregates overlapping subsets. Timing pairs one detection within 49% of the slot independent of pitch. Incorrect pitches count as both missing and extra. Sequence requires all pitches in time and no extras. Error is mean absolute estimated onset error for matched events, latency is mean time to the confirming block, and attack coverage counts time windows with a transient. CPU is process CPU time per audio duration excluding synthesis. Peak RSS includes the Node test runner. Transport and device latency are excluded. Chords use the live analysis bank with three stable frames. Mono uses the fast worker algorithm.

Peak RSS ${(process.resourceUsage().maxRSS / 1024).toFixed(1)} MiB.

Subset | Runs | Precision % | Recall % | Sequence % | Missed | Extra | Error ms | Latency ms | Attack coverage % | CPU %
---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:
${rows.join("\n")}
`,
  );
  expect(results["all mono"].tp).toBeGreaterThan(0);
}, 120000);
