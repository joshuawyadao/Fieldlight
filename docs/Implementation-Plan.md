# Plan

Restore Camera Mode rotation when direct acceleration readings stall and bound each unlocked session so a missed lock cannot keep the sensor running indefinitely.

## Scope
- In: Update PR #2 on feature/camera-rotation with sensor validation, a 15-second unlock limit, visible status, tests, preview and watch instructions.
- Out: Installing a build, changing Garmin settings, merging or claiming the cause of the physical watch freeze.

## Action items
- [x] Trace the watch input, sensor, drawing and cleanup paths and reproduce stale readings in the host adapter.
- [x] Add failing offline cases for stale and invalid data, delayed batches, expiry, callback cleanup, retries and preserving the last confirmed angle.
- [x] Keep 100 ms smoothing for fresh samples and let usable batches take over when direct data stalls without allowing stale values to reverse a turn.
- [x] Enforce 15 seconds per unlock with elapsed time, release resources on failures and timeout, and keep DOWN and BACK available.
- [x] Show unambiguous tracking and timeout status, and keep the preview synchronized even at a stationary angle.
- [x] Cover native math and timing, run focused checks, make check preview, make ready and both Solar simulator profiles.
- [x] Update README.md and docs/First-Test.md with the limits, controls, recovery and physical verification gap.
- [x] Prepare the branch for PR #2 with local results and the remaining device check.

## Verification
- The stale-reading reproduction moved from 0° to the expected 90°. All 46 offline tests passed. Both previews restored the saved angle at the 15-second boundary.
- Generic and both Solar releases built successfully. Both simulator sizes showed Unlocked, Timed out and a successful retry. Each native report showed 15 passes and zero failures, followed by the existing runner exit code 1.
- CI and review results belong to PR #2. Physical rotation and the apparent freeze remain unverified on this build.

## Open questions
- None
