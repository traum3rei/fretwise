# Fretwise project status

Updated 2026-12-21. Repository [traum3rei/fretwise](https://github.com/traum3rei/fretwise). Last verified remote base 387f2b6.

## Current work

New practice copies preserve before-beat and on-beat grace notes. Reopen an original and save a new passage to recover previously discarded ornaments. Tests cover a simulated alphaTab score, MusicXML, timing and highlighting across a 120-bar practice copy, loop pickups and optional grace matches. Real GP binaries, mic response and device playback require verification. No migration needed for grace notes.

Whole-track practice replaces the eight-measure limit. Reopen the original to expand an existing clip. Multi-voice timing, pickup bars, meter changes, same-string conflicts and grace-note playback have regression coverage. A 120-measure MusicXML DOM test exercised paging and delayed scheduling. A synthetic 128-measure alphaTab model exercised voice merging and longer loops. Neither test decodes a real Guitar Pro binary. See TRAINING.md for remaining notation limits.

Private score sync is on main. Apply 202612210003_repertoire.sql before deploying this build. 140 tests passed across six files with simulated Storage and library sync. Production build and standalone DOM checks passed. The sandbox denied the Playwright server port. Live migration, policy enforcement and phone-to-laptop operation remain unverified.

Technique, Ear, Repertoire and revised lesson checks are on main. Apply 202612210002_technique.sql before hosted use if pending. The new direct Guitar Pro / MusicXML import on Technique and Repertoire saves a song and passage together. The interaction test follows the MusicXML path to the trainer. The user confirmed login works. Authentication is unchanged in this update.

See [training](TRAINING.md) for 36 original studies, 16 listening topics, 14 optional song recommendations and limitations. Real Guitar Pro decoding, physical playability, teaching effectiveness, latency calibration and live progress synchronization need evaluation.

Password sign-in, verified registration, confirmation resend, recovery and signed-in password setup are implemented. The SDK tests use simulated responses. Verify the default hosted templates and confirmation settings using AUTHENTICATION.md. Built-in email delivery is limited to team addresses. Physical iOS sign-in and live Supabase tests remain outstanding.

No open agent-task issues were returned at the last check. The collaboration instructions and workflow are present on main.

## Implemented

- Learn, Practice, Review, Explore and Progress, with 47 lessons across 12 courses, 43 exercise types, touch fretboard, playback, custom practice, composition tools and spaced review.
- Local monophonic detection and experimental chord detection, diagnostics, configurable input and touch alternatives.
- Guest history, Supabase client integration and migration, static PWA assets, Vercel configuration and standalone guest build.
- Commit 282a331 fixes analysis windows smaller than a capture block and resets history when the input rate or recognition mode changes.

## Verification

140 Vitest tests passed across six files. DSP tests check E2 and silence at 8, 12, 16, 44.1, 48 and 96 kHz and a same-window rate change. Strict production build, standalone generation and standalone DOM smoke check passed. The smoke check rendered 12 theory courses, 150 positions, 12 technique categories and 16 listening topics. See VERIFICATION.md for synthetic benchmarks. No browser, device, cloud or deployment result can be inferred from these tests.

## Known issues and limitations

- Dense plucked-string simulations missed 6 of 25 target pitches. Chord input remains experimental. Mic mismatches do not count as failures, so audio accuracy statistics are biased.
- Playback and recognition have no physical iPhone, guitar or USB interface measurements. Playwright execution and responsive visual inspection remain pending.
- Authentication, RLS, account deletion, network recovery and cross-device behavior require live verification in a disposable project. Refresh reads full event history. Local queues depend on browser storage.
- The initial build used locally available packages. A clean registry install and lockfile are outstanding.

## Next steps

1. Publish the prepared commits with repository contents and workflow write access. Verify the label workflow and check open issues and comments again. Issue write access is needed for review handoff.
2. Run Playwright in an environment permitting a local server and Chromium. Inspect phone and tablet layouts and keyboard navigation.
3. Run the isolated SQL and two-account tests. Measure device audio and installation using the checklist before making compatibility claims.

### Development update

Remote base ce66fa8. Fast technique input, event-range loops, timing-only feedback, weekly reports and separate speed records are implemented. The isolated local mirror installed 114 packages and passed 147 tests plus a build. Registry access failed at DNS resolution. The lockfile uses matching local dependency metadata. Confirm with a networked npm ci. No real guitar audio or GP fixture was in the checkout.

Technique now has 265 playable entries across 12 families, including 229 related variations. Guitarist evaluation is pending.
