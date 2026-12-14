# Plan

Prepare Fieldlight for a public first release of its source code, preserving the app’s history and keeping device-specific data outside the repository.

## Scope

- In — Portable setup, public documentation, checks for pull requests, an initial GitHub import and protected main with feature branches.
- Out — Publishing Garmin software, signing material, private locations, a store listing or an on-watch installation.

## Action items

- [x] Check the source history, project inventory, attribution, ignore rules and baseline test suite.
- [x] Replace workstation-specific setup with portable configuration. Test the offline preview and both Solar targets when the profiles are present.
- [x] Prepare README.md, public first-test instructions, contribution and security guidance, and feature branch instructions.
- [x] Add an automated CI Verify check for tests and preview generation with read-only access.
- [x] Run local checks and audit every commit, including credentials, generated artifacts and private paths, before publishing.
- [x] Configure the empty public repository and verify the active rules for main and feature branches.

## Publication checks

For the initial import, compare the remote main commit with the audited local commit. Check that the [main rules](https://github.com/joshuawyadao/Fieldlight/rules/29510652) are active and that [CI Verify](https://github.com/joshuawyadao/Fieldlight/actions/workflows/ci.yml) passes on main and the first feature branch. Follow [Contributing](../CONTRIBUTING.md) for subsequent changes.

## Open questions

None.
