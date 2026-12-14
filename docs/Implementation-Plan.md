# Plan

Prepare Fieldlight for a public first release of its source code, preserving the app’s history and keeping device-specific data outside the repository.

## Scope

- In — Portable setup, public documentation, checks for pull requests, an initial GitHub import and protected main with feature branches.
- Out — Publishing Garmin software, signing material, private locations, a store listing or an on-watch installation.

## Action items

- [x] Check the source history, project inventory, attribution, ignore rules and baseline test suite.
- [x] Replace workstation-specific setup with portable configuration. Test the offline preview and both Solar targets when the profiles are present.
- [ ] Prepare README.md, public first-test instructions, contribution and security guidance, and feature branch instructions.
- [x] Add an automated CI Verify check for tests and preview generation with read-only access.
- [ ] Run local checks and audit every commit, including credentials, generated artifacts and private paths, before publishing.
- [ ] Configure the GitHub repository and protections. Import the audited history, confirm the checks and verify main and feature branch behavior.

## Open questions

None.
