# Fretwise project status

Updated 2026-12-21. Repository [traum3rei/fretwise](https://github.com/traum3rei/fretwise). Last verified remote base 0c81ac2.

## Current work

Technique, Ear, Repertoire and revised lesson checks are implemented locally. Apply 202612210002_technique.sql before hosted use. The GitHub integration denied tree creation with HTTP 403. Local Git metadata is read-only. Remote main still points to 0c81ac2.

See [training](TRAINING.md) for 36 original studies, 16 listening topics, 14 optional song recommendations and limitations. Real Guitar Pro decoding, physical playability, teaching effectiveness, latency calibration and live progress synchronization need evaluation.

Password sign-in, verified registration, confirmation resend, recovery and signed-in password setup are implemented. The SDK tests use simulated responses. Verify the default hosted templates and confirmation settings using AUTHENTICATION.md. Built-in email delivery is limited to team addresses. Physical iOS sign-in and live Supabase tests remain outstanding.

No open agent-task issues were returned at the last check. The collaboration instructions and workflow are present on main. Verify remote publication of the password change separately.

## Implemented

- Learn, Practice, Review, Explore and Progress, with 47 lessons across 12 courses, 43 exercise types, touch fretboard, playback, custom practice, composition tools and spaced review.
- Local monophonic detection and experimental chord detection, diagnostics, configurable input and touch alternatives.
- Guest history, Supabase client integration and migration, static PWA assets, Vercel configuration and standalone guest build.
- Commit 282a331 fixes analysis windows smaller than a capture block and resets history when the input rate or recognition mode changes.

## Verification

128 Vitest tests passed across five files. DSP tests check E2 and silence at 8, 12, 16, 44.1, 48 and 96 kHz and a same-window rate change. Strict production build, standalone generation and standalone DOM smoke check passed. The smoke check rendered 12 theory courses, 150 positions, 12 technique categories and 16 listening topics. See VERIFICATION.md for synthetic benchmarks. No browser, device, cloud or deployment result can be inferred from these tests.

## Known issues and limitations

- Dense plucked-string simulations missed 6 of 25 target pitches. Chord input remains experimental. Mic mismatches do not count as failures, so audio accuracy statistics are biased.
- Playback and recognition have no physical iPhone, guitar or USB interface measurements. Playwright execution and responsive visual inspection remain pending.
- Authentication, RLS, account deletion, network recovery and cross-device behavior require live verification in a disposable project. Refresh reads full event history. Local queues depend on browser storage.
- The initial build used locally available packages. A clean registry install and lockfile are outstanding.

## Next steps

1. Publish the prepared commits with repository contents and workflow write access. Verify the label workflow and check open issues and comments again. Issue write access is needed for review handoff.
2. Run Playwright in an environment permitting a local server and Chromium. Inspect phone and tablet layouts and keyboard navigation.
3. Run the isolated SQL and two-account tests. Measure device audio and installation using the checklist before making compatibility claims.
