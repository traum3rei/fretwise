import { AnalysisWindow, type CaptureBlock } from "./analysis-window";

const stream = new AnalysisWindow();
self.onmessage = ({ data }: MessageEvent<CaptureBlock>) => {
  self.postMessage(stream.analyze(data));
};
