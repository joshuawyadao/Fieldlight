# Plan

Correct the constant 180° offset confirmed at every angle on the 47 mm watch and replace pauses followed by large jumps with smaller steps toward each new reading.

## Scope
- In: Watch orientation, direct and batched readings, 100 ms tracking, preview inputs, tests and retest instructions for PR #2.
- Out: Changing controls, overwriting saved angles, extending the 15-second timeout, sideloading and merging.

## Action items
- [x] Reproduce the half-turn offset and single-frame batch jump through the host adapter with simulated poses.
- [x] Add failing camera tests for upright and side poses, intermediate frames, seam crossings and interrupted turns on both displays.
- [x] Correct the sensor reference for both input paths and keep the preview slider consistent with physical poses.
- [x] Smooth large turns and batch updates on the existing 100 ms clock while preserving the flat guard, stale-data checks and timeout.
- [x] Check lock, retry, BACK, failed reads and timeout during movement with focused host and native tests.
- [x] Update README.md and docs/First-Test.md with the hardware result, limits and a short orientation retest.
- [x] Run make check preview, make ready and both Solar simulator test targets, and prepare the current PR branch.

## Verification
- The original upright case settled at 0° instead of 180°. Both input paths covered a 90° turn in eight 100 ms steps. In a host sweep of 25,920 simulated turns, no step exceeded 18° within numerical precision.
- All 52 offline checks passed. Both browser preview sizes passed double-press entry, the 180° crossing, mid-turn lock and the 15-second timeout.
- Generic builds and both Solar releases compiled. Each simulator reported 15 passes, zero failures and zero errors before the runner returned its existing exit code of 1.
- The new build still needs a physical retest for orientation and the time between fresh readings.

## Open questions
- None
