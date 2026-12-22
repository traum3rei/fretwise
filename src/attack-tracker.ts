import { yin, type Frame, type Tone } from "./dsp";

export type Detection = Frame & {
  hit?: number;
  attack?: number;
  stamp: number;
};
export const hopSize = (rate: number) =>
  Math.max(128, 128 * Math.round((rate * 0.006) / 128));

// Time comes from the capture clock. No score, pitch candidates or tempo enter
// this detector. The attack timestamp survives delayed pitch confirmation.
export class AttackTracker {
  private samples: Float32Array;
  private previous = 0;
  private energy = 0;
  private edge = 0;
  private lastAttack = -Infinity;
  private lastPitch = -Infinity;
  private pending = -Infinity;
  private prior = 0;
  private active = 0;
  private count = 0;
  private quiet = 0;
  private written = 0;
  private stride: number;
  private effective: number;
  constructor(private rate: number) {
    this.stride = Math.max(1, 2 ** Math.floor(Math.log2(rate / 15000)));
    this.effective = rate / this.stride;
    this.samples = new Float32Array(Math.ceil(0.046 * this.effective));
  }
  push(
    block: Float32Array,
    stamp: number,
    threshold: number,
    tolerance = 40,
  ): Detection {
    const begin = performance.now();
    let sum = 0,
      diff = 0,
      peak = 0;
    for (const v of block) {
      sum += v * v;
      diff += (v - this.previous) ** 2;
      this.previous = v;
      peak = Math.max(peak, Math.abs(v));
    }
    const level = Math.sqrt(sum / block.length),
      edge = Math.sqrt(diff / block.length);
    const start = stamp - (block.length * 1000) / this.rate;
    const onset =
      stamp - this.lastAttack > 48 &&
      level > threshold &&
      peak < 0.995 &&
      (level > Math.max(threshold, this.energy * 1.72) ||
        (edge > this.edge * 2.7 &&
          level > this.energy * 1.17 &&
          edge > threshold * 0.8));
    this.energy = 0.48 * this.energy + 0.52 * level;
    this.edge = 0.48 * this.edge + 0.52 * edge;
    if (onset) {
      this.lastAttack = stamp;
      this.pending = start;
      this.count = 0;
      this.written = 0;
    }
    const size = Math.floor(block.length / this.stride);
    const a = this.samples;
    a.copyWithin(0, size);
    for (let i = 0; i < size; i++) {
      let value = 0;
      for (let k = 0; k < this.stride; k++) value += block[i * this.stride + k];
      a[a.length - size + i] = value / this.stride;
    }
    this.written = Math.min(a.length, this.written + size);
    let tone: Tone | undefined, hit: number | undefined;
    if (level < threshold || peak >= 0.995) {
      if (++this.quiet >= 3) {
        this.active = 0;
        this.pending = -Infinity;
        this.written = 0;
      }
      this.count = 0;
    } else {
      this.quiet = 0;
      const short = Math.ceil(this.effective * 0.024);
      if (this.written >= short) {
        const fast = yin(a.subarray(-short), this.effective)[0];
        tone =
          fast && fast.m >= 53 && fast.confidence > 0.91
            ? fast
            : this.written === a.length
              ? yin(a, this.effective)[0]
              : undefined;
      }
      if (
        tone &&
        tone.confidence >= 0.89 &&
        Math.abs(tone.cents) <= tolerance &&
        tone.m >= 32 &&
        tone.m <= 88
      ) {
        this.count = tone.m === this.prior ? this.count + 1 : 1;
        this.prior = tone.m;
        if (
          this.count >= 2 &&
          stamp - this.lastPitch > 44 &&
          (this.active !== tone.m || Number.isFinite(this.pending))
        ) {
          const estimate = stamp - (tone.m >= 53 ? 19 : 31);
          hit = stamp - this.pending < 90 ? this.pending : estimate;
          this.pending = -Infinity;
          this.lastPitch = stamp;
          this.active = tone.m;
        }
      } else this.count = 0;
      if (stamp - this.pending > 100) this.pending = -Infinity;
    }
    return {
      rate: this.rate,
      stamp,
      peak,
      level,
      onset,
      tones: tone ? [tone] : [],
      attack: onset ? start : undefined,
      hit,
      ms: performance.now() - begin,
    };
  }
}
