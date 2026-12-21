export const pc = (n: number) => ((n % 12) + 12) % 12;
export const names = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
const flats = "C D♭ D E♭ E F G♭ G A♭ A B♭ B".split(" ");
export const note = (m: number, oct = false, flat = false) =>
  (flat ? flats : names)[pc(m)] + (oct ? Math.floor(m / 12) - 1 : "");
export function midi(s: string) {
  const a = /^([A-G])([#♯b♭]*)(-?\d+)$/.exec(s);
  if (!a) throw Error("Use scientific names like E2 or Bb3");
  return (
    12 * (1 + Number(a[3])) +
    names.indexOf(a[1]) +
    [...a[2]].reduce((n, c) => n + ("#♯".includes(c) ? 1 : -1), 0)
  );
}
export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export function pitch(f: number) {
  const x = 69 + 12 * Math.log2(f / 440),
    m = Math.round(x);
  return { m, cents: Math.round((x - m) * 100) };
}
export const intervals = [
  "Unison",
  "Minor 2nd",
  "Major 2nd",
  "Minor 3rd",
  "Major 3rd",
  "Perfect 4th",
  "Tritone",
  "Perfect 5th",
  "Minor 6th",
  "Major 6th",
  "Minor 7th",
  "Major 7th",
  "Octave",
  "Minor 9th",
  "Major 9th",
  "Minor 10th",
  "Major 10th",
  "Perfect 11th",
  "Augmented 11th",
  "Perfect 12th",
  "Minor 13th",
  "Major 13th",
];
export const major = [0, 2, 4, 5, 7, 9, 11];
export const modes = [
  "Ionian",
  "Dorian",
  "Phrygian",
  "Lydian",
  "Mixolydian",
  "Aeolian",
  "Locrian",
];
export const scales: Record<string, number[]> = {
  Major: major,
  "Natural minor": [0, 2, 3, 5, 7, 8, 10],
  "Harmonic minor": [0, 2, 3, 5, 7, 8, 11],
  "Melodic minor": [0, 2, 3, 5, 7, 9, 11],
  "Major pentatonic": [0, 2, 4, 7, 9],
  "Minor pentatonic": [0, 3, 5, 7, 10],
  Blues: [0, 3, 5, 6, 7, 10],
  ...Object.fromEntries(
    modes.map((k, i) => [
      k,
      major.map((_, j) => pc(major[(i + j) % 7] - major[i])),
    ]),
  ),
};
export const chords: Record<string, number[]> = {
  "Major triad": [0, 4, 7],
  Minor: [0, 3, 7],
  Diminished: [0, 3, 6],
  Augmented: [0, 4, 8],
  Maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  "7": [0, 4, 7, 10],
  "m7♭5": [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  mMaj7: [0, 3, 7, 11],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  add9: [0, 4, 7, 14],
  "6": [0, 4, 7, 9],
  "9": [0, 4, 7, 10, 14],
  "11": [0, 4, 7, 10, 14, 17],
  "13": [0, 4, 7, 10, 14, 17, 21],
  "7♭9": [0, 4, 7, 10, 13],
  "7♯9": [0, 4, 7, 10, 15],
  "7♯5": [0, 4, 8, 10],
};
export const triads = ["Major triad", "Minor", "Diminished", "Augmented"],
  sevenths = ["Maj7", "m7", "7", "m7♭5", "dim7", "mMaj7"];
export const transpose = (a: number[], d: number) => a.map((n) => n + d);
export function invert(a: number[], n = 1) {
  const b = [...a];
  while (n-- > 0 && b.length) {
    let x = b.shift()!;
    while (x <= b[b.length - 1]) x += 12;
    b.push(x);
  }
  return b;
}
export function spell(root: number, a: number[], key = "") {
  const letters = "CDEFGAB",
    tonic = note(root, false, [1, 3, 5, 8, 10].includes(pc(root)));
  const steps =
    key === "dim7" || key === "7♯9"
      ? [0, 2, 4, 6, 8]
      : a.length === 7 && a[6] < 12
        ? a.map((_, i) => i)
        : a.map(
            (x) =>
              Math.floor(x / 12) * 7 +
              [
                0,
                1,
                1,
                2,
                2,
                3,
                key === "Diminished" || key === "m7♭5" ? 4 : 3,
                4,
                key === "Augmented" || key === "7♯5" ? 4 : 5,
                5,
                6,
                6,
              ][pc(x)],
          );
  return a.map((x, i) => {
    const l = letters[(letters.indexOf(tonic[0]) + steps[i]) % 7],
      d = pc(root + x - names.indexOf(l) + 6) - 6;
    return l + (d < 0 ? "♭" : "♯").repeat(Math.abs(d));
  });
}
export function harmony(r: number, s = major) {
  return s.map((x, i) => {
    const tones = [0, 2, 4].map(
      (j) => r + s[(i + j) % s.length] + 12 * Math.floor((i + j) / s.length),
    );
    const q =
      triads.find(
        (k) => String(chords[k]) === String(transpose(tones, -tones[0])),
      ) || "Other";
    const roman = ["I", "II", "III", "IV", "V", "VI", "VII"][i] || "?";
    return {
      tones,
      q,
      roman:
        (["Minor", "Diminished"].includes(q) ? roman.toLowerCase() : roman) +
        (q === "Diminished" ? "°" : q === "Augmented" ? "+" : ""),
      role: [
        "Tonic",
        "Predominant",
        "Tonic",
        "Predominant",
        "Dominant",
        "Tonic",
        "Dominant",
      ][i],
    };
  });
}
export const distance = (a: number[], b: number[]) =>
  a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0);
export function closest(a: number[], b: number[]) {
  return b
    .flatMap((_, i) =>
      [-24, -12, 0, 12, 24].map((d) => transpose(invert(b, i), d)),
    )
    .sort((x, y) => distance(a, x) - distance(a, y))[0];
}
export const tunings: Record<string, number[]> = {
  Standard: [40, 45, 50, 55, 59, 64],
  "Drop D": [38, 45, 50, 55, 59, 64],
  DADGAD: [38, 45, 50, 55, 57, 62],
  "Open G": [38, 43, 50, 55, 59, 62],
  "Half step down": [39, 44, 49, 54, 58, 63],
};
export type Pos = { s: number; f: number; m: number; id: string };
export function board(t: number[], lo = 0, hi = 24, strings = "123456") {
  return t.flatMap((n, i) =>
    strings.includes(String(t.length - i))
      ? Array.from({ length: hi - lo + 1 }, (_, j) => ({
          s: t.length - i,
          f: j + lo,
          m: n + j + lo,
          id: t.length - i + "-" + (j + lo),
        }))
      : [],
  );
}
export function voicing(p: Pos[], tones: number[]) {
  const target = tones.map(pc);
  function search(a: Pos[]): Pos[] | undefined {
    if (a.length === target.length) return a;
    for (const x of p) {
      if (
        pc(x.m) !== target[a.length] ||
        a.some(
          (y) =>
            y.s === x.s ||
            y.m >= x.m ||
            (x.f && y.f && Math.abs(y.f - x.f) > 4),
        )
      )
        continue;
      const found = search([...a, x]);
      if (found) return found;
    }
  }
  return search([]);
}
export function inversionOf(notes: number[], root: number, formula: number[]) {
  if (!notes.length) return -1;
  const bass = pc(Math.min(...notes) - root);
  return formula.findIndex((n) => pc(n) === bass);
}
export function degreeOf(m: number, r: number, scale: number[]) {
  return scale.findIndex((n) => pc(n) === pc(m - r)) + 1;
}
export function intervalName(semitones: number, number?: number) {
  if (number === undefined)
    return intervals[semitones] ?? semitones + " semitones";
  const degree = (number - 1) % 7,
    perfect = [0, 3, 4].includes(degree);
  const delta = semitones - major[degree] - 12 * Math.floor((number - 1) / 7);
  const quality =
    delta === 0
      ? perfect
        ? "Perfect"
        : "Major"
      : delta === -1 && !perfect
        ? "Minor"
        : delta > 0
          ? "Augmented"
          : "Diminished";
  return (
    quality +
    " " +
    number +
    ([11, 12, 13].includes(number % 100)
      ? "th"
      : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[
          number % 10
        ] || "th")
  );
}
