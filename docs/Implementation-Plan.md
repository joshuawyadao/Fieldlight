# Plan

Prepare a first field test of Fieldlight by adding a compact offline shooting guide and a repeatable path from the existing preview to a Garmin build.

## Scope

- In — Preserve Light, Timing and Weather, add six situations with settings, lighting tips and quick fixes in a separate guide, refresh the interactive preview and prepare a Mac testing checklist.
- Out — Shot lists, extra calculators, account sign-in, automatic installation, camera control and claims about metered exposure or on-wrist speed.

## Action items

- [x] Check the three-page baseline, tests, SDK and Garmin profile availability.
- [x] Add a guide opened with MENU from any existing page. Retain the selected situation in memory and support both Solar display sizes without GPS or weather.
- [x] Add Monkey C cases and extend the offline harness to cover all cards, button actions, sensor state, missing data and circular layouts.
- [x] Update the browser preview to run the same code and test the controls at desktop and phone widths.
- [x] Add a single local readiness command for offline checks, generic compilation and installed Solar targets, with clear reporting when neither profile is available.
- [x] Update README.md and add a short first-test checklist with expected results and remaining physical checks.
- [x] Run the checks and record device-specific blockers. Leave sign-in, installation and the real wrist trial for the user's return.

## Verification

- Passed all 12 offline tests with `make ready`, including nine Monkey C cases through the host adapter. Exercised all six situations across three panels at 260 and 280 pixels.
- Verified hold, tap, navigation, all 18 cards, return to a selected forecast and reopening in local Chrome at 320, 390 and 736 px. Browser fonts and sensor data are simulated.
- Built the generic test and release sources with Connect IQ SDK 9.3.1. Both reported the two unavailable device IDs. The readiness check correctly reported offline-only status. The simulator commands were checked with `make -n`.
- Neither Solar device profile is installed. Target compilation, native simulator tests, USB installation and the one-glance wrist trial remain pending. See [First watch test](First-Test.md).

## Open questions

None.
