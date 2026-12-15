# Plan

Keep Fieldlight dark and make the guide, direction, weather warnings and next sunrise easier to use during a shoot on both fēnix 8 Solar sizes.

## Scope
- In: UP tap and hold handling, stable lighting words, weather context, nighttime hierarchy, tests, simulator checks and user guidance.
- Out: A daylight theme, additional pages, hardware installation and changes to location storage or sensor permissions.

## Action items
- [x] Verify the validation branch, prior event traces, capture baselines and simulator profiles.
- [x] Stabilize the lighting label near boundaries while preserving the live dot and resetting on lost heading. Exercise both sides and wraparound.
- [x] Distinguish a held UP from a tap and respect native MENU without double toggles. Test callback sequences, navigation and overlay state.
- [x] Prioritize unreliable weather and the next sunrise time on the dark dial. Check stale, remote, missing and ordinary data, including forecasts.
- [x] Run make check preview and make ready. Exercise the native tests and timed input replays on the 47 mm and 51 mm simulators. Check the revised layouts using native font measurements.
- [ ] Repeat the bezel clicks on both interactive releases when macOS exposes the simulator window. The timed tests replayed the recorded event sequence.
- [x] Update README.md and docs/First-Test.md with the controls, changes, evidence and remaining physical checks. Save the verified feature branch for review.

## Open questions

None.
