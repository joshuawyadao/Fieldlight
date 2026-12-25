# First watch test

The question for this test is whether you can spot the answer in one glance and get back to your camera. Time spent navigating to a card counts separately.

## On the Mac

1. Follow the [build setup](../README.md#build-and-install) to install the Connect IQ SDK, download your fēnix 8 **Solar** profile and configure `local.mk` with your own signing key. The [browser preview](../README.md#try-it) works without these steps.
2. From the Fieldlight folder run `make ready`. Wait for **Published** and your exact release path below. **Offline only** means neither watch file was built. If your model was skipped or failed, fix the problem and rebuild before copying anything.
3. Run `make simulator`. Wait for the simulator to open, then use the commands for your model in order. Check its test report for failures before loading the interactive app.

| Solar case | Native tests | Interactive app | Release for USB |
| --- | --- | --- | --- |
| 47 mm | `make test47` | `make run47` | `build/47mm/FLight.prg` |
| 51 mm | `make test51` | `make run51` | `build/51mm/FLight.prg` |

`make ready` moves both prior releases into separate folders under `build/recovery/` before checks begin. `make solar47` and `make solar51` do this only for the requested size. Each backup is named `FLight.prg.previous`. Keep these for recovery only. Let one build finish before starting another for the same model in this folder.

If the display or buttons fail in the simulator, record the model, screen, input and result. For a watch trial, follow the [sideload steps](../README.md#build-and-install) using only the matching release above.

## Reading simulator results

For a build without opening the simulator, use `make compile-test47` or `make compile-test51`. These commands only compile the test programs. Never sideload them.

With the simulator open, `make test47` and `make test51` print the original output, then report the device, test result, expected count and `monkeydo` exit. Record both outcomes.

| Report | Interpretation |
| --- | --- |
| `passed` and exit 0 | Every native test in the checkout appeared once as PASS and the totals matched. |
| `passed` and exit 1 | The report passed and the command failed. Preserve both results and check the SDK version. |
| `failed` | Inspect the first failed test or error before continuing. |
| `missing` or `incomplete` | Check the simulator connection, test list and report format. A summary line alone cannot verify the suite. |

The macOS Connect IQ SDK 9.3.1 runner prints the summary, then removes the equals signs before looking for fields such as `passed=`. This can leave its pass flag false. Replaying both saved 16-test reports reproduced the mismatch. A separate attempt exited 1 with no report at all. The [report checker](../tools/simulator-tests.mjs) keeps every nonzero runner exit and fails if the report cannot verify the current suite. See the [decision record](Decisions.md#report-simulator-results-and-runner-exits-separately).

## Camera Mode

Check both Solar simulators first. On the 47 mm watch, the previous build kept text upright and turned more smoothly. The 15-second timeout worked. Wrist tracking and DOWN still felt slow. Check those two behaviors again on this build. An earlier build appeared to stop responding to buttons. The cause is unconfirmed. The timeout requires the app to keep processing events and cannot restart a stalled watch.

If controls stop responding, stop testing. Try BACK once. If the watch stays unresponsive, follow [Garmin’s restart guidance](https://support.garmin.com/en-US/?faq=LePCURziXd4A5qZLwqKEwA). Keep Fieldlight closed after recovery. Record the model, firmware, last visible label and elapsed time without trying to repeat the freeze.

1. Leave the Voice Command shortcut enabled. Choose a guide card and tap START once. Wait for **LIGHT CHECK**. Double-press START with less than 350 ms between taps. Confirm **Locked** appears on the same tip and Voice Command stays closed.
2. Press **DOWN** (bottom left) and briefly keep it pressed. Look for amber **Unlocked** before release. Releasing should leave it unlocked. Wait until 15 seconds have passed since the press. Expect **Timed out** and the previously saved angle on the same card. DOWN starts a fresh attempt. BACK exits to the six dots. If startup fails, expect **No sensor** and a working BACK button.
3. In the browser preview, unlock, move the wrist slider and press DOWN mid-turn. **Locked** should preserve the visible frame. Check both pointer and keyboard activation. Press START and verify the next guide tip and lock label appear together. Unlock, change the angle again and allow the timeout to restore that lock. Repeat without moving the slider. Confirm a manual lock lasts past 15 seconds.
4. Unlock, change angle and press BACK. Re-enter and confirm the previous lock survived. Double-press START on Light, Timing and Weather. Check that entry leaves GPS, the selected light window and the forecast hour unchanged. Check that BACK restores ordinary navigation and the Light compass resumes with a valid fix.
5. On the updated watch build, hold the face nearly vertical with its 12 o’clock edge up. Unlock and check that the text settles upright. Slowly rotate to each side, then past 180°. Watch for several small steps after a large turn and a smooth 180° crossing. Check that the text holds still when the watch is nearly flat and the footer stays readable. The target is 10 Hz at rest and 20 Hz during a turn. Note any pause before movement starts separately from how long it takes to catch up. Sensor readings may arrive less frequently.
6. Press DOWN mid-turn to lock the visible angle. Release and confirm the screen stays locked. Unlock again, move, pause and move once more. Check that **Timed out** restores the lock 15 seconds after unlocking, regardless of movement. Change grip and reopen Fieldlight to check persistence.

## UP button check

Test the middle-left button on the watch. The previous 47 mm build sometimes stayed on Light during a hold or left the guide open after a second hold on Weather. The revised handler passed the bezel checks on both Solar simulators. Repeat them on hardware before merging.

1. Start on Light. Tap **UP** once for Weather and **BACK** once for Light. Try the guide on Light before requesting GPS. If the dial needs a location, press **START** outdoors after closing the guide and wait for a fix before checking Timing.
2. On each row below, hold **UP** for about a second, release it fully, then hold it again to close. Repeat with two three-second holds. Each hold should toggle the guide once. Releasing must leave the page and card alone.

| Starting page | Before opening | After closing |
| --- | --- | --- |
| Light | Note the sun dial or GPS prompt. | Light is still visible. |
| Timing | Press **DOWN** from Light and use **START** to choose a different dawn or dusk. | The same date and window are selected. |
| Weather | Press **DOWN** from Timing and choose a future hour with **START** if available. | The same hour remains while it is still offered. If it expires or disappears, expect current conditions. A sync prompt is fine without weather data. |

If a hold fails, note the page, the watch software version, what appeared while holding and what stayed on screen after release. Use **BACK** from the guide's **START HERE** screen to return to the opening page.

## Clock and forecast checks

- **Forecast refresh.** Just before the hour, tap START from current conditions, wait for the first forecast, then tap START again to select the second. Note the date and hour. Open the guide, close it after the hour changes and verify the selected time remains. The weather values can update. Repeat with Weather left open. If Garmin withdraws the selected hour or it expires, expect current conditions.
- **Clock changes.** With a recent GPS fix, check the next sunrise on Light against the same date on Timing. Compare with a local sunrise reference for the shoot location. A countdown measures elapsed time even if the local clock jumps or repeats an hour.
- **Simulator.** The native tests in `tests/LocalTimeTests.mc` check March and November transitions and a local midnight using fixed San Francisco examples. Run both Solar test targets. No change to the Mac or watch clock is needed.

## First five minutes

- [ ] **Guide.** From Weather, press BACK for Light. Hold UP to open the guide. On a fresh launch the first card is Backlit portrait. Press DOWN once from that card for Walking portrait. Read the shutter speed, tap START, wait for the light check and tap START again for the blur fix. Expect 1/500 and a suggestion to try 1/1000.
- [ ] **Get back quickly.** Press BACK twice to return to Light. Hold UP again. Walking portrait should reappear at settings. Hold UP to close it.
- [ ] **Direction.** Outdoors, use START for GPS. Hold the watch level with 12 o’clock toward the subject. Rock your wrist slightly near a label change. The dot should move while the words stay steady. Turn a quarter turn and expect the label to update. Without heading data, expect a numeric bearing only.
- [ ] **Timing.** Press DOWN. Check that the date and next light window make sense in local time. START cycles dawn and dusk. Verify text fit around the dial.
- [ ] **Weather.** Press DOWN. Read the rain chance and any amber warning in one glance. Check the age and site. Select a forecast hour with START if available.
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
