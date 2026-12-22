import {
  chords,
  major,
  scales,
  pc,
  note,
  transpose,
  harmony,
  tunings,
  intervals,
  type Pos,
} from "./theory";
import type { Question } from "./exercises";
type Choice = (
  title: string,
  answer: string,
  pool: string[],
  why: string,
) => void;
const frames = [
  [0, [-1, 3, 2, 0, 1, 0]],
  [9, [-1, 0, 2, 2, 2, 0]],
  [7, [3, 2, 0, 0, 0, 3]],
  [4, [0, 2, 2, 1, 0, 0]],
  [2, [-1, -1, 0, 2, 3, 2]],
] as const;
export function frameIds(root: number, index: number, cycle = 0) {
  const [open, shape] = frames[index];
  return shape.flatMap((f, i) =>
    f < 0 ? [] : [6 - i + "-" + (f + pc(root - open) + cycle * 12)],
  );
}
export function assessLesson(
  id: string,
  q: Question,
  p: Pos[],
  t: number[],
  seed: number,
  choice: Choice,
): boolean {
  const k = Math.abs(seed) % 3,
    root = [48, 50, 55][k],
    key = note(root);
  const show = (a: number[]) => a.map((n) => note(n, true)).join(" ");
  const seq = (title: string, a: number[], why: string, sound?: number[][]) => {
    if (!a.every((m) => p.some((x) => x.m === m)))
      throw Error("Target out of range");
    q.exact = true;
    q.format = "sequence";
    q.title = title;
    q.targets = a.map((n) => [n]);
    q.why = why;
    q.sound = sound ?? q.targets;
    q.hint = show(a);
  };
  function locate(title: string, positions: Pos[], why: string) {
    if (!positions.length) throw Error("Empty target");
    q.title = title;
    q.format = "positions";
    q.positions = positions;
    q.targets = [positions.map((x) => x.m)];
    q.why = why;
    q.hint = "Try string " + positions[0].s + ", fret " + positions[0].f;
  }
  const collection = (title: string, tones: number[], why: string) => {
    if (!tones.every((m) => p.some((x) => pc(x.m) === pc(m))))
      throw Error("Unavailable tone");
    q.format = "set";
    q.exact = false;
    q.title = title;
    q.targets = [tones];
    q.sound = [tones];
    q.why = why;
    q.hint = tones.map((n) => note(n)).join(" · ");
  };
  switch (id) {
    case "symmetric": {
      const options = ["Minor", "Major triad", "Diminished", "Augmented"],
        quality = options[seed % 4];
      q.ear = true;
      choice(
        "Hear the root, then name the triad.",
        quality,
        options,
        "The third and fifth are " +
          chords[quality].slice(1).join(" and ") +
          " semitones above the reference.",
      );
      q.sound = [[root], transpose(chords[quality], root)];
      break;
    }
    case "accidentals": {
      const pitch = [1, 3, 6, 8, 10][seed % 5];
      const flat = seed % 2 === 0;
      choice(
        "Respell " +
          note(pitch, false, flat) +
          " using a " +
          (flat ? "sharp" : "flat"),
        note(pitch, false, !flat),
        [1, 3, 6, 8, 10].map((n) => note(n, false, !flat)),
        "Both spellings occupy the same fret.",
      );
      q.sound = [[48 + pitch]];
      break;
    }
    case "seam": {
      const pairs=p.filter(x=>x.s===3&&p.some(y=>y.s===2&&y.f===x.f));
      const a=pairs[k];
      if(!a)throw Error("No G-to-B crossing in this fret range");
      const b=p.find(y=>y.s===2&&y.f===a.f)!;
      q.show=[a,b];
      q.sound=[[a.m,b.m]];
      choice("Open G to open B spans four semitones. What is the same-fret interval?", "Major third · 4 frets",["Major third · 4 frets","Perfect fourth · 5 frets","Perfect fifth · 7 frets","Octave · 12 frets"],"The open strings are G3 and B3. Every same-fret pair on those strings keeps this four-semitone interval.");
      break;
    }
    case "octaves": {
      const a = transpose([0, 2, 4], root - 5);
      seq(
        "Move " + show(a) + " up one octave. Keep the contour.",
        transpose(a, 12),
        "All three notes move twelve semitones.",
        a.map((n) => [n]),
      );
      break;
    }
    case "steps": {
      const d = [2, 3, 4][k];
      const from = 48;
      choice(
        "C to " + note(from + d, false, true) + " • count letters and frets",
        intervals[d] + " · " + d + " frets",
        [1, 2, 3, 4, 5].map((x) => intervals[x] + " · " + x + " frets"),
        "D is a second from C. E and E♭ are thirds.",
      );
      q.sound = [[48], [48 + d]];
      break;
    }
    case "stretch": {
      const fourth = seed % 2 === 0;
      choice(
        "Six semitones above " +
          key +
          " as " +
          (fourth ? "an augmented fourth" : "a diminished fifth"),
        note(root + 6, false, !fourth),
        [
          note(root + 6),
          note(root + 6, false, true),
          note(root + 5),
          note(root + 7),
        ],
        "Use four letter names for a fourth or five for a fifth.",
      );
      q.sound = [[root, root + 6]];
      break;
    }
    case "minor": {
      const family = ["Natural minor", "Harmonic minor", "Melodic minor"][k];
      const a = scales[family];
      seq(
        "Ascend degrees 5–6–7–8 in A " + family + ". Start at E4.",
        [64, 57 + a[5], 57 + a[6], 69],
        "Harmonic minor raises seven. Ascending melodic minor raises both six and seven.",
      );
      break;
    }
    case "five": {
      const a = 45 + [0, 2, 5][k];
      seq(
        note(a) +
          " minor pentatonic • play 4, add the blue passing tone, then 5. Start at " +
          note(a + 5, true),
        transpose([5, 6, 7], a),
        "The blue note divides the whole step into semitones.",
      );
      break;
    }
    case "positions": {
      const choices = p.filter(
        (a) =>
          major.includes(pc(a.m - root)) &&
          p.some((b) => b.m === a.m && b.f >= a.f + 4),
      );
      const a = choices[seed % choices.length];
      if (!a) throw Error("No shared tone");
      q.show = [a];
      const targets = p.filter((b) => b.m === a.m && b.f >= a.f + 4);
      locate(
        key +
          " major • mark all unisons of " +
          note(a.m, true) +
          " at least four frets higher in fret number.",
        targets,
        "A shared degree bridges positions without changing register.",
      );
      break;
    }
    case "degrees": {
      seq(
        key + " major • answer 3–5–6 with 5–2–1, ending at " + note(root, true),
        transpose([7, 2, 0], root),
        "Five frames the motion. Two resolves down to one.",
        transpose([4, 7, 9], root).map((n) => [n]),
      );
      break;
    }
    case "thirds":
    case "sevens":
    case "dark": {
      const quality = (
        id === "thirds"
          ? ["Minor", "Major triad", "Minor"]
          : id === "sevens"
            ? ["Maj7", "7", "m7"]
            : ["dim7", "m7♭5", "mMaj7"]
      )[k];
      collection(
        "Build " + key + " " + quality + " from its individual tones.",
        transpose(chords[quality], root),
        "Semitones above the root • " + chords[quality].join(" / "),
      );
      break;
    }
    case "top": {
      const a = [
        [55, 60, 64],
        [57, 60, 64],
        [55, 59, 64],
      ];
      q.sound = [[64], [64], [64]];
      q.title =
        "Keep E4 on top. Voice C, Am, Em using the closest G3 or A3 bass and a B3 or C4 inner voice.";
      q.format = "chord";
      q.exact = true;
      q.targets = a;
      q.hint = a.map(show).join(" → ");
      q.why = "The upper voice stays fixed while G–A–G moves below it.";
      if (a.flat().some((m) => !p.some((x) => x.m === m)))
        throw Error("Unavailable triad");
      break;
    }
    case "grips":
    case "links":
    case "windows": {
      const i =
        id === "windows" ? 1 : seed % (p.some((x) => x.f >= 13) ? 5 : 4);
      const adjusted = (j: number, cycle = 0) =>
        frameIds(0, j, cycle).map((id) => {
          const [s, f] = id.split("-").map(Number);
          return s + "-" + (f + tunings.Standard[6 - s] - t[6 - s]);
        });
      const a = p.filter((x) => adjusted(i).includes(x.id)),
        b = adjusted((i + 1) % 5, i === 4 ? 1 : 0);
      const frame = "CAGED"[i];
      const roots = a.filter((x) => pc(x.m) === 0);
      q.sound = [a.map((x) => x.m)];
      if (id === "grips") {
        q.show = a.filter((x) => pc(x.m) !== 0);
        locate(
          frame +
            " shape of C major • add every missing root to the highlighted non-root tones.",
          roots,
          "The frame is named after its open grip, even when moved.",
        );
      }
      if (id === "links") {
        q.show = a.filter((x) => !b.includes(x.id));
        locate(
          frame +
            " → " +
            "CAGED"[(i + 1) % 5] +
            " • mark every C root shared by these two frames.",
          roots.filter((x) => b.includes(x.id)),
          "Shared root positions let the hand relocate without losing the tonic.",
        );
      }
      if (id === "windows") {
        q.show = a;
        const d = [2, 5, 11][k];
        locate(
          "C major • add every degree " +
            (major.indexOf(d) + 1) +
            " in frets 3–5 around the A shape.",
          p.filter((x) => x.f >= 3 && x.f <= 5 && pc(x.m) === d),
          "The highlighted chord marks 1, 3 and 5. Fill the intervening scale degrees.",
        );
      }
      if (t.join() !== tunings.Standard.join())
        q.title += " (positions adjusted for tuning)";
      break;
    }
    case "shell": {
      const a = [
        [50, 53, 60],
        [43, 53, 59],
        [48, 52, 59],
      ];
      q.format = "chord";
      q.exact = true;
      q.title =
        "Build Dm7 → G7 → Cmaj7 shells with D3, G2, C3 basses. Keep the guide tones between E3 and C4.";
      q.targets = a;
      q.sound = a;
      q.hint = a.map(show).join(" → ");
      q.why = "F stays as C drops to B. Then B stays as F drops to E.";
      if (a.flat().some((m) => !p.some((x) => x.m === m)))
        throw Error("Unavailable shell");
      break;
    }
    case "cross": {
      const base = 48 + k;
      seq(
        "Play " +
          note(base) +
          "maj7 in rising order from " +
          note(base, true) +
          ". Cross a string at every attack.",
        transpose(chords.Maj7, base),
        "Each new string carries the next chord tone.",
      );
      q.cross = true;
      break;
    }
    case "keys": {
      const minor = seed % 2 === 1,
        scale = minor ? scales["Natural minor"] : major;
      const i = (seed >>> 3) % 7;
      collection(
        "Stack thirds on degree " +
          (i + 1) +
          " of " +
          key +
          (minor ? " natural minor" : " major"),
        harmony(root, scale)[i].tones,
        "Take alternate notes, wrapping around the scale.",
      );
      break;
    }
    case "roles": {
      const i = [0, 1, 4][k];
      choice(
        "In ii–V–I in " +
          key +
          " major, what does " +
          harmony(root)[i].roman +
          " do?",
        ["Resolve", "Prepare the dominant", "Pull to tonic"][k],
        ["Resolve", "Prepare the dominant", "Pull to tonic"],
        "The progression moves through preparation, dominant tension and arrival.",
      );
      q.sound = [1, 4, 0].map((j) => harmony(root)[j].tones);
      break;
    }
    case "secondary": {
      const i = [1, 4, 5][k],
        goal = harmony(root)[i];
      collection(
        "Build V7/" + goal.roman + " in " + key + " major",
        transpose(chords["7"], goal.tones[0] + 7),
        "Start a perfect fifth above the temporary target and add a dominant seventh formula.",
      );
      break;
    }
    case "borrow": {
      seq(
        key +
          " major • play the thirds of IV → iv, then the fifth of I. Start on " +
          note(root + 9, true),
        transpose([9, 8, 7], root),
        "The parallel minor subdominant supplies the lowered sixth.",
        [
          [root + 5, root + 9, root + 12],
          [root + 5, root + 8, root + 12],
          [root, root + 4, root + 7],
        ],
      );
      break;
    }
    case "center":
    case "bright":
    case "shadow":
    case "edge": {
      const name = (
        id === "center"
          ? ["Dorian", "Phrygian", "Mixolydian"]
          : id === "bright"
            ? ["Ionian", "Lydian", "Mixolydian"]
            : id === "shadow"
              ? ["Dorian", "Phrygian", "Aeolian"]
              : ["Locrian", "Locrian", "Locrian"]
      )[k];
      const scale = scales[name],
        steps =
          id === "edge"
            ? [6, 1, 0]
            : [scale[2], scale[3], scale[5], scale[6], 0];
      if (id === "center") {
        const tonic = [50, 52, 55][k];
        choice(
          "All natural notes with a repeated " +
            note(tonic) +
            " bass and phrases resolving to " +
            note(tonic) +
            ". Which mode?",
          name,
          ["Ionian", "Dorian", "Phrygian", "Mixolydian", "Aeolian"],
          "Identify the center before naming the parent key.",
        );
        q.sound = [0, 2, 4, 6, 0].map((i) => [tonic - 12, tonic + scale[i]]);
      } else
        seq(
          key +
            " " +
            name +
            " • play " +
            (id === "edge" ? "5–2–1" : "3–4–6–7–1") +
            " above " +
            note(root, true) +
            " and return to it.",
          transpose(steps, root),
          "The tonic stays fixed while characteristic degrees distinguish modes.",
        );
      break;
    }
    case "sus": {
      const formula = ["sus2", "sus4", "add9"][k];
      collection(
        "Build " + key + " " + formula + " • decide whether the third belongs.",
        transpose(chords[formula], root),
        "Only add9 retains the major third among these three colors.",
      );
      break;
    }
    case "upper": {
      collection(
        "Reduce " +
          key +
          "13 to four tones. Keep the root, guide tones and thirteenth.",
        transpose([0, 4, 10, 21], root),
        "Keep 1, 3, ♭7 and 13. Remove fifth, ninth and eleventh.",
      );
      break;
    }
    case "alter": {
      const flat = seed % 2 === 0;
      seq(
        "Resolve " +
          (flat ? "the flat ninth down" : "the sharp fifth up") +
          " of " +
          note(root + 7) +
          "7 to a chord tone of " +
          key +
          ". Play alteration and resolution above " +
          note(root, true) +
          ".",
        transpose(flat ? [8, 7] : [3, 4], root),
        "Move by semitone to the fifth or third of the tonic.",
      );
      break;
    }
    case "counter": {
      const v = [
        [root, root + 19],
        [root + 2, root + 17],
        [root + 4, root + 16],
      ];
      q.format = "chord";
      q.exact = true;
      q.targets = v;
      q.title =
        key +
        " major • bass 1–2–3 from " +
        note(root, true) +
        ", melody 5–4–3 from " +
        note(root + 19, true) +
        ". Play three dyads.";
      q.sound = v;
      q.hint = v.map(show).join(" → ");
      q.why = "The lower part climbs as the upper part descends.";
      if (v.flat().some((m) => !p.some((x) => x.m === m)))
        throw Error("Unavailable dyad");
      break;
    }
    case "inside": {
      const v = [
        [root + 5, root + 12],
        [root + 5, root + 11],
        [root + 4, root + 11],
      ];
      q.format = "chord";
      q.exact = true;
      q.targets = v;
      q.sound = v.map((a) => [...a, root + 16]);
      q.title =
        key +
        " major • keep " +
        note(root + 16, true) +
        " above ii9–V13–Imaj7. Play only the guide-tone pairs, starting on " +
        show(v[0]) +
        " and moving one voice down a semitone each time.";
      q.hint = v.map(show).join(" → ");
      q.why = "The seventh of ii falls first. The seventh of V falls next.";
      if (v.flat().some((m) => !p.some((x) => x.m === m)))
        throw Error("Unavailable guide tones");
      break;
    }
    case "motif": {
      const motif = [
        [0, 4, 2],
        [0, 7, 4],
        [0, 2, 5],
      ][k];
      seq(
        "Develop " +
          show(transpose(motif, 48)) +
          " by moving every pitch up a whole tone. Keep the contour.",
        transpose(motif, 50),
        "A sequence preserves interval sizes at a new pitch level.",
        transpose(motif, 48).map((m) => [m]),
      );
      break;
    }
    case "arc": {
      const a = harmony(root);
      const melody = root + 4;
      seq(
        "Harmonize repeated " +
          note(melody) +
          " as third, fifth, then root. Play the three chord roots in " +
          key +
          " major (any octave).",
        [root, root + 9, root + 4],
        "I → vi → iii gives one melody note three jobs.",
        [a[0].tones, a[5].tones, a[2].tones],
      );
      q.exact = false;
      break;
    }
    case "arrange": {
      const last = t[5] + 12;
      seq(
        "Compose a four-attack answer. Start on C3 bass, choose E3 or G3, answer with C4 or E4, then land on " +
          note(last, true) +
          " (first-string octave harmonic).",
        [48, 52, 60, last],
        "Bass → broken chord → upper melody → harmonic. Audio can only check pitch.",
      );
      q.allowed = [[48], [52, 55], [60, 64], [last]];
      q.hint = "Try C3 E3 C4 " + note(last, true);
      break;
    }
    default:
      return false;
  }
  if (q.format === "choice") q.hint = q.answer + " • " + q.why;
  return true;
}
