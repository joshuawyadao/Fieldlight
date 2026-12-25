# Plan

Prepare Camera Mode PR #2 for review while the maintainer tests the unchanged watch build from `2ce6b2d`.

## Scope
- In: Sync with main, repeatable Camera Mode timing and cleanup tests, simulator exit diagnosis, forecast and solar test coverage.
- Out: Changes to watch behavior, signing or installation, a shared or foreground simulator, hardware claims, publishing a release or merging the PR.

## Action items
- [x] Check the clean camera branch, live PR head, current main and saved reports for both models.
- [x] Merge `f955fee` into the camera branch and retain both earlier plan records.
- [ ] Give one builder Camera Mode host tests for repeated turns, locks, timeout, errors and recovery on both sizes.
- [x] Add host and native coverage in WeatherTests.mc and SolarTests.mc for duplicate hours, wind boundaries and polar events.
- [ ] Trace simulator exits using saved reports and the local runner. Check success, failure and missing evidence without weakening failure handling.
- [ ] Update README.md, docs/First-Test.md, docs/Status.md and docs/Architecture.md with coverage, verification limits and remaining manual checks.
- [ ] Run focused tests and make verify in the integrated checkout. Use isolated build output for make ready and both native test builds.
- [ ] Compare production inputs with the tested revision, review the combined diff and push to PR #2 for CI Verify.

## Open questions
- None
