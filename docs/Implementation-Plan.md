# Plan

Make each UP hold toggle the guide once from Light, Timing or Weather by handling a physical press and its Garmin callbacks as one gesture.

## Scope
- In: The UP and MENU handlers, tap navigation, guide state, regression tests, both Solar builds and watch test instructions.
- Out: Reinstalling Fieldlight, changing the watch menu, changing other shortcuts and merging the pull request.

## Action items
- [x] Compare the reported 47 mm behavior with the existing Solar event sequence and reproduce missed or duplicate actions offline.
- [x] Extend tests/offline.test.mjs to cover repeated holds on all three pages, partial and reordered events, quick taps, guide cards and retained selections.
- [x] Fix press tracking in FieldlightApp.mc and FieldView.mc while preserving native MENU, touch navigation, BACK and cancellation when hidden.
- [x] Run focused UP tests, make check preview and make ready. Exercise native tests and the guide on the 47 mm and 51 mm Solar simulators.
- [x] Update README.md and docs/First-Test.md to describe the controls and separate simulator evidence from the remaining wrist check.
- [x] Check the final diff and prepare the existing feature branch for CI. Leave the merge to the maintainer.

## Validation

- All 23 offline checks passed. The preview and both Solar releases built successfully.
- Both Solar simulators passed a short UP tap and a guide open and close from each page using the bezel buttons. Timing kept the selected dawn. Weather reopened Walking portrait and returned to current conditions. The forecast selection check used offline sample data.
- Each native test report showed 10 passes and zero failures or errors. The Garmin test runner then exited with status 1 on both sizes. Both interactive runs exited normally.
- The revised build still needs the physical [UP button check](First-Test.md#up-button-check).

## Open questions
- None
