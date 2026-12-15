# First watch test

The question for this test is whether you can spot the answer in one glance and get back to your camera. Time spent navigating to a card counts separately.

## On the Mac

1. Follow the [build setup](../README.md#build-and-install) to install the Connect IQ SDK, download your fēnix 8 **Solar** profile and configure `local.mk` with your own signing key. The [browser preview](../README.md#try-it) works without these steps.
2. From the Fieldlight folder run `make ready`. Look for the release path matching your watch. An **Offline only** message means no device file was built. If one size is installed, a warning about the other model can remain.
3. Run `make simulator`. Wait for the simulator to open, then use the commands for your model in order. Check its test report for failures before loading the interactive app.

| Solar case | Native tests | Interactive app | Release for USB |
| --- | --- | --- | --- |
| 47 mm | `make test47` | `make run47` | `build/47mm/FLight.prg` |
| 51 mm | `make test51` | `make run51` | `build/51mm/FLight.prg` |

If the display or buttons fail in the simulator, record the model, screen, input and result. For a watch trial, follow the [sideload steps](../README.md#build-and-install) using only the matching release above.

## First five minutes

- [ ] **Tap and hold.** From Light, tap UP for Weather, then BACK for Light. Hold UP past 0.6 seconds and release after three seconds. Expect Backlit portrait to open once and stay selected without GPS. Press DOWN for Walking portrait. Read the shutter speed, then use START twice for the blur fix. Expect 1/500 and a suggestion to try 1/1000.
- [ ] **Get back quickly.** Press BACK twice to return to Light. Hold UP again. Walking portrait should reappear at settings. Hold UP to close it.
- [ ] **Direction.** Outdoors, use START for GPS. Hold the watch level with 12 o’clock toward the subject. Rock your wrist slightly near a label change. The dot should move while the words stay steady. Turn a quarter turn and expect the label to update. Without heading data, expect a numeric bearing only.
- [ ] **Timing.** Press DOWN. Check that the date and next light window make sense in local time. START cycles dawn and dusk. Verify text fit around the dial.
- [ ] **Weather.** Press DOWN. Read the rain chance and any amber warning in one glance. Check the age and site. Select a forecast hour with START if available. Hold UP twice to open and close the guide. The same hour should remain unless it has passed. Missing weather should show a sync prompt.
- [ ] **After dark.** On Light, find the white sunrise time and read the quieter date below it. Check the bearing and answer separately how long until blue hour. Use your usual backlight level.
- [ ] **Exit.** BACK returns to Light. A second BACK exits. Verify on the physical watch with the hand you normally use while carrying a camera.

## One-glance trial

With a relevant screen already open, look for about one second and look away. Try this in direct sun, shade, dusk and darkness. Record wrong answers and extra glances. Then count button presses from Light to the same information.

| Question | Answer recalled after one glance | Presses from Light | What slowed you down |
| --- | --- | --- | --- |
| What shutter speed for walking? | | | |
| When does the light change? | | | |
| How likely is precipitation next hour? | | | |
| Is the observation current and nearby? | | | |
| When is sunrise, and when does blue hour start? | | | |

If an answer is hard to read, enlarge or shorten the main line. If finding it takes too many presses, change the shortcut first. Save additional calculators and shot lists for a later decision.
