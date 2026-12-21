# Plan

Give Fieldlight contributors a reproducible offline verification command and a map of the evidence still needed on a watch.

## Scope
- In: Contributor guidance, project status, architecture and decisions, documentation checks, preview validation and the existing CI job.
- Out: Watch behavior, native builds, signing material, unrelated branches, repository settings and releases.

## Action items
- [ ] Confirm the baseline and the files shared with work in progress.
- [ ] Keep `make check preview` available and add `make verify` for all offline gates.
- [ ] Test guide presence, broken links, missing sections, images and invalid paths with synthetic examples.
- [ ] Reuse the same gates in CI Verify, including both preview markers.
- [ ] Link design, decisions, status, recovery and device evidence from CONTRIBUTING.md and AGENTS.md.
- [ ] Update the pull request template with the review and release checks.
- [ ] Keep this checklist as Verification-Plan.md and leave the prior implementation record intact.
- [ ] Run the offline suite, check the final diff for privacy and overlap, and rehearse compatibility separately.

## Open questions
None.
