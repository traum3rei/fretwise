export type Song = {
  id: string;
  title: string;
  artist: string;
  genre: string;
  instrument: string;
  level: number;
  groups: number[];
  focus: string;
  link: string;
};
const newLevels =
  "https://polyphiatabs.com/collections/frontpage/products/polyphia-new-levels-new-devils-tabs";
const remember =
  "https://polyphiatabs.com/products/pre-order-polyphia-remember-that-you-will-die-tabs";
const grow =
  "https://www.sheethappenspublishing.com/collections/sheet-happens/products/chon-grow-complete-guitar-transcription";
const shape =
  "https://www.sheethappenspublishing.com/products/intervals-the-shape-of-colour-complete-guitar-transcription";
const justin = "https://www.justinguitar.com/songs/";
function song(
  title: string,
  artist: string,
  genre: string,
  level: number,
  groups: number[],
  focus: string,
  link: string,
  instrument = "Electric",
): Song {
  return {
    title,
    artist,
    genre,
    level,
    groups,
    focus,
    link,
    instrument,
    id: artist + "-" + title,
  };
}
// Tags describe practice applications. Alternative fingerings are suggestions.
export const songs = [
  song(
    "Blackbird",
    "The Beatles",
    "Folk",
    2,
    [0, 3, 4, 9],
    "Study the opening moving pairs against the repeated upper pulse. Try a hybrid version after the fingerstyle version.",
    justin + "the-beatles-blackbird-chords-tabs-guitar-lesson-sb-113",
    "Acoustic",
  ),
  song(
    "Come As You Are",
    "Nirvana",
    "Rock",
    1,
    [0, 1, 7, 9],
    "Isolate the opening low-string changes. As an optional variation replace the pick with controlled down and return thumb strokes.",
    justin + "nirvana-come-as-you-are-chords-tabs-guitar-lesson-bs-723",
  ),
  song(
    "Little Wing",
    "Jimi Hendrix",
    "Soul rock",
    3,
    [2, 3, 4, 10, 11],
    "Listen to the opening chord decorations. Keep one part ringing while the other moves. Compare fingers and hybrid picking.",
    justin + "jimi-hendrix-little-wing-1-3-chords-tabs-guitar-lesson-st-316",
  ),
  song(
    "Sweet Child O’ Mine",
    "Guns N’ Roses",
    "Rock",
    3,
    [0, 2, 10],
    "Match the high arrivals of the first solo to fretted targets before adding bends and vibrato.",
    justin +
      "guns-n-roses-sweet-child-o-mine-solo-1-chords-tabs-guitar-lesson-cs-010",
  ),
  song(
    "Playing God",
    "Polyphia",
    "Progressive",
    5,
    [3, 4, 8, 11],
    "Focus on the opening melody and the contrast between short chord hits and ringing harmonics.",
    remember,
    "Nylon",
  ),
  song(
    "Ego Death",
    "Polyphia",
    "Progressive",
    5,
    [1, 2, 5, 10, 11],
    "Isolate the final lead handoff. Compare pick direction through its fast crossings. Try sweeping only where adjacent notes allow.",
    remember,
  ),
  song(
    "The Audacity",
    "Polyphia",
    "Fusion",
    5,
    [3, 6, 7, 9],
    "Take the first syncopated groove. Try a thumb-and-pop reduction or tap a treble response against the bass.",
    remember,
  ),
  song(
    "G.O.A.T.",
    "Polyphia",
    "Progressive",
    4,
    [3, 6, 8, 9, 11],
    "Work on the main hook in layers. Separate the harmonic punctuations and try tapping the upper line independently.",
    newLevels,
  ),
  song(
    "O.D.",
    "Polyphia",
    "Progressive",
    5,
    [1, 3, 5, 11],
    "Take one rapid flourish after the opening pulse. Compare a compact directional rake with alternate strokes.",
    newLevels,
  ),
  song(
    "Nasty",
    "Polyphia",
    "Fusion",
    4,
    [0, 7, 9, 11],
    "Use the opening rhythmic figure for a muted thumb interpretation. Preserve the spaces and accents.",
    newLevels,
  ),
  song(
    "Story",
    "CHON",
    "Math rock",
    4,
    [1, 2, 3, 9],
    "Practice the opening phrase slowly. Mark which string changes can be taken by a spare finger.",
    grow,
  ),
  song(
    "Perfect Pillow",
    "CHON",
    "Math rock",
    4,
    [0, 1, 5, 9],
    "Separate one bright opening arpeggio into adjacent and skipped crossings. Try a short sweep through the adjacent portion.",
    grow,
  ),
  song(
    "Libra",
    "Intervals",
    "Progressive",
    4,
    [1, 2, 10],
    "Use the first lead statement to contrast articulated attacks and smoothly joined notes.",
    shape,
  ),
  song(
    "Sure Shot",
    "Intervals",
    "Progressive",
    4,
    [0, 1, 10],
    "Choose a short lead response. Check whether fast bursts still land exactly on the next accent.",
    shape,
  ),
];
