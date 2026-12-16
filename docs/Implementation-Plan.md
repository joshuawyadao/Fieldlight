# Plan

Make unlocked Camera Mode follow wrist movements more smoothly with 100 ms accelerometer polling and light angular smoothing.

## Scope
- In: Update PR #2 on feature/camera-rotation, preserve full-circle rotation, DOWN locking, persistence and the current Solar layouts.
- Out: New controls, camera pairing, hardware installation, guaranteed device frame rates and merging.

## Action items
- [x] Trace CameraMode, FieldView lifecycle, the Garmin AccelMag sample, preview and mock timers.
- [x] Poll current acceleration every 100 ms only while unlocked and retain support for devices requiring sensor activation.
- [x] Smooth across the shortest arc, hold steady near flat or missing readings and save the last drawn angle on DOWN.
- [x] Exercise cadence, jitter, wraparound, interrupted tracking and persistence in host and native tests.
- [x] Drive the preview through the same timer and angle logic, then check motion and locking on both round sizes.
- [x] Update README.md and docs/First-Test.md for the new behavior and physical checks.
- [x] Run focused tests, make check preview and make ready. Both Solar simulator reports show 14 passes each, but monkeydo exits 1 after reporting results.
- [x] Prepare the existing feature branch for review and CI on PR #2.

## Open questions
- None
