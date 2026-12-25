# Plan

Reproduce Camera Mode failures offline and protect both Solar install paths from skipped and failed builds while the maintainer tests the current watch app.

## Scope
- In: Host fault injection, model-specific release staging and recovery, synthetic build tests and installation guidance on draft PR #2.
- Out: Changes to watch code or behavior, existing local watch files, simulator sessions, hardware testing, installation and merging.

## Action items
- [x] Confirm the clean camera branch at `f199b9d`, the PR head, current main and existing build and host checks.
- [ ] Have the test owner simulate graphics failures, failed saves, missing readings and dropped DOWN releases at both sizes in tests/offline.test.mjs.
- [ ] Have the lead protect the release paths before checks and publish only fresh successful output for each model, preserving prior files for recovery.
- [ ] Exercise skipped profiles, early failures, missing or partial output and independent successes with a temporary fake SDK.
- [ ] Run focused host and build tests in the shared checkout, then inspect the combined diff and compare watch inputs.
- [ ] Run make ready and both native test compiles in an isolated export and compare releases with the current manual builds.
- [ ] Update README.md, docs/First-Test.md, docs/Status.md and docs/Decisions.md with copy rules, known failures and verification limits.
- [ ] Run make verify, check the final diff and push the camera branch for CI Verify.

## Open questions
- None
