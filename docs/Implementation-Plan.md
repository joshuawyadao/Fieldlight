# Plan

Keep the photographer’s chosen forecast across refreshes and display light windows and forecasts using the shoot location’s time at each event, including daylight saving changes.

## Scope
- In: Forecast selection, local dates and times, the offline preview, regression tests, documentation and both fēnix 8 Solar simulator profiles on the existing PR branch.
- Out: Camera Mode, changes to the solar equations, new permissions, watch installation and merging the PR.

## Action items
- [x] Trace weather refresh, guide return and clock formatting through the app, the preview and the tests.
- [x] Reproduce the two failures with focused tests, including list changes and spring and autumn clock changes.
- [x] Preserve the selected forecast by timestamp through refresh and guide return. Return to current conditions when it disappears. Keep the preview consistent.
- [x] Apply Garmin’s location-aware calendar to each event with a watch-local fallback and preserve absolute countdowns.
- [x] Update README.md and docs/First-Test.md with the selection rules, time-zone behavior and field checks.
- [x] Run the targeted regressions, make check preview and make ready. Retest both native suites, forecast rollover, clock changes and bezel navigation on the 47 mm and 51 mm simulators.
- [x] Review the diff and record results for the existing PR branch. Check CI on GitHub after pushing.

## Validation

- The four new selection cases failed against the original branch. The four new clock-change cases failed before the formatter fix. All 31 offline checks now pass. The preview and both Solar release builds succeeded.
- Garmin’s native reports showed 12 passes and zero failures or errors on each size. The SDK test runner still returned status 1 after printing those results. Both interactive runs exited normally.
- Controlled simulator runs checked 45 screen states per size, at 260 and 280 pixels. Both retained a future hour through refresh, guide return and a shorter feed, then showed current weather on expiry. San Francisco and Sydney transition examples matched the expected local times.
- Bezel taps selected Weather and a future hour on both profiles. Paired UP holds opened and closed the guide on each page, with the same forecast selected on return. Physical hardware checks remain in [First-Test.md](First-Test.md).

## Open questions
- None
