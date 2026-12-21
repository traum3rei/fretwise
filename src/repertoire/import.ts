import { midi, tunings } from "../theory";
import type { Study, Event, Position } from "../technique/score";
export type Bar = {
  beats: number;
  den: number;
  items: {
    length: number;
    notes: { s: number; f: number; dead?: boolean }[];
  }[];
};
export type Part = { title: string; name: string; tempo: number; bars: Bar[] };
type AlphaBeat = {
  displayDuration: number;
  notes: { string: number; fret: number; isDead: boolean }[];
};
export interface AlphaScore {
  title: string;
  tempo: number;
  masterBars: {
    timeSignatureNumerator: number;
    timeSignatureDenominator: number;
  }[];
  tracks: {
    name: string;
    staves: {
      tuning: number[];
      capo: number;
      bars: { voices: { beats: AlphaBeat[]; isEmpty: boolean }[] }[];
    }[];
  }[];
}
export function fromAlpha(score: AlphaScore): Part[] {
  return score.tracks.flatMap((track) =>
    track.staves.flatMap((staff) => {
      if (staff.tuning?.join() !== "64,59,55,50,45,40" || staff.capo) return [];
      return [
        {
          title: score.title,
          name: track.name,
          tempo: score.tempo,
          bars: staff.bars.map((bar, i) => {
            const meta = score.masterBars[i],
              voices = bar.voices.filter((v) => !v.isEmpty && v.beats.length);
            return {
              beats: meta.timeSignatureNumerator,
              den: meta.timeSignatureDenominator,
              items:
                voices.length !== 1
                  ? []
                  : voices[0].beats.map((b) => ({
                      length: b.displayDuration / 960,
                      notes: b.notes.map((n) => ({
                        s: 7 - n.string,
                        f: n.fret,
                        dead: n.isDead,
                      })),
                    })),
            };
          }),
        },
      ];
    }),
  );
}
export function musicXml(xml: string): Part[] {
  if (/<!ENTITY/i.test(xml)) throw Error("External entities are unsupported.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror") || !doc.querySelector("score-partwise"))
    throw Error("Choose a partwise MusicXML score.");
  const title =
    doc.querySelector("work-title,movement-title")?.textContent || "Untitled";
  const tempo = Number(
    doc.querySelector("sound[tempo]")?.getAttribute("tempo") || 80,
  );
  return [...doc.querySelectorAll("part")].map((part, i) => {
    let divisions = 1,
      beats = 4,
      den = 4,
      octaves = 0,
      chromatic = 0;
    const bars = [...part.querySelectorAll("measure")].map((bar) => {
      const value = (selector: string, otherwise: number) =>
        Number(bar.querySelector(selector)?.textContent || otherwise);
      octaves = value("transpose octave-change", octaves);
      chromatic = value("transpose chromatic", chromatic);
      divisions = value("divisions", divisions);
      beats = value("time beats", beats);
      den = value("time beat-type", den);
      const items: Bar["items"] = [];
      if (bar.querySelector("backup,forward,grace,unpitched"))
        return { beats, den, items };
      for (const n of bar.querySelectorAll("note")) {
        const length =
          Number(n.querySelector("duration")?.textContent) / divisions;
        if (!n.querySelector("chord")) items.push({ length, notes: [] });
        const item = items.at(-1);
        if (!item || item.length !== length) return { beats, den, items: [] };
        if (n.querySelector("rest")) continue;
        const string = n.querySelector("technical string"),
          fret = n.querySelector("technical fret");
        let s = Number(string?.textContent),
          f = Number(fret?.textContent);
        if (!string || !fret) {
          const m =
            midi(
              (n.querySelector("step")?.textContent || "") +
                (n.querySelector("octave")?.textContent || ""),
            ) +
            Number(n.querySelector("alter")?.textContent || 0) +
            12 * octaves +
            chromatic;
          const open = tunings.Standard.findLastIndex(
            (v, i) => v <= m && !item.notes.some((x) => x.s === 6 - i),
          );
          s = 6 - open;
          f = m - tunings.Standard[open];
        }
        item.notes.push({ s, f });
      }
      return { beats, den, items };
    });
    return {
      title,
      tempo,
      name:
        doc.querySelectorAll("part-name")[i]?.textContent || "Part " + (i + 1),
      bars,
    };
  });
}
export function passage(
  part: Part,
  start: number,
  end: number,
  id: string,
  group: number,
): Study {
  const selected = part.bars.slice(start - 1, end);
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 1 ||
    end < start ||
    end > part.bars.length ||
    end - start >= 8 ||
    !selected.length
  )
    throw Error("Select between one and eight consecutive measures.");
  const { beats, den } = selected[0];
  if (
    !Number.isInteger(beats) ||
    beats < 1 ||
    beats > 16 ||
    ![2, 4, 8, 16].includes(den)
  )
    throw Error("Unsupported time signature.");
  const sub = [1, 2, 3, 4, 6, 8, 12].find((k) =>
    selected.every((b) =>
      b.items.every(
        (x) =>
          Math.abs(
            ((x.length * den) / 4) * k - Math.round(((x.length * den) / 4) * k),
          ) < 0.001,
      ),
    ),
  );
  if (!sub) throw Error("This passage has unsupported tuplets.");
  const bars = selected.map((b) => {
    if (beats !== b.beats || den !== b.den || !b.items.length)
      throw Error("Select full bars in one meter with a single written voice.");
    const events: Event[] = b.items.map((item) => {
      const notes: Position[] = item.notes.map(({ s, f, dead }) => {
        if (
          !Number.isInteger(f) ||
          !Number.isInteger(s) ||
          s < 1 ||
          s > 6 ||
          f < 0 ||
          f > 30
        )
          throw Error("Use a playable six-string guitar track.");
        return {
          s,
          f,
          midi: tunings.Standard[6 - s] + f,
          hand: dead ? "X" : "?",
          finger: 0,
        };
      });
      const duration = Math.round(((item.length * den) / 4) * sub);
      if (new Set(notes.map((n) => n.s)).size !== notes.length || duration < 1)
        throw Error("Overlapping notes or grace notes are unsupported.");
      return {
        notes,
        duration,
        kind: !notes.length
          ? "rest"
          : notes.some((x) => x.hand === "X")
            ? "mute"
            : "strike",
        art: "normal",
        accent: false,
      };
    });
    if (events.reduce((a, x) => a + x.duration, 0) !== beats * sub)
      throw Error("Incomplete bar or pickup. Choose complete measures.");
    return events;
  });
  if (!bars.flat().some((e) => e.notes.length))
    throw Error("Choose a passage with sounding notes.");
  return {
    id,
    group,
    title: part.title + " · " + start + "–" + end,
    level: 3,
    bpm: Math.max(
      30,
      Math.min(240, Math.round(((part.tempo || 80) * den) / 4)),
    ),
    tuning: "Standard",
    meter: [beats, den],
    sub,
    bars,
    divisions: [sub],
    shifts: [0],
    tags: [part.name],
    skill:
      "Practice the selected written measures. Choose a comfortable fingering before increasing tempo.",
    requires: "Check the source notation and tuning.",
    why: "Isolate the transition and restore its surrounding phrase once steady.",
    clean:
      "Match the pulse and pitches. Check original articulations separately.",
    easy: "Loop a single bar.",
    hard: "Continue through the next measure.",
    apply: "Write an original answer using the same physical skill.",
    mistake: "Ignoring a pickup, repeat or tempo change in the source.",
  };
}
