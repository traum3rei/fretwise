import { yin, poly } from "./dsp";
let a = new Float32Array(0),
  last = 0;
self.onmessage = ({ data: { block, rate, multi, threshold } }) => {
  const size = 2 ** Math.ceil(Math.log2(rate * (multi ? 0.16 : 0.075)));
  if (a.length !== size) a = new Float32Array(size);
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
  self.postMessage({
    tones,
    rate,
    level,
    peak,
    onset: level > last * 2,
    ms: performance.now() - start,
  });
  last = level;
};
