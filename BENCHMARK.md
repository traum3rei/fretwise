# Synthetic guitar benchmark

Run npm run benchmark. These are deterministic harmonic plucks with two uniform noise amplitudes, 16, 44.1 and 48 kHz, and a 100 ms lead. Legato uses contiguous enveloped notes. The crossing test simulates a change of register. No real guitar recordings are included. Results do not establish device accuracy. Each row aggregates overlapping subsets. Timing pairs one detection within 49% of the slot independent of pitch. Incorrect pitches count as both missing and extra. Sequence requires all pitches in time and no extras. Error is mean absolute estimated onset error for matched events, latency is mean time to the confirming block, and attack coverage counts time windows with a transient. CPU is process CPU time per audio duration excluding synthesis. Peak RSS includes the Node test runner. Transport and device latency are excluded. Chords use the live analysis bank with three stable frames. Mono uses the fast worker algorithm.

Peak RSS 105.0 MiB.

Subset | Runs | Precision % | Recall % | Sequence % | Missed | Extra | Error ms | Latency ms | Attack coverage % | CPU %
---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:
separated ≥125ms | 396 | 100.0 | 100.0 | 100.0 | 0 | 0 | 2.6 | 42.2 | 100.0 | 0.8
2 per beat at 60 | 42 | 100.0 | 100.0 | 100.0 | 0 | 0 | 3.4 | 39.7 | 89.3 | 0.7
repeat | 120 | 100.0 | 98.5 | 95.0 | 14 | 0 | 2.4 | 42.5 | 99.4 | 0.9
rate 16000 | 288 | 89.1 | 91.5 | 87.5 | 205 | 269 | 8.4 | 43.6 | 84.7 | 0.4
noise 0 | 432 | 89.9 | 91.9 | 87.0 | 292 | 370 | 7.3 | 40.7 | 86.1 | 0.8
all mono | 846 | 89.6 | 91.7 | 86.9 | 583 | 744 | 5.9 | 38.1 | 85.9 | 0.6
alternate | 120 | 99.9 | 99.0 | 95.8 | 10 | 1 | 2.5 | 42.6 | 99.6 | 0.7
chromatic | 120 | 100.0 | 97.7 | 95.0 | 22 | 0 | 2.6 | 51.6 | 99.4 | 1.1
legato | 120 | 100.0 | 100.0 | 100.0 | 0 | 0 | 12.1 | 32.7 | 13.1 | 0.4
crossing | 120 | 99.6 | 98.8 | 95.0 | 12 | 4 | 2.5 | 39.9 | 99.4 | 0.5
arpeggio | 120 | 100.0 | 99.6 | 96.7 | 4 | 0 | 2.6 | 37.4 | 99.2 | 0.4
overlap | 120 | 37.3 | 45.7 | 30.0 | 521 | 739 | 18.6 | 19.6 | 87.0 | 0.5
2 per beat at 90 | 42 | 100.0 | 100.0 | 100.0 | 0 | 0 | 4.4 | 40.1 | 87.5 | 0.7
2 per beat at 120 | 42 | 100.0 | 100.0 | 100.0 | 0 | 0 | 3.8 | 39.5 | 87.5 | 0.6
2 per beat at 150 | 42 | 92.0 | 92.0 | 85.7 | 27 | 27 | 8.6 | 35.9 | 87.5 | 0.6
2 per beat at 180 | 42 | 84.7 | 87.5 | 85.7 | 42 | 53 | 8.9 | 34.4 | 86.9 | 0.6
3 per beat at 60 | 42 | 100.0 | 100.0 | 100.0 | 0 | 0 | 4.4 | 40.1 | 87.5 | 0.7
3 per beat at 90 | 42 | 100.0 | 100.0 | 100.0 | 0 | 0 | 3.9 | 40.5 | 87.5 | 0.7
3 per beat at 120 | 42 | 84.7 | 87.5 | 85.7 | 42 | 53 | 8.9 | 34.4 | 86.9 | 0.7
3 per beat at 150 | 42 | 80.3 | 87.5 | 85.7 | 42 | 72 | 9.5 | 33.6 | 82.1 | 0.6
3 per beat at 180 | 42 | 79.9 | 87.5 | 85.7 | 42 | 74 | 6.1 | 37.0 | 85.1 | 0.6
4 per beat at 60 | 42 | 100.0 | 100.0 | 100.0 | 0 | 0 | 3.8 | 39.5 | 87.5 | 0.7
4 per beat at 90 | 42 | 84.7 | 87.5 | 85.7 | 42 | 53 | 8.9 | 34.4 | 86.9 | 0.6
4 per beat at 120 | 42 | 80.3 | 87.5 | 85.7 | 42 | 72 | 7.7 | 35.2 | 86.6 | 0.6
4 per beat at 150 | 42 | 80.3 | 87.5 | 85.7 | 42 | 72 | 5.0 | 37.9 | 83.3 | 0.6
4 per beat at 180 | 42 | 88.4 | 90.5 | 85.7 | 32 | 40 | 4.1 | 42.9 | 84.5 | 0.5
6 per beat at 60 | 42 | 84.7 | 87.5 | 85.7 | 42 | 53 | 8.9 | 34.4 | 86.9 | 0.6
6 per beat at 90 | 42 | 79.9 | 87.5 | 85.7 | 42 | 74 | 6.1 | 37.0 | 85.1 | 0.6
6 per beat at 120 | 42 | 88.4 | 90.5 | 85.7 | 32 | 40 | 4.1 | 42.9 | 84.5 | 0.5
6 per beat at 150 | 42 | 90.6 | 91.7 | 85.7 | 28 | 32 | 4.7 | 43.8 | 80.4 | 0.5
6 per beat at 180 | 42 | 89.6 | 74.4 | 21.4 | 86 | 29 | 6.6 | 39.7 | 72.0 | 0.4
range | 6 | 100.0 | 100.0 | 100.0 | 0 | 0 | 2.8 | 37.1 | 100.0 | 0.5
chromatic range | 6 | 100.0 | 100.0 | 100.0 | 0 | 0 | 2.8 | 37.1 | 100.0 | 0.5
chords 500ms | 18 | 100.0 | 98.4 | 94.4 | 3 | 0 | 141.1 | 284.2 | 100.0 | 7.7
dyad | 6 | 100.0 | 100.0 | 100.0 | 0 | 0 | 143.5 | 288.3 | 100.0 | 7.2
all chords | 18 | 100.0 | 98.4 | 94.4 | 3 | 0 | 141.1 | 284.2 | 100.0 | 7.7
triad | 6 | 100.0 | 100.0 | 100.0 | 0 | 0 | 129.0 | 273.7 | 100.0 | 7.9
strum | 6 | 100.0 | 95.8 | 83.3 | 3 | 0 | 151.1 | 291.0 | 100.0 | 8.1
noise 0.008 | 432 | 89.8 | 91.8 | 87.0 | 294 | 374 | 7.3 | 40.6 | 86.0 | 0.8
rate 44100 | 288 | 90.0 | 92.2 | 86.8 | 187 | 245 | 6.7 | 39.5 | 87.3 | 1.0
rate 48000 | 288 | 90.6 | 91.9 | 86.8 | 194 | 230 | 6.8 | 38.7 | 86.1 | 1.2
