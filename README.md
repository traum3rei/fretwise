# Fretwise

An original guitar theory studio for players who already read tablature. Open **Fretwise.html** in a desktop browser for a guest session with touch, keyboard and synthesized playback. The standalone file has no cloud connection, microphone or installation support. Browser file storage can be temporary. Export important work in Settings.

See the [training guide](TRAINING.md) for Technique, Ear, optional repertoire imports, assessment scope and teaching references.

## Development

Use Node 24 and npm. On a clean machine run the following in the project directory.

```sh
npm install
npm run dev
```

Open the localhost URL printed by Vite. Choose **Start lesson**, listen, select individual notes and try **Start exercise**. Practice and Explore work independently of the course path. Try Explore → Progression builder, add four chords, minimize movement, listen and save the setup. Tap Practice this to play the progression. Horizontal scrolling keeps each position at least 54 by 44 CSS pixels. A keyboard can focus a position and use Enter or Space.

The checked-out environment was unable to reach npm. Local packages were used to build and test. There is no verified registry installation or generated dependency lock. Use a clean install in a fresh checkout and commit the resulting lock before relying on reproducible deployments. Do not copy the development node_modules directory.

```sh
npm test -- --reporter=verbose --silent=false
npm run build
npm run standalone
node tests/standalone.mjs
npx playwright install chromium
npm run e2e
```

The build produces dist. The standalone command regenerates the separate single-file guest edition. Use the hosted build for the complete feature set. Test with blank VITE variables to avoid writing to a live project.

## Supabase setup

1. Create a Supabase project on PostgreSQL 15 or newer. Enable email authentication. Add the exact localhost and production origins to Authentication redirect URLs and set the production Site URL.
2. Run [learning](supabase/migrations/202612210001_learning.sql), [training](supabase/migrations/202612210002_technique.sql) and [private repertoire](supabase/migrations/202612210003_repertoire.sql) in order once each, skipping migrations already applied, in the SQL editor. Alternatively use the Supabase CLI in this directory.

```sh
supabase init # only if there is no local Supabase configuration
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase gen types typescript --linked --schema public > supabase/generated.ts
cp .env.example .env.local
```

3. Set VITE_SUPABASE_URL to the project URL and VITE_SUPABASE_PUBLISHABLE_KEY to the **publishable** browser key. Never include a secret or service-role key. Restart Vite. Follow [the password authentication setup](AUTHENTICATION.md). Keep email confirmation enabled and use the standard templates. Signed-in users can set a password under Settings → Account. The built-in mailer limits confirmation and recovery to project team addresses. Guest and account histories are separate.
4. Compare the generated schema to src/database.types.ts. The latter is a hand-written contract for the table and RPC the client uses, with narrower event payloads. CLI generation against a live database remains unverified.
5. On an isolated test project run [tests/security.sql](tests/security.sql) as the migration owner. It creates two temporary test identities inside a rolled-back transaction. Test two actual sign-ins as well. See [verification](VERIFICATION.md).

Supabase Auth owns identity and profile metadata. Authenticated history is an append-only event stream. The composite owner and event UUID primary key makes retried submissions idempotent. Only inserts and reads for the authenticated owner are granted. A security-definer RPC deletes the caller's Auth row and cascades to events. The invoker views expose lesson completion, sessions, preferences and saved setups. Mastery, scheduling and course totals are calculated from the same immutable data. The database enforces event shape at the top level, size and basic attempt fields. It does not validate every nested configuration or independently grade answers.

New events enter a per-user local queue before upload. Successful inserts remove only submitted IDs. Sync runs on sign-in, writes, focus, network recovery and every 30 seconds in the foreground. Export before clearing browser storage. A failed sync displays a warning. A full storage quota triggers a warning that data is only in memory. Guest history lives in localStorage. There is no full offline account replica. The current implementation downloads paginated history on each refresh, so large accounts will eventually need incremental fetching. Device timestamps determine ordering.

## Vercel and iPhone

Import the project root into Vercel as Vite, install with npm install, build with npm run build and publish dist. Set the two VITE variables for the target environment before building. Redeploy after changing variables and add the final HTTPS origin to Supabase redirects. vercel.json provides a same-origin microphone policy and SPA fallback. Confirm /manifest.webmanifest, /capture.js and /sw.js return their actual files over HTTPS. The production worker caches only hashed same-origin static assets. Sign-in, data and audio never enter that cache.

