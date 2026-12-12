# Plan

Build Fieldlight as a button-operated fēnix 8 Solar app that helps a photographer find the sun, anticipate changes in natural light, and check the next few hours of weather with the phone in a pocket.

## Scope

- In — A new Connect IQ Watch App for 47 mm and 51 mm Solar models, local solar calculations, compass guidance, a light schedule, cached weather, and a way to try the screens before sideloading. This workspace starts without project docs or tests.
- Out — Shot lists, camera control, a phone app, cloud accounts, and exposure metering.

## Action items

- [x] Check the device profiles, developer tools, permissions, and Garmin input contracts.
- [x] Scaffold the Monkey C project, button flow, and round high-contrast display.
- [x] Calculate solar bearing, altitude, sunrise, sunset, and morning and evening golden and blue windows. Test against independent solar references, local midnight, and polar conditions.
- [x] Connect one-shot GPS and the compass. Show location freshness, handle an unavailable heading, and release sensors on exit.
- [x] Present current conditions and three upcoming forecast hours. Test missing, expired, remote, and partial observations.
- [ ] Exercise the button flow at 260 and 280 pixels and document the controls, data limits, and installation in README.md.
- [ ] Run the offline checks and, where the Garmin toolchain and device definitions are available, build and test both targets. Record any remaining hardware checks.

## Verification so far

Garmin SDK 9.3.1 compiled the generic release and test targets. Both warn about the two missing device profiles. The offline harness passed the reference, weather, seasonal, GPS and button tests. The interactive preview and device-specific checks remain.

## Open questions

None.
