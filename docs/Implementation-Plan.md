# Plan

Correct the upside-down Camera Mode view reported on the 47 mm watch and ease abrupt changes as the watch receives new wrist angles.

## Scope
- In: Watch orientation, direct and batched readings, 100 ms tracking, preview inputs, tests and retest instructions for PR #2.
- Out: Changing controls, overwriting saved angles, extending the 15-second timeout, sideloading and merging.

## Action items
- [x] Reproduce the half-turn offset and single-frame batch jump through the host adapter with simulated poses.
- [ ] Add failing camera tests for upright and side poses, intermediate frames, seam crossings and interrupted turns on both displays.
- [ ] Correct the sensor reference for both input paths and keep the preview slider consistent with physical poses.
- [ ] Smooth large turns and batch updates on the existing 100 ms clock while preserving the flat guard, stale-data checks and timeout.
- [ ] Check lock, retry, BACK, failed reads and timeout during movement with focused host and native tests.
- [ ] Update README.md and docs/First-Test.md with the hardware result, limits and a short orientation retest.
- [ ] Run make check preview, make ready and both Solar simulator test targets, then update the current PR branch.

## Open questions
- None