On iPhone, open the deployed HTTPS address in Safari. From Share choose Add to Home Screen, enable Open as Web App if offered, then tap Add. Launch from the icon. Check the standalone session separately from Safari. Sign in again if required. Grant microphone access only when starting the tuner or an instrument exercise. Recording needs localhost or a secure origin. A plain HTTP LAN IP on a phone is unsuitable.

## Architecture and learning model

- src/theory.ts contains browser-independent pitch, tuning, fret, scale, chord, inversion and voice-leading calculations. Standard tuning runs from MIDI 40 to 64 and defaults to 24 frets. A voicing search uses distinct strings and at most four frets between stopped notes.
- src/curriculum.ts holds stable lesson IDs, objectives, written assignments, note sequences and drill settings. src/exercises.ts generates seeded questions, checks playable constraints, and grades sets, ordered pitches, string positions, choices and chord groups. The same seed requires the same tuning and configuration for replay.
- src/board.tsx renders the SVG neck. src/main.tsx and player.tsx handle navigation and practice. tools.tsx and settings.tsx load on demand. Zustand stores shared history and connection state. The Supabase client handles server requests directly. TanStack Query was unavailable locally.
- public/capture.js batches 2,048 samples per channel in an AudioWorklet. src/listen.worker.ts analyzes the native sample rate with src/dsp.ts. src/audio.ts manages permission, gating, signal stabilization and synthesis. Raw audio remains on device. No model files are required.
- src/store.ts owns persistence. src/progress.ts folds attempts in time order. Three credited answers complete a lesson. Hints give no credit. A concept requires at least three consecutive successes, at least 80% lifetime accuracy and successful recall on two UTC dates for mastery. No lesson is locked.
- After an error the next review is due in ten minutes. The first success schedules one day. Subsequent successes multiply the previous whole-day interval by 2.2, rounded to the nearest day and capped at 90 days. The due bonus is 2. The remaining priority is error rate plus 1 divided by one plus the current streak. Daily review selects up to ten highest-priority due concepts, or weak concepts if none are due. Two and five consecutive successes raise the level. Level affects choice counts, phrase length and variable interval range.
- Touch answers can record observed string and fret selections. Audio receives pitch-only credit. Microphone mismatches give feedback without recording failures, so audio accuracy is biased toward successes. Low-confidence frames are withheld. A detected pitch does not establish a string or fret.

## Curriculum

| Course | Lessons | Musical work |
| --- | ---: | --- |
| Fretboard mastery | 7 | Open anchors, naturals, enharmonics, adjacent strings, unisons, octaves and the whole neck |
| Intervals | 5 | Quality, alterations, inversions, compound distances and ear training |
| Scales & degrees | 5 | Major, three minor systems, pentatonics, blues, shifting and phrase endings |
| Triads | 4 | Stacked thirds, symmetric chords, inversions and melody harmonization |
| CAGED | 3 | Five movable frames, overlaps and scale windows |
| Seventh chords | 3 | Six qualities, guide tones, shells and transitions |
| Arpeggios | 3 | Broken chords, string crossings and target thirds |
| Harmony | 4 | Key families, cadence, secondary dominants and modal interchange |
| Modes | 4 | Tonal centers and characteristic tones of seven modes |
| Extended harmony | 3 | Suspensions, added tones, extensions, omissions and alterations |
| Voice leading | 3 | Minimum travel, contrary motion and moving inner parts |
| Composition & improvisation | 3 | Motif response, reharmonizing a hook and an eight-bar arrangement |

The 43 drill types comprise six fretboard tasks, five interval tasks, seven scale tasks, ten chord tasks, eight harmony tasks and seven applied tasks. The Practice selector lists every type. Some tasks assess a representative subskill. Harmonize asks for one scale degree per round. Written composition and performance assignments are self-assessed. The software does not evaluate arrangement quality or playing technique.

## Licensing

The app artwork, SVG guitar, icon, curriculum, synthesis and DSP are original. No copied guitar samples, recognition weights or Gitori assets are included. Direct package licenses from the installed manifests include React, React DOM, Zustand, Supabase JS, Vite, jsdom and Vitest under MIT, Lucide React under ISC, and TypeScript and Playwright under Apache-2.0. Type declaration packages use MIT. See [third-party notices](THIRD_PARTY.md) and retain dependency notices when distributing bundles.
