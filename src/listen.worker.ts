import { AnalysisWindow, type CaptureBlock } from "./analysis-window";
import { AttackTracker } from "./attack-tracker";
const stream = new AnalysisWindow();
let tracker: AttackTracker | undefined,
  rate = 0,
  last = -Infinity;
self.onmessage = ({
  data,
}: MessageEvent<
  CaptureBlock & { fast: boolean; stamp: number; tolerance: number }
>) => {
  if (!data.fast) {
    self.postMessage({ ...stream.analyze(data), stamp: data.stamp });
    return;
  }
  if (!tracker || rate !== data.rate) {
    rate = data.rate;
    tracker = new AttackTracker(rate);
  }
  const result = tracker.push(
    data.block,
    data.stamp,
    data.threshold,
    data.tolerance,
  );
  if (result.hit !== undefined || result.onset || data.stamp - last >= 45) {
    last = data.stamp;
    self.postMessage(result);
  }
};
