# Fretwise architecture

## Domain boundaries

React renders the learning path in src/main.tsx, drill sessions in src/player.tsx, and lazy-loaded tools and settings. src/board.tsx draws a horizontally scrollable SVG with large hit targets. Screen size and handedness affect presentation only. String 1 is the treble string. Tunings are stored bass first, with open strings at fret zero.

src/theory.ts owns MIDI, pitch classes, scales, harmony, inversion and position calculations. src/curriculum.ts holds original lesson data and stable identifiers. src/exercises.ts turns configuration, tuning and a seed into a question with answer constraints and reference pitches. The same module checks choices, ordered phrases, sets, exact positions and chord groups. A generator can reject an impossible region. Compact voicing searches constrain reach and string allocation but cannot guarantee comfortable fingering.

## Audio pipeline

The browser requests musical input through src/audio.ts. public/capture.js emits 2,048-sample blocks on an AudioWorklet. src/listen.worker.ts passes them to a stream-local AnalysisWindow. At the native rate the requested window rounds up to a power of two covering 75 ms for mono or 160 ms for chords, with a minimum of one incoming block. A rate or mode change clears previous samples and onset state. RMS gates silence, peak level warns about clipping and a doubling of RMS indicates a possible attack.

src/dsp.ts implements YIN with interpolated lag for single notes and a Hann-windowed Goertzel bank with harmonic checks for multiple notes. Both return MIDI, cents and heuristic confidence. The UI applies stability, tuning tolerance and playback suppression before grading. Chord detection can lose doubled octaves and weak notes. Single-note and touch modes provide alternatives. Audio never establishes a physical position. The local DSP approach avoids downloading a transcription model but has no verified accuracy on real instruments.

## Data flow

Zustand holds the active identity, event history and sync status. Supabase JS handles email and password authentication, session changes, reads, idempotent writes and deletion. The browser only needs a publishable key. Guest data and each account's pending writes use separate local storage keys. The authenticated source of truth is PostgreSQL. Supabase row-level policies restrict ownership. The database migration defines events keyed by owner and UUID, a deletion RPC and invoker views for sessions, lesson progress, preferences and presets.

An event has a timestamp and a typed payload for settings, a saved setup or an attempt. Attempts carry the concept, optional lesson association, session, input method, observable positions, outcome, duration, seed and exercise configuration. Progress folds the ordered events in src/progress.ts. Three credited answers complete a lesson. Mastery also requires 80% accuracy, a streak of three and successes on two UTC dates. A miss schedules review in ten minutes. Success starts at one day then grows by a rounded factor of 2.2 up to 90 days. Review ranks due, low-accuracy and short-streak concepts first.

Full history refresh simplifies consistency at the expense of bandwidth. Device clocks influence ordering. Guest data does not merge automatically. Server requests use the Supabase client directly. The deployed PWA caches static assets only. The standalone HTML is a separately built guest edition.

## Build and verification

TypeScript strict mode and Vite produce the hosted build. Vitest covers domain logic, synthetic signals, simulated persistence and jsdom interactions. Playwright checks browser flows. The SQL test needs a disposable project. See README.md for setup and VERIFICATION.md for benchmark conditions and the hardware checklist.


## Installed app authentication

Settings mounts src/password-auth.tsx after session initialization. Direct signInWithPassword keeps the session in the installed app. New accounts use signUp with email confirmation enabled on the server. Confirmation and resetPasswordForEmail links use the root URL and default templates. A PASSWORD_RECOVERY event opens Settings for the authenticated user. Both recovery and password setup call updateUser on the current identity. The existing session listener and owner-scoped event stream continue to handle sync. Passwords are never added to application history or preferences. See AUTHENTICATION.md for hosted settings and delivery limits.

## Technique, listening and repertoire

The lazy-loaded Technique player consumes Study data. score.ts validates authored grid events and computes absolute offsets. Tab uses proportional columns and follows audio time. transport.ts schedules Web Audio voices and click accents against the same clock. training.ts aligns stabilized input timestamps to expected strikes by dynamic programming within 49% of a slot capped at 180 ms. Manual latency correction covers combined capture, output and analysis delay. The timestamp is the first accepted worker frame in a stable run, so scheduling jitter remains. Hands-free advancement needs all expected pitches, no extras and timing within 22% of a slot capped at 90 ms. Manual grading remains available. Fast passages, dense loops, percussion and expressive articulations default to self-assessment. Synthesized cues approximate articulation.

Ear uses separate listening prompts and guided examples. Its player gates capture through reference playback and a 250 ms tail. The common worker handles monophonic answers. Rhythm mic entry requires stable pitched attacks. The first attack anchors relative time. Theory has its own assessment dispatch keyed by stable lesson ID, with generic generation for objectives already served by shared exercises.

