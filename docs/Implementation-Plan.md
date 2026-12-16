# Plan

Make the current Fieldlight screen readable in a shooting grip by letting DOWN unlock continuous wrist rotation and lock the chosen angle.

## Scope
- In: Hold START to enter, BACK to leave, gravity-based rotation on both Solar sizes, local angle storage and preview.
- Out: Camera pairing, changing system orientation, hardware installation and merging.

## Action items
- [x] Trace button dispatch, compass ownership, rendering and host tests.
- [ ] Preserve short START actions and the underlying page or guide while in Camera Mode.
- [ ] Filter accelerometer readings, handle flat poses and wraparound, and stop tracking on lock, hide or exit.
- [ ] Rotate the display around its center and indicate lock state on both sizes.
- [ ] Extend the preview and offline tests for the controls, sensor lifecycle, persistence and rendering.
- [ ] Update README.md and docs/First-Test.md with usage and physical wrist checks.
- [ ] Run make check preview and make ready, review the diff and push the feature branch for review.

## Open questions
- None
