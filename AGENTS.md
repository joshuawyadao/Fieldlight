# Fieldlight development

Read [Contributing](CONTRIBUTING.md), [status](docs/Status.md), [architecture](docs/Architecture.md) and [decisions](docs/Decisions.md) before changing the relevant behavior. Check those claims against the actual revision.

## Work safely

- Record the checkout, branch, full commit and local changes. Compare the requested base or PR head. Start independent work on a short-lived `feature/<topic>` from the latest `origin/main`. Reuse a branch only for its own task. Isolate concurrent work and preserve unrelated edits.
- Keep simple work with one owner. Give specialists a specific revision, question and acceptance check. Assign disjoint files to writers. Pause on overlap. The lead verifies evidence and handles Git.
- Diagnose a miss and retry once with a different approach. After a second miss, hand off the objective, attempts, evidence and blocker for one stronger pass. Report unresolved issues. Missing access requires clarification, never a workaround.
- Keep signing keys, Garmin downloads, local configuration, personal locations and generated binaries out of commits and reviews. Use synthetic data.

## Finish a change

- Run `make verify` before pushing. It includes `make check preview`. Add focused regression tests. For watch changes use `make ready` when the SDK and key are available and follow the [watch checklist](docs/First-Test.md). Preserve button-only operation and check both round displays.
- Update affected guidance, status and significant decisions alongside the change. Cite the exact revision, commands, results, unverified targets and remaining risks. Distinguish source inspection, host tests, simulator and hardware.
- Push only an authorized topic branch. Require a PR into `main`, current CI, independent review and all applicable manual evidence. Recheck fixes. Never bypass protections, push directly to main, merge, release or roll back on the maintainer’s behalf without explicit authorization.
