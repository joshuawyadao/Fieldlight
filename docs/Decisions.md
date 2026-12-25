# Design decisions

Maintained by the project maintainer · Reviewed December 20, 2026

These records explain the [current design](Architecture.md). For a consequential change, add the date, choice, reason, tradeoff and evidence. Link to any decision it replaces.

## Keep the first check offline

**Accepted.** A contributor can run `make verify` without a Garmin account or signing key. The [host tests](../tests/offline.test.mjs) share watch logic with the browser preview. That makes regressions easy to reproduce but also gives both paths the same blind spots. Use [separate native and device checks](Status.md#evidence-to-collect) for watch behavior.

## Keep shooting locations transient

**Accepted.** [FieldView](../source/FieldView.mc) reuses a recent timestamped fix in memory and expires it. This limits retained location data. The photographer may need a fresh fix after a delay. Keep the guide accessible without GPS and test missing readings before relying on the display.
