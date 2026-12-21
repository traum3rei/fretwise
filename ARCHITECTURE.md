# Fretwise architecture

## Domain boundaries

React renders the learning path in src/main.tsx, drill sessions in src/player.tsx, and lazy-loaded tools and settings. src/board.tsx draws a horizontally scrollable SVG with large hit targets. Screen size and handedness affect presentation only. String 1 is the treble string. Tunings are stored bass first, with open strings at fret zero.

src/theory.ts owns MIDI, pitch classes, scales, harmony, inversion and position calculations. src/curriculum.ts holds original lesson data and stable identifiers. src/exercises.ts turns configuration, tuning and a seed into a question with answer constraints and reference pitches. The same module checks choices, ordered phrases, sets, exact positions and chord groups. A generator can reject an impossible region. Compact voicing searches constrain reach and string allocation but cannot guarantee comfortable fingering.

## Audio pipeline

The browser requests musical input through src/audio.ts. public/capture.js emits 2,048-sample blocks on an AudioWorklet. src/listen.worker.ts passes them to a stream-local AnalysisWindow. At the native rate the requested window rounds up to a power of two covering 75 ms for mono or 160 ms for chords, with a minimum of one incoming block. A rate or mode change clears previous samples and onset state. RMS gates silence, peak level warns about clipping and a doubling of RMS indicates a possible attack.

src/dsp.ts implements YIN with interpolated lag for single notes and a Hann-windowed Goertzel bank with harmonic checks for multiple notes. Both return MIDI, cents and heuristic confidence. The UI applies stability, tuning tolerance and playback suppression before grading. Chord detection can lose doubled octaves and weak notes. Single-note and touch modes provide alternatives. Audio never establishes a physical position. The local DSP approach avoids downloading a transcription model but has no verified accuracy on real instruments.

## Data flow

Zustand holds the active identity, event history and sync status. Supabase JS handles email OTP verification, session changes, reads, idempotent writes and deletion. The browser only needs a publishable key. Guest data and each account's pending writes use separate local storage keys. The authenticated source of truth is PostgreSQL. Supabase row-level policies restrict ownership. The database migration defines events keyed by owner and UUID, a deletion RPC and invoker views for sessions, lesson progress, preferences and presets.

An event has a timestamp and a typed payload for settings, a saved setup or an attempt. Attempts carry the concept, optional lesson association, session, input method, observable positions, outcome, duration, seed and exercise configuration. Progress folds the ordered events in src/progress.ts. Three credited answers complete a lesson. Mastery also requires 80% accuracy, a streak of three and successes on two UTC dates. A miss schedules review in ten minutes. Success starts at one day then grows by a rounded factor of 2.2 up to 90 days. Review ranks due, low-accuracy and short-streak concepts first.

Full history refresh simplifies consistency at the expense of bandwidth. Device clocks influence ordering. Guest data does not merge automatically. Server requests use the Supabase client directly. The deployed PWA caches static assets only. The standalone HTML is a separately built guest edition.

## Build and verification

TypeScript strict mode and Vite produce the hosted build. Vitest covers domain logic, synthetic signals, simulated persistence and jsdom interactions. Playwright checks browser flows. The SQL test needs a disposable project. See README.md for setup and VERIFICATION.md for benchmark conditions and the hardware checklist.


## Installed app authentication

Settings mounts src/email-otp.tsx for guests with configured Supabase credentials. Both account creation and returning sign-in use signInWithOtp with signup enabled. The confirmation and magic_link templates contain the numeric Token. The same app context submits verifyOtp with type email. No redirect, link parsing or browser handoff is needed. A pending email and send time can survive remounts in session storage. The code stays in component state only. The SDK saves the session and src/store.ts receives the identity through its existing auth listener before synchronizing events. See EMAIL_OTP.md for the hosted configuration and rollout checklist.
