import ScoreWorker from "./score.worker?worker&inline";
import { musicXml, type Part } from "./import";
export async function readScore(file: File) {
  if (file.size > 5 * 1024 * 1024)
    throw Error("Choose a file smaller than 5 MB.");
  if (/\.(musicxml|xml)$/i.test(file.name)) return musicXml(await file.text());
  const data = await file.arrayBuffer();
  return new Promise<Part[]>((resolve, reject) => {
    const worker = new ScoreWorker();
    const finish = () => {
      clearTimeout(timer);
      worker.terminate();
    };
    const fail = () => {
      finish();
      reject(
        Error(
          "Could not decode the score. Check the connection for alphaTab or export plain partwise MusicXML.",
        ),
      );
    };
    const timer = setTimeout(fail, 25000);
    worker.onerror = fail;
    worker.onmessage = (e) => {
      if (!e.data) return fail();
      finish();
      resolve(e.data);
    };
    worker.postMessage(data, [data]);
  });
}
