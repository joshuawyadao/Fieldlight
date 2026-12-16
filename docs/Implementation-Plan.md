# Plan

Keep the photographer’s chosen forecast across refreshes and display light windows and forecasts using the shoot location’s time at each event, including daylight saving changes.

## Scope
- In: Forecast selection, local dates and times, the offline preview, regression tests, documentation and both fēnix 8 Solar simulator profiles on the existing PR branch.
- Out: Camera Mode, changes to the solar equations, new permissions, watch installation and merging the PR.

## Action items
- [x] Trace weather refresh, guide return and clock formatting through the app, the preview and the tests.
- [ ] Reproduce the two failures with focused tests, including list changes and spring and autumn clock changes.
- [x] Preserve the selected forecast by timestamp through refresh and guide return. Return to current conditions when it disappears. Keep the preview consistent.
- [ ] Apply Garmin’s location-aware calendar to each event with a watch-local fallback and preserve absolute countdowns.
- [ ] Update README.md and docs/First-Test.md with the selection rules, time-zone behavior and field checks.
- [ ] Run the targeted regressions, make check preview and make ready. Retest both native suites, forecast rollover, clock changes and bezel navigation on the 47 mm and 51 mm simulators.
- [ ] Review the diff, record results, push the existing branch and check CI for the new PR commit.

## Open questions
- None
