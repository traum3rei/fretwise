import { fromAlpha } from "./import";
self.onmessage = async ({ data }) => {
  try {
    const source =
      "https://cdn.jsdelivr.net/npm/@coderline/alphatab@1.8.4/dist/alphaTab.min.mjs";
    const alpha = await import(/* @vite-ignore */ source);
    const score = alpha.importer.ScoreLoader.loadScoreFromBytes(
      new Uint8Array(data),
    );
    self.postMessage(fromAlpha(score));
  } catch {
    self.postMessage(null);
  }
};
