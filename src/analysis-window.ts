import { poly, yin, type Frame } from "./dsp";

export type CaptureBlock = {
  block: Float32Array;
  rate: number;
  multi: boolean;
  threshold: number;
};

// Keep one analysis window per input stream. Capture hops can exceed the
// requested time window on low-rate devices, so retain at least one full hop.
export class AnalysisWindow {
  private samples = new Float32Array(0);
  private rate = 0;
  private multi = false;
  private previous = 0;

  analyze({ block, rate, multi, threshold }: CaptureBlock): Frame {
    const size = Math.max(
      block.length,
      2 ** Math.ceil(Math.log2(rate * (multi ? 0.16 : 0.075))),
    );
    if (
      this.samples.length !== size ||
      this.rate !== rate ||
      this.multi !== multi
    ) {
      this.samples = new Float32Array(size);
      this.previous = 0;
      this.rate = rate;
      this.multi = multi;
    }
    const a = this.samples;
    a.copyWithin(0, block.length);
    a.set(block, a.length - block.length);
    let sum = 0,
      peak = 0;
    for (const x of block) {
      sum += x * x;
      peak = Math.max(peak, Math.abs(x));
    }
    const level = Math.sqrt(sum / block.length);
    const start = performance.now();
    const tones = level > threshold ? (multi ? poly : yin)(a, rate) : [];
    const onset = level > this.previous * 2;
    this.previous = level;
    return { tones, rate, level, peak, onset, ms: performance.now() - start };
  }
}
