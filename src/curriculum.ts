import { type Kind, type Config } from "./exercises";
import { scales, transpose } from "./theory";
export type Block =
  | { type: "explain"; title: string; text: string; why?: string }
  | {
      type: "exercise";
      title: string;
      kind: Kind;
      prompt: string;
      config: Partial<Config>;
    }
  | {
      type: "diagram";
      title: string;
      notes: number[][];
      mode?: "compare" | "degrees" | "inversion";
      labels?: string[];
    }
  | { type: "listen"; title: string; notes: number[][]; prompt: string }
  | { type: "guided"; title: string; prompt: string }
  | { type: "apply"; title: string; prompt: string }
  | { type: "checkpoint"; title: string; prompt: string; answer: string };
export type Lesson = {
  id: string;
  title: string;
  goal: string;
  text: string;
  task: string;
  kind: Kind;
  example: number[][];
  config: Partial<Config>;
  blocks: Block[];
};
function l(
  id: string,
  title: string,
  goal: string,
  text: string,
  task: string,
  kind: Kind,
  notes: number[] | number[][],
  config: Partial<Config> = {},
): Lesson {
  return {
    id,
    title,
    goal,
    text,
    task,
    kind,
    example:
      typeof notes[0] === "number"
        ? (notes as number[]).map((n) => [n])
        : (notes as number[][]),
    config: { ...config, assessment: id },
    blocks: [
      { type: "explain", title: "Hear the idea", text, why: goal },
      {
        type: "diagram",
        title: "See it on the neck",
        notes:
          typeof notes[0] === "number"
            ? (notes as number[]).map((n) => [n])
            : (notes as number[][]),
        mode: "compare",
      },
      {
        type: "listen",
        title: "Listen for the change",
        notes:
          typeof notes[0] === "number"
            ? (notes as number[]).map((n) => [n])
            : (notes as number[][]),
        prompt: "Sing the root, then name the note or voice that moves.",
      },
      { type: "guided", title: "Try it on guitar", prompt: task },
      {
        type: "exercise",
        title: "Check your recall",
        kind,
        prompt: task,
        config: { ...config, random: true },
      },
      {
        type: "apply",
        title: "Make it musical",
        prompt:
          "Move this idea to another key and finish with a two-bar phrase.",
      },
    ],
  };
}
export const courses = [
  {
    title: "Fretboard mastery",
    intro: "Map the neck and find any note with confidence.",
    lessons: [
      l(
        "open",
        "Open strings as landmarks",
        "Use open strings to find notes horizontally and vertically.",
        "The six open strings are E A D G B E from low to high. Each fret raises a pitch by one semitone. Most adjacent strings are five semitones apart, while G to B is four. These fixed anchors let you locate a pitch in two ways. For example, open A and E-string fret five are the same A, even though their timbre differs. A pitch repeats at fret twelve one octave above its open string. Learn the sound and position together so the neck becomes a connected map.",
        "Pluck open A, then E-string fret five. Listen for the same pitch and compare the attack. Find D on the A string, then find its octave on G. Name the string before you move your hand. Repeat beginning from D and G, not just E and A.",
        "Name the note",
        [40, 45, 50, 55, 59, 64],
        { hi: 0,random:true },
      ),
      l(
        "naturals",
        "Natural note landmarks and semitone gaps",
        "Predict note locations from letter names.",
        "Across one string, natural letters rise by two frets except E to F and B to C, which rise by one. On A, B is fret two, C fret three, and D fret five. A sharp or flat occupies the fret between two naturals, except where the naturals are already adjacent. This pattern is more useful than counting every fret from the open string.",
        "On the A string, say and play A, C, E, F, A. Then start on D and find F, G, B. Cover the fretboard, say the target first and land without sliding. Move to the D string and use the same letter relationships, beginning at D.",
        "Locate a note",
        [45, 47, 48, 50, 52, 53, 55, 57],
        { strings: "5",lo:0,hi:12,random:true },
      ),
      l(
        "accidentals",
        "Sharps, flats & direction",
        "Translate a pitch between two spellings.",
        "Raising C a fret gives C sharp. Lowering D a fret gives D flat. These names describe the same sound in equal temperament but preserve different letter relationships. In D major the leading tone is C sharp because D already names the tonic.",
        "Play C–C♯–D on string two, then D–D♭–C. Name every pitch aloud. Repeat from G and listen for the equal steps.",
        "Find all",
        [60, 61, 62, 62, 61, 60],
        { root: 1,lo:0,hi:12,random:true },
      ),
      l(
        "seam",
        "The G to B crossing",
        "Predict how a shape changes across strings.",
        "Moving one string toward the treble at the same fret normally adds five semitones. G to B adds only four. Any note moved across that boundary needs one extra fret toward the bridge to preserve the same interval.",
        "Compare adjacent-string pitches at the same fret. E→A, A→D and D→G each rise five semitones, while G→B rises four. To preserve a perfect fourth across an ordinary crossing, move one fret lower on the next string. Across G→B, the strings already differ by four semitones, so use the same fret. This is the reason familiar shapes shift at only one boundary.",
        "At frets 3, 5 and 8, play a note on G and the note one string higher on B at the same fret. Hear the perfect third. Then compare a note on D with G at the same fret and add one fret on G to make a perfect fourth. Predict first, play second. Repeat in reverse direction.",
        "String gap",
        [50, 52, 55, 57, 59, 62, 64, 67, 69, 71],
      ),
      l(
        "unison",
        "Same pitch, different color",
        "Locate unisons on adjacent and distant strings.",
        "The same MIDI pitch can be played in multiple places. For example B3 is open on string 2, fret 4 on string 3 and fret 9 on string 4. These positions are pitch-equivalent but their timbre, sustain and available neighboring notes differ. The G-to-B crossing changes the usual shape by one fret. Equivalent positions let a melody stay close to a chord voicing, use an open string, or avoid an awkward shift.",
        "Play B3 at all three positions. Sustain each against the open B string and listen for tuning beats. Then play G3 at string 3 fret 0 and string 4 fret 5. Choose the position that makes a short G–A–B melody easiest to phrase, and explain why.",
        "Same pitch",
        [59, 59, 59, 55, 57, 59],
      ),
      l(
        "octaves",
        "Octave geometry",
        "Project a melody into a higher register.",
        "An octave is always twelve semitones, but its fretboard shape depends on which strings it crosses. From a low E or A string, the common octave is two strings higher and two frets forward. From D to B, or when the route crosses the G-to-B tuning seam, the shape needs three frets. On one string the octave is twelve frets higher. Check each shape by matching the pitch class and hearing the doubled frequency.",
        "Find G2 at E-string fret 3. Locate G3 on D-string fret 5 and G4 on high E fret 3. Then begin on G-string fret 0 and find its octave on B-string fret 3. Play each pair together, then move both notes up two frets without changing the interval.",
        "Octaves",
        [43, 55, 67, 55, 59, 57, 69],
      ),
      l(
        "map",
        "Across the whole neck",
        "Recall a pitch class in several registers.",
        "The neck is a grid of semitone steps. Each string advances chromatically by fret, open-string pitches anchor the vertical direction, and fret twelve reproduces each open-string pitch class an octave higher. Across most adjacent strings, a pitch can be mapped by adding five semitones at the same fret; across G to B add four. Combine these rules to reach unfamiliar pitches, then confirm by octave or unison. Open strings and frets above twelve are part of the same map.",
        "Choose C, F or G. Find it on strings 6 through 1 below fret 12, naming the nearest open-string anchor and fret distance. Continue to fret 12–17, then choose one note and find a second playable location. Finish by creating a two-string melody in that pitch class without using the same string twice.",
        "Find all",
        [48, 53, 55, 60, 65, 67, 72],
        { hi: 24, random: true,strings:"All" },
      ),
    ],
  },
  {
    title: "Intervals",
    intro: "Hear and build the distances between notes.",
    lessons: [
      l(
        "steps",
        "Intervals as measured relationships",
        "Separate interval number from interval quality.",
        "An interval names the distance between two notes. Count letter names inclusively for its number, then count semitones for quality. C to E is a third spanning four semitones. C to E♭ is also a third, spanning three. The first is major and the second minor. This distinction explains why a fret distance alone cannot spell an interval correctly. On guitar, a root held on one string gives a clear reference while the upper voice changes.",
        "Hold C at fret 3 on the A string. Play E at fret 2 on the D string, then E♭ at fret 1. Sing each upper pitch before playing it. Repeat from G on the low E string, first with B, then B♭. Say both the interval number and quality.",
        "Measure interval",
        [48, 50, 52, 48, 50, 51],
        { interval: 3 },
      ),
      l(
        "stretch",
        "Perfect, augmented & diminished",
        "Spell the tritone in two ways.",
        "A perfect fourth spans five frets and a perfect fifth seven. Widen the fourth or narrow the fifth and both occupy six frets. F♯ above C is an augmented fourth, G♭ a diminished fifth. Letter choice reveals which voice moved.",
        "On adjacent strings build C–F, raise F, then resolve up to G. Reverse from G and name the lowered fifth.",
        "Build interval",
        [48, 53, 54, 55],
        { interval: 6 },
      ),
      l(
        "mirror",
        "Interval inversions",
        "Predict an interval after exchanging voices.",
        "Lift the lower note one octave. Semitone distances sum to twelve and simple interval numbers to nine. A major third becomes a minor sixth. Perfect stays perfect and augmented swaps with diminished.",
        "Play E under G, then G under the next E. Repeat on strings three and two with the crossing correction.",
        "Invert interval",
        [
          [52, 55],
          [55, 64],
        ],
        { interval: 3 },
      ),
      l(
        "compound",
        "Beyond the octave",
        "Build compound colors without losing the root.",
        "A ninth is a second plus an octave. Adding seven to the interval number counts the shared octave boundary once. A major ninth spans fourteen frets. Spreading a close rub often makes both voices easier to hear.",
        "Sustain open D and play E on the first string. Compare the ninth with the adjacent E on the D string.",
        "Play interval",
        [50, 64],
        { interval: 14 },
      ),
      l(
        "ear",
        "Rest & friction",
        "Recognize interval tension by ear.",
        "A fifth has many closely aligned overtones. A minor second puts fundamentals close enough for audible beating. Register and harmony change the effect, so compare both intervals over the same drone before judging their stability.",
        "Record a fifth, fourth and minor second in random order. Sing the top note from the root and check it on a second string.",
        "Hear interval",
        [
          [48, 55],
          [48, 49],
          [48, 53],
          [48, 55],
        ],
        { random: true, shuffleIntervals: true },
      ),
    ],
  },
  {
    title: "Scales & degrees",
    intro: "Turn scale patterns into melodic choices.",
    lessons: [
      l(
        "major",
        "Major scale architecture",
        "Construct a key from its step pattern.",
        "Whole, whole, half, whole, whole, whole, half divides the octave into two matching four-note groups separated by a tone. The last half step pulls degree seven toward home. Four often leans down to three.",
        "Build G major on one string. Stop at degree seven and sing the arrival. Repeat across three strings with the same rhythm.",
        "Build scale",
        transpose(scales.Major, 55),
        { root: 7 },
      ),
      l(
        "minor",
        "Three minor sounds",
        "Choose sixths and sevenths for a minor melody.",
        "Natural minor lowers three, six and seven from major. Harmonic minor raises seven back for a stronger dominant, leaving a three-semitone gap from six. Ascending melodic minor raises six too, smoothing that gap. Jazz usage keeps this form descending.",
        "Over A minor compare F G A, F G♯ A and F♯ G♯ A. Choose one line to approach an E7 chord.",
        "Missing degree",
        [57, 59, 60, 62, 64, 65, 68, 69],
        { root: 9, scale: "Harmonic minor" },
      ),
      l(
        "five",
        "Pentatonics & blue notes",
        "Remove and restore tension deliberately.",
        "Major pentatonic drops four and seven, eliminating both semitone pairs. Start the same collection on six for relative minor pentatonic. In minor blues a lowered fifth links four to five chromatically. Its destination gives the passing pitch meaning.",
        "Loop A C D E G. Insert E♭ between D and E on every second pass, then try resolving down instead.",
        "Play scale",
        [45, 48, 50, 51, 52, 55, 57],
        { root: 9, scale: "Blues" },
      ),
      l(
        "positions",
        "Breaking out of boxes",
        "Connect positions using a shared degree.",
        "A box is one allocation of scale tones to strings. Slide along one string to a common target, then redistribute the next few degrees vertically. Listening for the same scale function lets you change position without restarting at one.",
        "Play 1 2 3 on one string, slide to 5 and return through 4 3 2 on another string group. Continue above fret twelve.",
        "Shift position",
        [48, 50, 52, 55, 53, 52, 50],
        { hi: 17 },
      ),
      l(
        "degrees",
        "Writing with degrees",
        "Use stable notes to frame motion.",
        "One, three and five outline the tonic. Two can delay one, and six can approach five. A phrase gains direction when you choose the final stable tone before filling the route.",
        "Write two bars ending 2–1. Transpose by degree to D and F, keeping the contour intact.",
        "Scale degree",
        [52, 55, 57, 55, 53, 52, 50, 48],
        { random: true },
      ),
    ],
  },
  {
    title: "Triads",
    intro: "Build three-note harmony across string groups.",
    lessons: [
      l(
        "thirds",
        "Build a triad from root, third and fifth",
        "Change chord quality by moving one voice.",
        "A triad combines a root, a third and a fifth. A major triad uses intervals 0, 4 and 7 semitones. A minor triad uses 0, 3 and 7. The root and fifth stay fixed while the third moves by one fret. This is why the third carries much of the major or minor character. On strings 5, 4 and 3, C major can be played as C3, E2, G0; lower E to E♭ one fret and the sound becomes minor.",
        "Play C and G together, then add E on the D string. Lower only E by one fret and listen to the change. Find the same C major and C minor on strings 4–3–2. Name each chord tone before playing it, then create a two-beat rhythm alternating the qualities.",
        "Build triad",
        [
          [48, 52, 55],
          [48, 51, 55],
        ],
        { quality: "Minor" },
      ),
      l(
        "symmetric",
        "Symmetric triads",
        "Hear how the fifth changes stability.",
        "Two minor thirds stack into a diminished fifth. Two major thirds make an augmented fifth. The augmented shape divides the octave equally so each inversion repeats the same distances, leaving the bass and context to suggest a root.",
        "Move C minor to C diminished by lowering G. Move C major to C augmented by raising G. Resolve that raised voice to A.",
        "Triad quality",
        [
          [48, 51, 54],
          [48, 52, 56],
          [48, 52, 57],
        ],
        { quality: "Augmented", shuffleChords: true },
      ),
      l(
        "turn",
        "Roots & inversions",
        "Identify bass function on each string group.",
        "The root names a chord even when another tone sits below it. A third in the bass makes first inversion, a fifth makes second. Moving the lowest voice above the others cycles through these orders.",
        "On strings 3–2–1 play G C E, then C E G, then E G C. Find the nearest F shape from each grip.",
        "Inversion",
        [
          [55, 60, 64],
          [60, 64, 67],
          [64, 67, 72],
        ],
      ),
      l(
        "top",
        "Melody on top",
        "Harmonize a line with adjacent shapes.",
        "Choose a top note first. It can act as root, third or fifth in different triads. Keeping the same upper voice while changing the lower pair makes the harmony move underneath a sustained melody.",
        "Hold high E over C, A minor and E minor. Pick each grip upward, letting the last note ring over the change.",
        "Fit a melody",
        [
          [55, 60, 64],
          [57, 60, 64],
          [55, 59, 64],
        ],
      ),
    ],
  },
  {
    title: "CAGED",
    intro: "Link familiar grips through shared roots.",
    lessons: [
      l(
        "grips",
        "Five movable frames",
        "Locate the root strings in C A G E D.",
        "Open C and A have their main low root on string five, G and E on six, D on four. Imagine the nut as a movable finger. Every sounding string must travel the same number of frets to retain quality.",
        "Move open E up one fret including its open strings. Keep just the top three notes of the resulting F barre. Name their functions.",
        "Chord tones",
        [
          [48, 52, 55, 60, 64],
          [45, 52, 57, 61, 64],
          [43, 47, 50, 55, 59, 67],
          [40, 47, 52, 56, 59, 64],
          [50, 57, 62, 66],
        ],
        { root: 5, hi: 15 },
      ),
      l(
        "links",
        "Linking the five positions",
        "Follow a single chord through overlapping frames.",
        "For C major the open C frame shares string five fret three with the A frame. The A frame shares its octave on string three fret five with the G frame. Continue G to E to D and the C frame returns an octave higher.",
        "In Explore trace C through all five frames. Play only root pairs, then add a third at each connection.",
        "Find all",
        [48, 60, 60, 72],
        { hi: 15 },
      ),
      l(
        "windows",
        "From frame to scale",
        "Use a grip as a window into the key.",
        "A major frame marks one, three and five. Fit two between one and three, four above three and six and seven below the next root. Different scales can contain the same triad, so a grip alone cannot choose the surrounding color.",
        "Around the A frame for C, play a short major run then lower seven for Mixolydian. Finish on a different triad inversion.",
        "Shift position",
        [48, 50, 52, 53, 55, 57, 59, 60],
        { lo: 2, hi: 10 },
      ),
    ],
  },
  {
    title: "Seventh chords",
    intro: "Color triads with a fourth voice.",
    lessons: [
      l(
        "sevens",
        "Major, minor & dominant",
        "Separate seventh quality from triad quality.",
        "Major seven adds eleven semitones above a major root. Dominant seven lowers that last pitch by one. Lower the third too and the result is minor seven. In a dominant chord the third and seventh form a tritone with strong resolution tendencies.",
        "Play Cmaj7 to C7 to Cm7. Sing the changing voice on each transition and leave the bass untouched.",
        "Build seventh",
        [
          [48, 52, 55, 59],
          [48, 52, 55, 58],
          [48, 51, 55, 58],
        ],
        { quality: "7" },
      ),
      l(
        "dark",
        "Half and fully diminished",
        "Recognize symmetric and asymmetric sevenths.",
        "Half diminished adds a minor seventh to a diminished triad. Fully diminished lowers it again to nine semitones, spelled as a diminished seventh. A minor-major seventh instead pairs a minor triad with an upward leading tone.",
        "Arpeggiate B D F A then B D F A♭. Resolve to C E♭ G B and hear how B now leans upward.",
        "Missing tone",
        [
          [47, 50, 53, 57],
          [47, 50, 53, 56],
          [48, 51, 55, 59],
        ],
        { quality: "m7♭5", root: 11 },
      ),
      l(
        "shell",
        "Shells & guide tones",
        "Connect seventh chords with three voices.",
        "Root, third and seventh give a shell. The perfect fifth adds little quality information here. In Dm7 to G7 the F stays and C falls to B. Into Cmaj7 the F falls to E while B stays. Sorting upper notes separately from roots makes the change economical.",
        "Play each bass with the thumb, then the guide tones together. Reverse their register and try the full dominant with its third underneath.",
        "Voice a chord",
        [
          [50, 53, 60],
          [43, 53, 59],
          [48, 52, 59],
        ],
        { quality: "7", root: 7, inv: 1 },
      ),
    ],
  },
  {
    title: "Arpeggios",
    intro: "Thread chord tones through a moving line.",
    lessons: [
      l(
        "broken",
        "Broken chords",
        "Hear a grip as a sequence of destinations.",
        "An arpeggio distributes chord tones in time. Ascending root third fifth states the triad directly. Adding the seventh makes the line identify the underlying chord more precisely, even without accompaniment.",
        "Play A C E G ascending, then G E A C. Allow overlap on separate strings and compare with a muted single-string version.",
        "Finish arpeggio",
        [45, 48, 52, 55, 52, 48],
        { quality: "m7", root: 9 },
      ),
      l(
        "cross",
        "Crossing strings",
        "Keep contour independent of picking order.",
        "Ascending strings need not produce ascending pitches. A fretted note can sit above the next open string. Assign successive chord tones to separate strings for a harp effect and slide along one voice to connect the next position.",
        "Map C E G B twice. First stay near fret five, then shift after G and continue from B up to the next C.",
        "Play arpeggio",
        [48, 52, 55, 59, 60, 64, 67, 71],
        { quality: "Maj7", exact: true },
      ),
      l(
        "aim",
        "Landing on changes",
        "Aim at the third on each new downbeat.",
        "Scale neighbors connect arpeggio fragments. Their timing determines whether a phrase describes the key generally or spells a progression. A third on the change immediately tells the listener whether the new harmony is major or minor.",
        "Loop Dm G C. Land on F B E, approaching each from one scale step above. Displace the approach by an eighth note.",
        "Target tones",
        [55, 53, 60, 59, 53, 52],
      ),
    ],
  },
  {
    title: "Harmony",
    intro: "Understand why chords move and resolve.",
    lessons: [
      l(
        "keys",
        "Building a key",
        "Harmonize major and natural minor by thirds.",
        "Stack every other scale note from each degree. Major gives I ii iii IV V vi vii°. Relative minor starts on vi and shares that collection. Parallel minor keeps the tonic and changes degrees three, six and seven. Raising seven in minor turns v into V.",
        "In C play each triad, then start the cycle on A. Compare A minor with A major by singing each changed note.",
        "Harmonize",
        [
          [48, 52, 55],
          [50, 53, 57],
          [52, 55, 59],
          [53, 57, 60],
          [55, 59, 62],
          [57, 60, 64],
          [59, 62, 65],
        ],
      ),
      l(
        "roles",
        "Function & cadence",
        "Group chords by the motion they encourage.",
        "Tonic gives rest. Predominants such as ii and IV prepare the dominant. V or vii° points back to I. Ending on V suspends the phrase in a half cadence. V to vi redirects that expectation in a deceptive cadence.",
        "Play I vi IV V twice. Land on I first and vi next. Keep the tempo identical to isolate the harmonic surprise.",
        "Function",
        [
          [48, 52, 55],
          [45, 48, 52],
          [41, 45, 48],
          [43, 47, 50],
          [45, 48, 52],
        ],
      ),
      l(
        "secondary",
        "Temporary gravity",
        "Build a dominant for a chord inside the key.",
        "A secondary dominant treats a local target as a temporary tonic. In C, D7 leads to G because its F sharp rises to G. Write V7/V to show the relationship. A passing tonicization needs no lasting change of key.",
        "Replace D minor before G with D7. Play F F♯ G above it and return to C. Repeat with E7 into A minor.",
        "Secondary dominant",
        [
          [50, 54, 57, 60],
          [43, 55, 59],
          [48, 52, 60],
        ],
      ),
      l(
        "borrow",
        "Borrowed harmony",
        "Color a major progression with parallel minor.",
        "Modal interchange imports a chord from a mode with the same center. IV to iv to I in C borrows F minor from C minor. Its A flat makes a chromatic A A♭ G descent while C can stay fixed.",
        "Arrange C F Fm C with C on top. Repeat with the chromatic descent on top and decide which voice tells the story.",
        "Borrowed chord",
        [
          [48, 52, 55],
          [53, 57, 60],
          [53, 56, 60],
          [52, 55, 60],
        ],
        { random: true },
      ),
    ],
  },
  {
    title: "Modes",
    intro: "Build modal color around a tonal center.",
    lessons: [
      l(
        "dorian",
        "Dorian: minor with a raised sixth",
        "Hear the natural sixth pull against a minor tonic.",
        "A natural-minor scale has a flat sixth. Dorian raises only that degree, so its formula is 1 2 ♭3 4 5 6 ♭7. The raised sixth makes a major IV triad available while the tonic remains minor. Over D, compare B♭ in natural minor with B natural in Dorian. The note is useful when it resolves to A or rests over G major.",
        "Play D natural minor then D Dorian against the same D drone. Locate B♭ on fret 6 and B natural on fret 7 of the low E string. Sing the raised sixth. Play Dm–G and compare Dm–Gm. Improvise a two-bar phrase ending on D. Repeat in A Dorian and name the raised sixth F♯.",
        "Build scale",
        [50, 52, 53, 55, 57, 58, 60, 62, 62, 64, 65, 67, 69, 71, 72, 74],
        { root: 2, scale: "Dorian", random: true },
      ),

      l(
        "center",
        "Center before collection",
        "Distinguish a mode from its parent major.",
        "The white notes can support C Ionian, D Dorian or A Aeolian. Starting on D alone does little if every bass motion resolves to C. Sustain D, repeat A minor to D minor and finish melodic phrases on D to establish a new hierarchy.",
        "Record a D drone. Play a C major phrase unchanged, then redirect its ending to D. Compare the role of B in each phrase.",
        "Name the scale",
        [50, 52, 53, 55, 57, 59, 60, 62],
        { root: 2, scale: "Dorian" },
      ),
      l(
        "bright",
        "Ionian, Lydian & Mixolydian",
        "Contrast three major centers.",
        "Ionian sets the major reference. Lydian raises four and allows a major II over a tonic pedal. Mixolydian lowers seven and brings in major ♭VII. Avoid a strong cadence to the parent key while introducing that new chord.",
        "Over C, alternate C with D over C. Then alternate C with B♭ over C. Improvise a two-note answer featuring F♯ or B♭.",
        "Mode color",
        [
          [48, 52, 55],
          [48, 54, 57, 62],
          [48, 53, 58, 62],
        ],
        { scale: "Lydian" },
      ),
      l(
        "shadow",
        "Dorian, Aeolian & Phrygian",
        "Hear minor modes through six and two.",
        "Aeolian has minor six and a natural second. Dorian raises six, giving major IV. Phrygian lowers two, putting a semitone directly above the tonic. The minor third remains the common anchor.",
        "Sustain open E. Compare C♯ and C against G, then resolve F to E. Build a riff alternating F major and E minor.",
        "Mode color",
        [52, 55, 61, 59, 60, 59, 53, 52],
        { root: 4, scale: "Phrygian" },
      ),
      l(
        "edge",
        "Locrian without escape",
        "Hold a center without a perfect fifth.",
        "Locrian keeps the lowered second of Phrygian and replaces five with a diminished fifth. A half-diminished tonic resists ordinary closure. Repeated bass attacks and rhythmic returns can establish the center where traditional cadences cannot.",
        "Play B D F A above a pulsing B. Answer with C B and leave the bass alone for a bar.",
        "Play scale",
        [47, 48, 50, 52, 53, 55, 57, 59],
        { root: 11, scale: "Locrian" },
      ),
    ],
  },
  {
    title: "Extended harmony",
    intro: "Choose extensions, suspensions and space.",
    lessons: [
      l(
        "sus",
        "Suspend or add",
        "Decide whether the third should remain.",
        "Sus2 and sus4 replace the third, withholding quality. Add9 keeps the third and adds a second in a higher register without requiring seven. A sixth chord adds six to the triad and can share notes with a relative minor seventh.",
        "Play C sus2, C, C sus4, C. Keep D and restore E to hear add9, then use A instead of D for C6.",
        "Outside tone",
        [
          [48, 50, 55],
          [48, 52, 55],
          [48, 53, 55],
          [48, 52, 55, 62],
        ],
        { quality: "add9" },
      ),
      l(
        "upper",
        "Ninths through thirteenths",
        "Reduce a tall stack to a playable voicing.",
        "Stacking thirds beyond seven yields nine, eleven and thirteen. A plain 13 symbol implies dominant quality. A full seven-note stack exceeds six strings. Keep the third, seventh and featured color. Omit the fifth and often eleven, which can rub against the major third.",
        "Play G B F A for G9. Move A up to E for G13. Compare an eleven color by replacing B with C in the first voicing.",
        "Missing tone",
        [
          [43, 47, 53, 57],
          [43, 47, 53, 64],
          [43, 48, 53, 57],
        ],
        { root: 7, quality: "13" },
      ),
      l(
        "alter",
        "Altered dominants",
        "Give each altered tone a destination.",
        "A flattened ninth can descend to the fifth of the tonic. A raised fifth can rise to its third. Spreading a close cluster over an octave leaves the altered voice audible and opens room for the bass.",
        "On G7♭9 let A♭ fall to G over C. Try G7♯5 into C with D♯ rising to E. Fingerpick the resolutions in isolation.",
        "Build seventh",
        [
          [43, 47, 53, 56],
          [48, 52, 55],
          [43, 47, 51, 53],
          [48, 52, 55],
        ],
        { quality: "7", root: 7 },
      ),
    ],
  },
  {
    title: "Voice leading",
    intro: "Make each part sing through changes.",
    lessons: [
      l(
        "near",
        "Smallest paths",
        "Compare inversions by total semitone travel.",
        "Match voices from low to high and sum their absolute distances. C E G to C F A costs three semitones, while moving all three voices to root-position F costs fifteen. Common tones cost zero. Reach and melodic intent may favor another solution.",
        "Play both transitions. Sustain C in the first and hum only the two moving parts. Repeat with G as the destination chord.",
        "Nearest inversion",
        [
          [48, 52, 55],
          [48, 53, 57],
          [47, 50, 55],
        ],
      ),
      l(
        "counter",
        "Independent outer voices",
        "Move bass and melody in contrary motion.",
        "When the bass rises and the soprano falls, the ear separates them easily. Repeated inner tones can glue the lines together. Decide the outer parts before filling the gaps to avoid letting a grip dictate the melody.",
        "Walk C D E below G F E an octave higher. Add a held C where possible. Shift the thumb attacks half a beat ahead of the melody.",
        "Connect voicings",
        [
          [48, 60, 67],
          [50, 60, 65],
          [52, 60, 64],
        ],
      ),
      l(
        "inside",
        "Inner melodies",
        "Keep extensions connected through a cadence.",
        "A color can become a structural tone without moving. E is the ninth of Dm9, thirteenth of G13 and third of Cmaj7. Keeping E high lets a small inner C–B move signal the dominant while F–E completes the cadence.",
        "Keep open high E ringing over Dm9 G13 Cmaj7. Arpeggiate slowly and isolate the changing guide tones in the middle.",
        "Target tones",
        [
          [50, 53, 60, 64],
          [43, 53, 59, 64],
          [48, 52, 59, 64],
        ],
      ),
    ],
  },
  {
    title: "Composition & improvisation",
    intro: "Develop a motif into an original arrangement.",
    lessons: [
      l(
        "motif",
        "Question & answer",
        "Develop a short cell without losing its identity.",
        "A motif can survive transposition if rhythm and contour stay recognizable. End the call on two to leave space. Answer with the same opening rhythm and a fall to one. Silence between them lets the listener hear the relationship.",
        "Record three notes and a rest. Answer twice, once by moving the entire cell and once by changing only the ending.",
        "Echo melody",
        [48, 52, 50, 50, 53, 48],
      ),
      l(
        "arc",
        "Harmony under a hook",
        "Choose chords by the melody’s changing function.",
        "A repeated E can be the third of C, fifth of A minor and root of E minor. Move the bass under the hook to change its weight. An accented non-chord tone creates tension when its stepwise resolution is clear.",
        "Build four bars in Explore. Repeat E above the first three chords, then delay the last landing with F. Record a second pass targeting each third.",
        "Fit a melody",
        [
          [48, 55, 64],
          [45, 60, 64],
          [40, 59, 64],
          [48, 55, 65],
          [48, 55, 64],
        ],
      ),
      l(
        "arrange",
        "A solo arrangement",
        "Balance bass pulse, broken chords and harmonics.",
        "Give the thumb a slow recurring bass. Place short treble answers in the gaps and break the supporting chord across weaker beats. A natural harmonic at fret twelve isolates the second partial, sounding one octave above the open string and leaving space for a position shift.",
        "Write eight bars over I IV V I. Play bass alone, add a two-note response, then replace one high E with the twelfth-fret harmonic. Record and check that the melody remains louder than the fill.",
        "Chord sequence",
        [
          [48, 55, 64],
          [41, 57, 65],
          [43, 59, 62],
          [48, 55, 76],
        ],
      ),
    ],
  },
];
