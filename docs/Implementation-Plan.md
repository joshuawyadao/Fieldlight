# Plan

Improve the offline Fieldlight preview and turn the Camera Mode workload measurements into repeatable regression checks while preserving the watch app under manual test.

## Scope
- In: Standalone and embedded preview controls, synthetic conditions, button labels, simulated performance limits, automated tests and documentation on draft PR #2.
- Out: Watch source, Garmin test programs, resources, device builds, installations, foreground windows, live readings and hardware performance claims.

## Action items
- [x] Check the clean camera branch at `a531a85`, draft head, main, preview, host adapter and earlier workload measurements.
- [x] Have the benchmark owner add deterministic checks for both sizes in tests/benchmark.test.mjs covering workload, motion timing, lock and cleanup.
- [x] Have the lead add size and scenario controls, reset, accurate action labels and safe preview timer handling in tools/preview.html.
- [x] Exercise both displays, synthetic weather, polar light, delayed batches, silent sensors, selection and reset in preview tests.
- [x] Add make benchmark and run the preview checks and benchmarks through make verify without requiring a browser or SDK in CI.
- [x] Verify the generated preview with an isolated Chromium Headless Shell, including keyboard and pointer controls, narrow layouts and accessible names.
- [x] Update README.md, CONTRIBUTING.md, docs/Architecture.md, docs/Decisions.md and docs/Status.md with usage, measurements and limitations.
- [x] Run make verify, compare all watch inputs and existing binaries and check the integrated diff.
- [x] Group the benchmarks with the preview tests for the two existing verification summaries, rerun all checks and push the branch for CI Verify.

## Open questions
- None
