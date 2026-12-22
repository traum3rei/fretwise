# Verification report

## Automated checks

The local Node 24 run passed 72 Vitest cases across four files. They cover theoretical calculations, spelling, alternate tunings, inversions, voice leading, deterministic generation of 43 exercise types with 20 seeds each, lesson configurations, answer validation, scheduling, capture windows at six sample rates, synthetic signals, simulated cloud retries and identity changes. The jsdom interaction case completes a lesson, plays a ten-answer practice session using simulated audio output, starts mixed review and visits Explore, Progress and Settings. The standalone document smoke test renders all 12 course entries and 150 default fretboard positions.

TypeScript strict checks and the Vite production build passed. A separate build with dummy Supabase values checked bundling only. The password update also built with local project settings. No live account or PostgreSQL connection was used. The cloud test substitutes an API client. It cannot verify authentication, RLS or actual cross-device consistency. Six Playwright checks were discovered for desktop, phone and tablet. The environment denied TCP listening and Chromium's macOS process registration. Browser execution, screenshots, screen reader behavior, PWA installation and visual layout remain unverified.

## Audio measurements

Reproduce with npm test -- --reporter=verbose --silent=false. These are development fixtures used to tune the detector. They are not independent validation data. No recorded guitar, hardware loopback or physical device was available.

| Synthetic input | Correct target pitches | Misses | Extra pitches |
| --- | ---: | ---: | ---: |
| Monophonic harmonics with noise, MIDI 38–88 at 44.1 and 48 kHz | 102 / 102 | 0 | 0 |
| Karplus–Strong style plucks, MIDI 40–88 at 48 kHz | 49 / 49 | 0 | 0 |
| Ten chord fixtures at three onset spacings | 118 / 120 | 2 | 0 |
| Six staggered plucked-string simulations | 19 / 25 | 6 | 0 |

Counts use individual MIDI pitches before confidence and stability filtering. They are not percentages of complete chords accepted by the app. Chord fixtures include a dyad, major and minor triads, first inversion, a major seventh, open and barre shapes, doubled pitch classes, deterministic noise and staggered attacks up to 1,000 samples apart. A separate transition test confirms replacement after the full analysis buffer clears. It does not measure overlap during actual changes.

One local run measured mean detector computation of 0.60 ms per mono frame and 5.80 ms per harmonic chord frame. At 48 kHz the default buffers hold 4,096 samples (85 ms) and 8,192 samples (171 ms). Each additional 2,048-sample hop adds 43 ms. Three matching frames are required by default. These are window durations. End-to-end latency and peak device memory have not been measured. The sample buffers themselves use 16 and 32 KiB respectively, excluding scratch arrays, browser and worker overhead. The production analysis worker is approximately 2.4 kB. Model size is zero.

The mono detector uses YIN with a normalized difference threshold, interpolation and confidence gating. The chord path evaluates a Hann-windowed Goertzel bank, rechecks harmonic support and suppresses likely partials. The confidence score is heuristic. Simultaneous octaves can be mistaken for harmonics, especially in spectrally dense sounds. Weak fundamentals, distortion, room reflections, detuning, long strums and sustained transitions may change results substantially. Recognition can miss valid answers. Use Single notes or Touch if chord mode struggles. Device selection depends on browser exposure. The worklet can select the first or second channel and falls back to the first on mono sources. Speech processing constraints are requested but cannot be guaranteed. Re-enable the mic after interruptions.

