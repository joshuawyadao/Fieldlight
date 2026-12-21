# Plan

Keep Fieldlight’s offline checks and preview off Node 26 releases affected by the V8 JSON parser advisory.

## Scope
- In: Local Node 26 patch, Makefile prerequisites, offline tests and setup guidance.
- Out: Watch behavior, Garmin builds, changes to CI’s Node 24 line and other projects’ runtime settings.

## Action items
- [x] Confirm the affected range and the Node binary selected by Make.
- [x] Install the patched 26.15.1 runtime through nvm without changing the default alias.
- [x] Test vulnerable, fixed and unaffected versions plus Make’s explicit NODE override.
- [x] Check the selected runtime before check and preview, including their use by ready.
- [x] Update README.md and CONTRIBUTING.md with safe versions and recovery steps.
- [ ] Run make check preview, verify both preview markers and confirm CI Verify in the PR.

## Open questions
None.
