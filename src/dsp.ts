import { hz, pitch } from "./theory";
export type Tone = { m: number; cents: number; confidence: number };
export type Frame = {
  tones: Tone[];
  level: number;
  peak: number;
  ms: number;
  onset: boolean;
  rate: number;
};
export function yin(a: Float32Array, rate: number): Tone[] {
  const limit = Math.min(Math.floor(rate / 54), a.length >> 1);
  const d = new Float64Array(limit + 1);
  let sum = 0;
  for (let k = 1; k <= limit; k++) {
    let v = 0;
    for (let i = 0; i < a.length - limit; i++) v += (a[i] - a[i + k]) ** 2;
    sum += v;
    d[k] = (v * k) / (sum || 1);
    if (k > rate / 1450 && d[k - 1] < 0.16 && d[k] > d[k - 1]) {
      const delta =
        (0.5 * (d[k - 2] - d[k])) / (d[k - 2] + d[k] - 2 * d[k - 1] || 1);
      return [{ ...pitch(rate / (k - 1 + delta)), confidence: 1 - d[k - 1] }];
    }
  }
  return [];
}
// Hann-windowed Goertzel bank, retaining local peaks above harmonic residuals.
export function poly(a: Float32Array, rate: number): Tone[] {
  const b = a.map(
    (v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / a.length)),
  );
  const power = (f: number) => {
    const c = 2 * Math.cos((2 * Math.PI * f) / rate);
    let x = 0,
      y = 0;
    for (let i = 0; i < b.length; i++) {
      const z = b[i] + c * x - y;
      y = x;
      x = z;
    }
    return Math.sqrt(Math.max(0, x * x + y * y - c * x * y));
  };
  const spectrum = Array.from({ length: 181 }, (_, i) => power(hz(31 + i / 3)));
  const top = Math.max(...spectrum);
  if (!top) return [];
  const peaks: { m: number; v: number; cents: number }[] = [];
  for (let i = 1; i < spectrum.length - 1; i++) {
    const v = spectrum[i],
      l = spectrum[i - 1],
      r = spectrum[i + 1];
    if (v < top * 0.065 || v <= l || v < r) continue;
    const m = 31 + (i + (0.5 * (l - r)) / (l + r - 2 * v || 1)) / 3;
    peaks.push({
      m: Math.round(m),
      v,
      cents: Math.round((m - Math.round(m)) * 100),
    });
  }
  // Upper partials support a weak fundamental, but a pure tone must still work.
  const support = peaks.map((p) => {
    const f = hz(p.m + p.cents / 100);
    const harmonics = Array.from(
      { length: 8 },
      (_, j) => power(f * (j + 2)) / top,
    );
    const odd = [harmonics[1], harmonics[3], harmonics[5]];
    const rich = harmonics.filter((x) => x > 0.13).length;
    return {
      ...p,
      rich,
      score:
        p.v / top +
        odd.reduce((sum, x) => sum + Math.min(0.55, x) * 0.7, 0) +
        rich * 0.18,
    };
  });
  const noisy = support.filter((x) => x.rich >= 7).length >= 3;
  const keep: typeof support = [];
  for (const p of support) {
    if (keep.some((k) => k.m === p.m)) continue;
    const partial = keep.some((k) => {
      const ratio = hz(p.m + p.cents / 100) / hz(k.m + k.cents / 100);
      return noisy
        ? Math.abs(1200 * Math.log2(ratio / Math.round(ratio))) < 47
        : Math.abs(ratio - Math.round(ratio)) < 0.035 && p.v < k.v * 0.62;
    });
    if (partial || (noisy ? p.rich < 5 : p.v < top * 0.13)) continue;
    keep.push(p);
  }
  return keep
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .sort((a, b) => a.m - b.m)
    .map(({ m, cents, score }) => ({
      m,
      cents,
      confidence: Math.min(0.99, 0.48 + score / (noisy ? 3 : 1)),
    }));
}
