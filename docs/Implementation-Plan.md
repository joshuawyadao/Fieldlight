# Plan

Make Camera Mode respond on the DOWN press, track turns at up to 20 Hz and reuse the existing rendered screen between content changes.

## Scope
- In: Adaptive tracking, cached drawing, physical and standalone DOWN input, preview behavior and regression coverage on feature/camera-rotation for PR #2.
- Out: Changing the saved angle format, smoothing, 15-second safety limit or START gesture, installing a watch build, measuring hardware battery life and merging.

## Action items
- [x] Trace the timer, sensor, DOWN and drawing paths and map the relevant tests and watch instructions.
- [x] Cover adaptive timing, failed timer changes, stale sensor data, callback cleanup and the unchanged unlock limit.
- [x] Switch one motion timer between 100 ms at rest and 50 ms in motion, falling back safely if fast tracking is unsupported.
- [x] Reuse the existing bitmap for angle changes and refresh it for content, status, display size and graphics memory changes.
- [x] Toggle on physical DOWN once, suppress duplicate callbacks and preserve page navigation and standalone gestures.
- [x] Keep the browser preview responsive and accessible through rate changes and cached frames.
- [ ] Update README.md and docs/First-Test.md with the new behavior and a focused physical retest.
- [ ] Run the focused tests, make check preview, make ready, both preview sizes and both Solar simulator test targets before pushing this PR branch.

## Open questions
- None