The training migration extends the existing JSON check and adds an index. The generated SQL column types stay unchanged. Entry narrows the new technique, routine and ear variants. The same owner RLS, UUID retries and account cascade apply. Old schemas reject new events and leave uploads queued until migration. Repertoire parses authorized input into Study locally. The decoder worker loads external code only for binary files. The app supplies bytes directly to the decoder. Explicit signed-in saves also upload originals to the private bucket. This trusts the third-party CDN module. Consider bundling a verified dependency before production use.


### Direct score import

Technique and Repertoire open the same import form. A file can be parsed before a song exists. Save and practice validates the passage and queues the song and clip together before opening the trainer. Existing song imports keep their original ID. Vite embeds the score worker via `?worker&inline` so the guest HTML needs no separate worker file. The alphaTab module still loads from the CDN when needed.

### Private repertoire sync

The private fretwise-scores bucket stores immutable originals up to 5 MiB at owner UUID / file UUID. Storage policies check the authenticated folder. The browser uses its existing Supabase session. File bytes are cached separately by user with Cache Storage when available. The metadata table uses owner and item as a compound primary key with owner RLS. Each song, file reference, passage, preference and passage setup is independent. Concurrent writes to the same setting use the last server write. Other records survive the merge. The client contract is in src/database.types.ts.

Uploads precede metadata. The two services do not share a transaction. An interruption between upload and local queueing may leave an unreferenced private file. Account deletion lists and removes all files under that owner through the Storage API before the Auth RPC. A failed deletion may leave a partially cleared library. Existing signed-in shelves migrate by idempotent insert before removal from local storage. Queued metadata persists per account. Repertoire refreshes on open, focus, reconnection, manual sync and every 30 seconds while visible.

### Whole-track practice

Both import adapters use written offsets in quarter notes, rounded to 960 ticks per quarter. The alphaTab adapter reads [Beat display timing](https://docs.alphatab.net/docs/reference/types/model/beat/). MusicXML tracks the measure cursor through backup and forward elements. Each onset produces one tab column. Simultaneous duplicate positions collapse, and note holds preserve durations across other attacks. A bounded six-string search redistributes conflicting frets at the same MIDI pitch. The resulting fingering needs player review. Grace groups are stored with their anchor attacks. An impossible measure stays isolated and can become a metered rest only by explicit selection.

Study.source stores optional original measure numbering, meters, pulse and adjustment messages. Existing clips stay valid. The timeline accumulates actual durations so pickup measures and meter changes keep their offsets. Playback schedules 600 ms ahead in 80 ms intervals and starts a fresh pulse at each bar. Tab mounts up to 96 events with manual paging or a moving playhead window. The full normalized passage remains in memory. Private practice metadata still has the database row size limit. No migration is needed for this change.

### Grace notes

The adapters queue grace groups per voice, including across barlines. [alphaTab GraceType](https://alphatab.net/docs/reference/types/model/gracetype/) maps 1 to on-beat and 2 to before-beat. BendGrace is approximated as an on-beat attack without pitch automation. [MusicXML grace](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/grace/) supplies timing percentages. Without percentages, an explicit unslashed mark uses on-beat timing. Other cases default to before-beat. Added-time fermatas and make-time expansion are not modeled.

The optional Event.ornaments array stores positions, placement and fractions alongside the principal event. ornaments.ts expands the selected grid into performed attacks. The default length is one eighth of a click capped at 90 ms. Each group can borrow at most half the adjacent written slot. Short loop tails can compress the pickup further. The click follows the original anchor. New plucks truncate previous sound on that string. Independent voices can keep ringing. Alignment allows skipping a grace for free and only matches the correct pitches within 65 ms or the normal tolerance, whichever is smaller. Compound voice entries requiring separate simultaneous and delayed attacks use manual review. Result.graceTotal and graceHeard are optional. No database migration or destructive update to old studies is needed.

### Fast attack tracking

The worklet transfers blocks with their end sample time. The UI converts the audio clock to monotonic milliseconds before worker analysis. Device roundtrip delay still requires user calibration. AttackTracker uses 5–8 ms hops, energy and difference-energy changes for onset candidates, then overlapping 24 or 46 ms YIN windows and two consistent frames. Pitch changes may be detected without a transient. The detector never receives the expected score. The existing polyphonic bank remains a separate path. The smaller transfer cadence applies to technique mono and timing-only runs. The worker limits non-event UI updates. Timing-only attempts bypass pitch scoring. Phrase endpoints are optional fields in saved practice settings and history. No schema change is needed.

[Basic Pitch](https://github.com/spotify/basic-pitch-ts) offers polyphonic transcription and would be a candidate for buffered post-take comparison. Its model and inference runtime were unavailable for offline installation. It is not shipped or benchmarked. Monophonic overlap results make this a priority for real recordings.

Workshop scores reuse the study compiler. Each written gesture pair has bounded rhythmic treatments and a family-specific execution goal. The animated contact chart derives from the same timeline as playback.
