import { midi, tunings } from "../theory";
import type { Study, Event, Position } from "../technique/score";
type Tone = { s: number; f: number; dead?: boolean; hold?: number };
type Attack = { at: number; length: number; notes: Tone[] };
export type Bar = {
  beats: number;
  den: number;
  items: { length: number; notes: Tone[] }[];
  warnings?: string[];
  problem?: string;
};

// Use written time in quarter notes. Merge voices by onset, preserving separate
// note lengths without adding an attack when another voice releases.
function combine(
  beats: number,
  den: number,
  attacks: Attack[],
  graces: number,
  pickup: boolean,
): Bar {
  const warnings: string[] = [];
  const fail = (problem: string): Bar => ({ beats, den, items: [], problem });
  if (
    !Number.isInteger(beats) ||
    beats < 1 ||
    beats > 64 ||
    ![1, 2, 4, 8, 16, 32, 64].includes(den)
  )
    return fail("Invalid time signature");
  if (graces)
    warnings.push(
      graces + (graces === 1 ? " grace note omitted" : " grace notes omitted"),
    );
  const tick = (n: number) => Math.round(n * 960);
  const span = tick((beats * 4) / den);
  const groups = new Map<number, Tone[]>([[0, []]]);
  let end = 0;
  for (const a of attacks) {
    if (
      a.notes.some(
        (n) =>
          !Number.isInteger(n.s) ||
          n.s < 1 ||
          n.s > 6 ||
          !Number.isInteger(n.f) ||
          n.f < 0 ||
          n.f > 30,
      )
    )
      return fail("Note outside six-string guitar range");

    const at = tick(a.at),
      until = tick(a.at + a.length);
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(until) ||
      at < 0 ||
      until <= at
    )
      return fail("Invalid note duration");
    end = Math.max(end, until);
    const group = groups.get(at) ?? [];
    for (const n of a.notes) {
      const prior = group.find(
        (v) => v.s === n.s && v.f === n.f && !!v.dead === !!n.dead,
      );
      if (prior) {
        prior.hold = Math.max(prior.hold ?? 0, until - at);
        continue;
      }
      group.push({ ...n, hold: until - at });
    }
    groups.set(at, group);
  }
  if (end > span + 2)
    return fail("Written duration exceeds the time signature");
  if (end === 0 || !pickup) end = Math.max(end, span);
  const times = [...groups.keys()].sort((a, b) => a - b);
  const items: Bar["items"] = [];
  const active = new Map<number, number>();
  for (const [i, at] of times.entries()) {
    const notes = groups.get(at)!;
    const length = (times[i + 1] ?? end) - at;
    // When two voices share a string, place the harder-to-move pitch first.
    const used = new Set<number>();
    if (notes.length > 6) return fail("More than six simultaneous pitches");
    if (new Set(notes.map((n) => n.s)).size !== notes.length) {
      const targets = notes
        .map((n) => {
          const pitch = tunings.Standard[6 - n.s] + n.f;
          const strings = [
            n.s,
            ...[1, 2, 3, 4, 5, 6].filter(
              (s) =>
                s !== n.s &&
                (active.get(s) ?? 0) <= at &&
                pitch >= tunings.Standard[6 - s] &&
                pitch <= tunings.Standard[6 - s] + 24,
            ),
          ];
          return { n, pitch, strings };
        })
        .sort((a, b) => a.strings.length - b.strings.length);
      function place(j: number): boolean {
        if (j === targets.length) return true;
        const { n, pitch, strings } = targets[j];
        for (const s of strings) {
          if (used.has(s)) continue;
          used.add(s);
          if (place(j + 1)) {
            n.s = s;
            n.f = pitch - tunings.Standard[6 - s];
            return true;
          }
          used.delete(s);
        }
        return false;
      }
      if (!place(0))
        return fail(
          "Conflicting simultaneous frets have no free equivalent position",
        );
      warnings.push("same-string chord revoiced at the same pitch");
    }
    for (const n of notes) {
      active.set(n.s, at + n.hold!);
      if (n.hold === length) delete n.hold;
      else n.hold = n.hold! / 960;
    }
    items.push({ length: length / 960, notes });
  }
  return { beats, den, items, warnings: [...new Set(warnings)] };
}
export type Part = { title: string; name: string; tempo: number; bars: Bar[] };
type AlphaBeat = {
  displayDuration: number;
  displayStart?: number;
  graceType?: number;
  notes: { string: number; fret: number; isDead: boolean }[];
};
export interface AlphaScore {
  title: string;
  tempo: number;
  masterBars: {
    isAnacrusis?: boolean;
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
            const attacks: Attack[] = [];
            let graces = 0;
            for (const voice of voices) {
              let cursor = 0;
              for (const beat of voice.beats) {
                if (beat.graceType || beat.displayDuration === 0) {
                  graces += beat.notes.length;
                  continue;
                }
                const at = beat.displayStart ?? cursor;
                attacks.push({
                  at: at / 960,
                  length: beat.displayDuration / 960,
                  notes: beat.notes.map((n) => ({
                    s: 7 - n.string,
                    f: n.fret,
                    dead: n.isDead,
                  })),
                });
                cursor = at + beat.displayDuration;
              }
            }
            return combine(
              meta.timeSignatureNumerator,
              meta.timeSignatureDenominator,
              attacks,
              graces,
              !!meta.isAnacrusis || i === 0,
            );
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
    const bars = [...part.querySelectorAll("measure")].map((bar, index) => {
      const value = (selector: string, otherwise: number) =>
        Number(bar.querySelector(selector)?.textContent || otherwise);
      octaves = value("transpose octave-change", octaves);
      chromatic = value("transpose chromatic", chromatic);
      divisions = value("divisions", divisions);
      beats = value("time beats", beats);
      den = value("time beat-type", den);
      const attacks: Attack[] = [];
      let cursor = 0,
        graces = 0;
      const fail = (problem: string): Bar => ({
        beats,
        den,
        items: [],
        problem,
      });
      if (bar.querySelector("unpitched"))
        return fail("Unpitched notation needs a pitched guitar part");
      for (const n of bar.children) {
        if (!["note", "backup", "forward"].includes(n.localName)) continue;
        if (n.querySelector("grace")) {
          graces++;
          continue;
        }
        const length =
          Number(n.querySelector("duration")?.textContent) / divisions;
        if (!Number.isFinite(length) || length <= 0)
          return fail("Invalid MusicXML duration");
        if (n.localName === "backup") {
          cursor -= length;
          continue;
        }
        if (n.localName === "forward") {
          attacks.push({ at: cursor, length, notes: [] });
          cursor += length;
          continue;
        }
        const prior = attacks.at(-1),
          chord = !!n.querySelector("chord");
        if (chord && (!prior || length > prior.length))
          return fail("Chord member exceeds the leading note");
        const at = chord ? prior!.at : cursor;
        if (!chord) cursor += length;
        const item: Attack = { at, length, notes: [] };
        attacks.push(item);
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
            (v, i) =>
              v <= m &&
              !attacks.some(
                (a) => a.at === at && a.notes.some((x) => x.s === 6 - i),
              ),
          );
          s = 6 - open;
          f = m - tunings.Standard[open];
        }
        item.notes.push({ s, f });
      }
      return combine(
        beats,
        den,
        attacks,
        graces,
        index === 0 || bar.getAttribute("implicit") === "yes",
      );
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
  countRests = false,
): Study {
  const selected = part.bars.slice(start - 1, end).map((b) => {
    if (!countRests || !b.problem) return b;
    const rest = combine(b.beats, b.den, [], 0, false);
    rest.warnings = ["Counted rest replacing measure · " + b.problem];
    return rest;
  });
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 1 ||
    end < start ||
    end > part.bars.length ||
    !selected.length
  )
    throw Error(
      "Choose consecutive measures between 1 and " + part.bars.length + ".",
    );
  const { beats, den } = selected[0];
  const pulse = selected.every((b) => b.den === den) ? den : 4;
  const warnings: string[] = [];
  selected.forEach((b, i) => {
    if (b.problem || !b.items.length)
      throw Error(
        "Measure " +
          (start + i) +
          " · " +
          (b.problem || "No readable rhythm") +
          ". Choose another range or track.",
      );
    if (b.warnings?.length)
      warnings.push("M" + (start + i) + " " + b.warnings.join(", "));
  });
  const sub =
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16, 20, 24, 32, 48, 60, 96].find((k) =>
      selected.every((b) =>
        b.items.every((x) => {
          const slots = ((x.length * pulse) / 4) * k;
          return (
            Math.round(slots) > 0 &&
            Math.abs(slots - Math.round(slots)) <= (k * pulse) / 3840 + 0.000001
          );
        }),
      ),
    ) ?? 960;
  const bars = selected.map((b, i) => {
    let elapsed = 0,
      units = 0;
    const events: Event[] = b.items.map((item) => {
      const notes: Position[] = item.notes.map(({ s, f, dead, hold }) => {
        if (
          !Number.isInteger(f) ||
          !Number.isInteger(s) ||
          s < 1 ||
          s > 6 ||
          f < 0 ||
          f > 30
        )
          throw Error(
            "Measure " +
              (start + i) +
              " · Invalid position on string " +
              s +
              ", fret " +
              f +
              ".",
          );
        return {
          s,
          f,
          midi: tunings.Standard[6 - s] + f,
          hand: dead ? "X" : "?",
          finger: 0,
          ...(hold ? { hold: ((hold * pulse) / 4) * sub } : {}),
        };
      });
      elapsed += ((item.length * pulse) / 4) * sub;
      const duration = Math.round(elapsed) - units;
      units += duration;
      if (duration < 1 || !Number.isFinite(duration))
        throw Error("Measure " + (start + i) + " · Invalid rhythmic duration.");
      return {
        notes,
        duration,
        kind: !notes.length
          ? "rest"
          : notes.every((x) => x.hand === "X")
            ? "mute"
            : "strike",
        art: "normal",
        accent: false,
      };
    });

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
      Math.min(240, Math.round(((part.tempo || 80) * pulse) / 4)),
    ),
    tuning: "Standard",
    meter: [beats, den],
    source: {
      first: start,
      pulse,
      meters: selected.map((b) => [b.beats, b.den]),
      warnings,
    },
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
