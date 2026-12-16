# Plan

Make each UP hold toggle the guide once from Light, Timing or Weather by handling a physical press and its Garmin callbacks as one gesture.

## Scope
- In: The UP and MENU handlers, tap navigation, guide state, regression tests, both Solar builds and watch test instructions.
- Out: Reinstalling Fieldlight, changing the watch menu, changing other shortcuts and merging the pull request.

## Action items
- [ ] Compare the reported 47 mm behavior with the existing Solar event sequence and reproduce missed or duplicate actions offline.
- [ ] Extend tests/offline.test.mjs to cover repeated holds on all three pages, partial and reordered events, quick taps, guide cards and retained selections.
- [ ] Fix press tracking in FieldlightApp.mc and FieldView.mc while preserving native MENU, touch navigation, BACK and cancellation when hidden.
- [ ] Run focused UP tests, make check preview and make ready. Exercise native tests and the guide on the 47 mm and 51 mm Solar simulators.
- [ ] Update README.md and docs/First-Test.md to describe the controls and separate simulator evidence from the remaining wrist check.
- [ ] Check the final diff, save the existing feature branch and verify CI without merging.

## Open questions
- None
