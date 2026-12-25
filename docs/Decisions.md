# Design decisions

Maintained by the project maintainer · Reviewed December 25, 2026

These records explain the [current design](Architecture.md). For a consequential change, add the date, choice, reason, tradeoff and evidence. Link to any decision it replaces.

## Keep the first check offline

**Accepted.** A contributor can run `make verify` without a Garmin account or signing key. The [host tests](../tests/offline.test.mjs) share watch logic with the browser preview. That makes regressions easy to reproduce but also gives both paths the same blind spots. Use [separate native and device checks](Status.md#evidence-to-collect) for watch behavior.

## Keep shooting locations transient

**Accepted.** [FieldView](../source/FieldView.mc) reuses a recent timestamped fix in memory and expires it. This limits retained location data. The photographer may need a fresh fix after a delay. Keep the guide accessible without GPS and test missing readings before relying on the display.

## Report simulator results and runner exits separately

**Accepted December 25, 2026.** Keep the original runner output and require a complete matching test report and a successful process exit. Saved macOS SDK 9.3.1 logs showed exit 1 both after all tests passed and when no report arrived. Treating that code as success could conceal a lost connection. This means a [known parser mismatch](First-Test.md#reading-simulator-results) still fails the command. Recheck the report format and [synthetic cases](../tests/simulator.test.mjs) when changing SDK versions.
