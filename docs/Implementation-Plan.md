# Plan

Replace the conflicting START hold with two quick START presses so Fieldlight can open Camera Mode without changing Garmin Voice Command settings.

## Scope
- In: Update PR #2 on feature/camera-rotation, keep single START actions, DOWN rotation locking, BACK exit and the browser preview aligned.
- Out: Remapping system shortcuts, changing rotation or storage, installing on hardware and merging.

## Action items
- [x] Trace the key and select callbacks, existing timers, button tests and preview.
- [x] Count two physical START taps with less than 350 ms between the first release and second press.
- [x] Defer a lone tap outside Camera Mode, guard duplicate events and clear pending input on navigation or hide.
- [x] Test GPS, Timing, Weather and guide actions, holds, delayed timers, interruptions and Camera Mode controls.
- [ ] Update the preview, README.md and docs/First-Test.md with the revised controls.
- [x] Run focused checks, make check preview and make ready, and verify both round displays.
- [ ] Push to PR #2 and check CI, reviews and mergeability.

## Open questions
- None