[Spotify Basic Pitch TS](https://github.com/spotify/basic-pitch-ts) was considered for learned transcription. [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/) and TensorFlow.js were considered as potential inference paths. Neither model assets nor runtimes were available for device benchmarks. A local DSP implementation avoids weight downloads and GPU/backend compatibility requirements. No claims are made about the relative speed or accuracy of ML, WebGPU or WASM. No third-party model is shipped.

## Remaining checks before release

1. Install from the registry on a clean machine. Run the scripts in README, including Playwright and the SQL test. Confirm keyboard focus, touch targets, tab order, scrolling, both themes, left-handed layout and landscape on iPhone, iPad and desktop. The fretboard uses horizontal scrolling in both orientations.
2. Follow AUTHENTICATION.md to test passwords and session recovery in Safari, standalone mode and desktop. Use two accounts to test row isolation. With one account on two devices, complete a lesson, save a progression and change a preference. Confirm synchronization after focus or 30 seconds. Disconnect mid-answer, reload, reconnect and verify only one event per submitted UUID. Export and delete a disposable account, checking the cascade.
3. Deploy over HTTPS. Inspect the manifest, real icon, worker installation and static cache. Add to Home Screen and relaunch. Check permission denial, interruption, a USB disconnect, reconnect, channel routing and quiet-room calibration. Confirm no audio leaves the device in the network inspector.
4. Use headphones and a reference tuner. Play each open string, frets 1, 5, 12 and 24, repeated attacks, slides, muted transients and note changes at several tempos. Compare pitch and cents, report onset-to-feedback percentiles, false triggers, clipping and dropped frames.
5. Label clean direct and acoustic recordings separately. Repeat each chord fixture, slow and fast strums, plucked groups, omitted fifths, doubled tones, inversions, wrong thirds and overlapping changes. Measure pitch precision/recall, exact chord acceptance, inversion accuracy, rejections, latency, CPU, peak memory and sustained thermal behavior. Keep the experimental label until measurements justify a change.
6. Review extended spellings and ergonomics with a guitarist. Some tasks use sharp chromatic labels and common enharmonic defaults. Guide-tone and modal functions are pedagogical conventions. The voicing search checks pitch, range and span, not every finger or barre constraint. CAGED is specific to standard tuning. Harmony generation uses major and natural minor. Other scales are available in the scale explorer. Saved setups and attempts use the current instrument on replay.


## Password authentication

The Supabase JS client was exercised against simulated HTTP responses with jsdom. Tests cover signup and resend, incorrect credentials, direct sign-in, setting a password on an existing session, signing out and back into the same user ID with the same progress, recovery request, recovery session and expired link. The local email configuration test checks confirmation stays enabled without template or SMTP overrides. Live mail delivery, hosted confirmation settings and iPhone session behavior remain unverified.

## Training verification

128 Vitest tests passed with blank VITE configuration. The DOM flow advanced a simulated audio clock, recorded a self-rated take and completed a hidden listening assessment. Mock account tests checked event submission. Synthetic adapter tests cover plain XML and normalized alphaTab structures. npm run build and guest generation passed. The standalone smoke test waits for lazy screens. Playwright could not bind 127.0.0.1:5173 (EPERM). No browser screenshot or physical compatibility result is available.

1. Apply both migrations in order to an isolated project and run tests/security.sql. Check queued technique and listening events after reconnecting and signing into a second device. Check that signed-in originals appear only in the private bucket, with guest scores kept local.
2. On phone, tablet and desktop inspect tab scrolling, hand labels, accents, count-in and stop during rests. Verify that changing the loop clears the winning streak and a tense take stops playback.
3. With wired headphones play isolated quarter notes against the click. Adjust latency by the displayed signed bias, repeat, then test deliberately early, late, omitted and extra attacks. Compare chords to recorded ground truth. Verify no reference-only answers, including after replay, interruptions and permission denial. Repeat with built-in and USB input.
4. Import authorized standard-tuning GP and XML examples and compare string order, meter, register and measure boundaries against their editor. Test unavailable CDN and malformed files. Check ear recognition, tap timing, reproduction and theory histories independently. Review all studies with a guitarist using TRAINING.md.

### Private library acceptance check

Apply all migrations to a disposable project and run tests/security.sql. Sign in as A on a laptop. Save an authorized score exceeding eight bars, select two measures and adjust BPM. After sync, sign in as A on a phone. Open the saved passage, verify the settings and open the original to save measures beyond bar eight. Confirm the new passage appears on the laptop. Switch to B and check both the library and direct Storage access to A’s path. Read, insert and delete attempts against that path must fail. Verify guest isolation, legacy passage migration, interrupted saves, account deletion and cache cleanup. The local suite uses simulated services for these workflows. It cannot verify the hosted policies.

### Fast training

Run npm run benchmark to regenerate [the synthetic matrix](BENCHMARK.md). 396 isolated synthetic sequences at 125 ms and above matched in full. Overlap matched 30% of complete sequences. Restrict hands-free advancement to separated, non-ringing single-note attacks at tested sample rates and at least 125 ms per slot. The threshold is provisional. No inference about real instrument accuracy follows. Chords, complex attacks and rapid passages require manual grading. Timing only uses level transitions and can miss smooth legato. Use headphones. Verify with a physical loopback before interpreting offsets as player error.

378 tests passed after workshop expansion. Depth tests check distinct scores, sounding pitches in selected grips, same-string legato direction and family counts. They cannot establish comfortable execution.
