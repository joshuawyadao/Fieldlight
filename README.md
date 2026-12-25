# Fieldlight

A button-operated Connect IQ photography assistant for the [47 mm](https://developer.garmin.com/connect-iq/device-reference/fenix8solar47mm/) and [51 mm](https://developer.garmin.com/connect-iq/device-reference/fenix8solar51mm/) fēnix 8 Solar. Find the light, check the forecast or look up a starting exposure without taking out a phone.

[![Fieldlight checks](https://github.com/joshuawyadao/Fieldlight/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/joshuawyadao/Fieldlight/actions/workflows/ci.yml)

<p align="center">
  <img src="docs/images/light.png" width="23%" alt="Sun at 238 degrees with side light from the right and 17 minutes to sunset">
  <img src="docs/images/timing.png" width="23%" alt="Dusk golden hour from 16:10 to 17:09 and blue hour to 17:20">
  <img src="docs/images/weather.png" width="23%" alt="Partly cloudy, 10 percent chance of precipitation and 8 mph wind">
  <img src="docs/images/guide.png" width="23%" alt="Walking portrait starting point of 1/500 second, f/4 and Auto ISO">
</p>

*Light, Timing, Weather and the shooting guide in the browser preview with simulated readings.*

Fieldlight is an independent prototype. It builds for both Solar case sizes. Compass alignment, outdoor readability and button behavior still need [testing on a watch](docs/First-Test.md).

## Try it

For the offline tests and interactive preview, use GNU Make and a current Node.js 24 release to match CI. If you use Node 26, install 26.15.1 or later to include the [JSON parser security fix](https://github.com/advisories/GHSA-x786-6gw9-p85p). You can try the app without a Garmin account, SDK or signing key.

```sh
git clone https://github.com/joshuawyadao/Fieldlight.git
cd Fieldlight
make check preview
```

Open `build/Fieldlight.html` in a browser. Choose **47 mm** (260 px) or **51 mm** (280 px). Switch sizes at any time to compare the same page, guide card or camera angle. The preview runs the watch’s solar math, button handlers and drawing code with simulated inputs. Browser fonts approximate the watch.

The default scene is San Francisco on December 12, 2026. **Scenario** starts a new example. **Reset** returns to the default time, heading, units and upright angle while keeping your display size.

| Try a scenario | What to look for |
| --- | --- |
| Missing, stale, distant or undated weather | Look for **No forecast**, **OLD DATA**, **FAR SITE** or **VERIFY**. With a forecast available, press START to select an hour. Toggle **Use metric units** and check that the hour stays selected. |
| Partial polar twilight | At 65° S on December 21, sunset has a time but blue hour shows dashes. Times use UTC. |
| Delayed wrist readings | Press DOWN to unlock. The slider starts at 90°. Watch for the first one-second batch, then move the slider again. |
| No wrist readings | Press DOWN. The display holds the saved angle and times out after 15 seconds. |

### Try the controls

Choose **Reset** for this walkthrough.

Try **16:35** and aim at **165°** for side light from the right. Change the heading to **240°** for backlight. Press DOWN for the evening windows, START for tomorrow morning, then DOWN for weather.

Choose **Guide** in the preview, or hold UP with a pointer or the Space key. Press DOWN for Walking portrait. START shows the light check, then the quick fix for motion blur. These are the same cards the watch uses.

Double-press **START** on any page or guide card, or choose **Camera**. Press **DOWN** and set the wrist slider to 0° for upright text. Move it from 179° to 181°. The screen should turn just two degrees once it has settled. Move the slider again and press **DOWN** during the turn to freeze the angle on display. Unlock once more, move the slider and wait 15 seconds to see the saved angle return.

## On a shoot

Hold the watch level with its 12 o’clock edge pointing from the camera toward the subject. The amber dot points toward the sun relative to that edge. If it sits at the top of the dial, the sun is behind your subject. The number always gives a bearing clockwise from true north. With no compass reading the dot disappears and the numeric bearing remains.

The dot follows each heading update. Direction words have a 3° buffer near transitions so a small wrist movement keeps the label steady. After dark, read the large white time for the next sunrise, then its date and bearing. “Blue in” counts down to blue hour.

| Page | What to look for | START |
| --- | --- | --- |
| Light | Sun bearing, elevation, lighting relative to the camera and next change. After dark, the next available sunrise replaces the underground sun. | Request a fresh GPS fix. Press again to cancel. |
| Timing | Golden and blue windows plus sunrise or sunset time and bearing. Opens at the next relevant half of the day. | Cycle dawn and dusk for the current and next solar day. |
| Weather | Condition, cloud cover, precipitation chance, wind and the observation’s age and distance when available. | Cycle up to three upcoming forecast hours and back to current conditions. |

**DOWN** moves forward. Tap **UP** to move backward. Both wrap. **BACK** goes to Light, then exits from Light. LIGHT keeps its system function. No touch or phone interaction is required for navigation.

### Camera Mode

On any page or shooting guide card, **double-press START**. Use two quick taps with less than 350 ms between the first release and the second press. You can leave Garmin’s Voice Command shortcut on the long press. The same page or card stays on screen, locked at your last saved angle, initially upright.

Outside Camera Mode, a single START waits 350 ms for a possible second tap. To step through tips or forecast hours, wait for the display to change before pressing again.

1. Press **DOWN** (bottom left). Rotation unlocks as soon as you press the button. Amber **Unlocked** means the watch is following your wrist for up to 15 seconds.
2. Hold your camera as usual with the watch face tilted toward you. With the face nearly vertical and its 12 o’clock edge at the top, text should be upright. The text follows your wrist through a full circle with light smoothing. Tiny movements and a nearly horizontal watch leave the angle steady.
3. Tap **DOWN** again within 15 seconds when the screen looks right. **Locked** confirms the angle you saw is saved, even if you pressed mid-turn. Repeat whenever you change your grip.

If you see **Timed out**, tracking stopped and the last confirmed angle returned. Movement does not extend the 15 seconds. **No sensor** means tracking could not start or continue. In either case, press **DOWN** to retry or **BACK** to leave. The timeout only applies while unlocked.

**BACK** leaves Camera Mode on the same page or card. Leaving Camera Mode or hiding the app while unlocked discards the unconfirmed angle. In Camera Mode, a single **START** works immediately. UP and switching between guide situations are paused. On Light, the compass and directional dot pause because the watch may be tilted. Use the numeric bearing or exit Camera Mode to aim.

While unlocked, Fieldlight checks the accelerometer every 100 ms at rest (10 Hz). As the screen turns, it targets 50 ms (20 Hz) and eases up to 18° per update. If the watch cannot run at 20 Hz, Fieldlight retries at 10 Hz for that unlock. The watch can still pause between fresh readings. When direct readings are unavailable or unchanged for 900 ms, Fieldlight can use the latest samples from a one-second batch.

Fieldlight rotates a cached image of the current page and refreshes it when content or lock status changes. Locking, timing out, leaving or hiding the app stops tracking. Only the confirmed angle is saved locally. The watch has no connection to the camera.

### Shooting guide and quick fixes

From Light, Timing or Weather, hold **UP** for about 0.6 seconds to open the guide, even without GPS or weather. Release the button, then hold it again to return to the same page. Fieldlight keeps your selected light window or forecast hour while it is still available. A short **UP** tap moves back one page or guide card. Releasing a hold should never move you another step. The [Garmin MENU action](https://developer.garmin.com/connect-iq/user-experience-guidelines/designing-workflows-and-interactions/) also toggles the guide.

- **UP / DOWN** switch between backlit portrait, walking portrait, group portrait, open shade, bright midday and street at dusk. The selected panel stays open so you can compare situations.
- **START** cycles from starting settings to a lighting check, a quick fix and back to settings.
- **BACK** returns from a tip or fix to settings. BACK from settings closes the guide. Holding UP again closes it directly. The last situation stays selected until the app exits. The compass pauses while the guide is open.

Settings are examples. Set shutter and aperture on the camera, use its meter and check the image. Auto ISO has limits. In bright light, use a faster shutter or smaller aperture if the camera is already at its lowest ISO. The fixed midday example assumes full sun. Adapt the aperture to the lens. AF-S locks focus for a stationary subject and AF-C tracks changing distance. See [Fujifilm's focus guide](https://app.fujifilm-dsc.com/en-int/manual/x-t4/taking_photo/autofocus/index.html) and [Nikon's motion guidance](https://www.nikonusa.com/learn-and-explore/c/tips-and-techniques/capturing-or-freezing-motion-in-photos).

### What the readings mean

- **Location.** The app uses a timestamped fix less than one hour old, if available. At 30 minutes, “Refresh GPS” appears in amber with the age of the fix. After an hour the app asks for a new fix. Press START after moving to another location. A request times out after a minute. A failed refresh can leave the preceding valid location in use until it expires. The app requests Positioning and Sensor access. It stores no coordinates on disk, tracks no route, and stops listening to the compass off the Light page.
- **Local time.** Fieldlight uses a 24-hour clock and month/day dates. With a recent GPS fix it uses [Garmin’s time-zone rules](https://developer.garmin.com/connect-iq/api-docs/Toybox/Time/Gregorian.html#localMoment-instance_function) at the shoot location for each light event and forecast hour. This accounts for daylight saving changes between now and the event. Countdowns show elapsed time. Without a fix or if the time zone cannot be determined, Fieldlight uses the watch’s local clock.
- **Light.** The [US Naval Observatory equations](https://aa.usno.navy.mil/faq/sun_approx) give an estimate from watch time and coordinates, even offline. Sunrise and sunset use −0.833° elevation. [Golden hour spans −4° to +6° and blue hour spans −6° to −4°](https://www.photopills.com/articles/mastering-golden-hour-blue-hour-magic-hours-and-twilights). Elevation is geometric. Clouds, trees, buildings and local terrain may block sunlight. Front, rim, side and backlight describe geometry alone. Meter exposure with the camera. Missing crossings show dashes, especially in polar regions. Times near grazing crossings have greater uncertainty.
- **Weather.** [Garmin’s cached weather](https://developer.garmin.com/connect-iq/articles/core-topics/Sensors.html) usually needs a paired phone with data for updates. It may use a configured location. An amber heading flags a distant station (**FAR SITE**, over 25 miles or about 40 km), an observation over an hour old (**OLD DATA**) or a missing condition or unreliable timestamp (**VERIFY**). Distance takes priority if several warnings apply. On forecasts, “Fcst” marks the forecast time when a warning replaces the title. Age and distance describe the current observation. A dash means missing data. Wind follows the watch’s distance units. When the forecast refreshes, the selected hour stays on screen with the latest values. If it expires or leaves the three available hours, Weather returns to current conditions. When clocks go back, two successive forecasts may show the same local hour. START steps through them in chronological order. A fresh GPS fix does not request a weather update.

## Build and install

1. On macOS or Linux, install Java and the [Garmin Connect IQ SDK](https://developer.garmin.com/connect-iq/connect-iq-basics/getting-started/). In SDK Manager, sign in and download the fēnix 8 **Solar** device profile matching your case size. Fieldlight has been compiled with SDK 9.3.1.
2. Generate your own DER developer key using the Monkey C extension and keep it outside the checkout. Create an ignored file named `local.mk` beside the Makefile. Substitute your own absolute paths, without quotes, even for paths containing spaces.

   ```makefile
   SDK_HOME := /path/to/connectiq-sdk
   KEY := /path/outside/the/checkout/developer_key.der
   ```

3. Run `make ready` for the checks and installed profiles, or `make solar47` or `make solar51` for one release. Wait for `Published build/47mm/FLight.prg` or `Published build/51mm/FLight.prg` for your size in this run. Rebuild after changing the watch source or switching revisions. If the compiler reports an invalid device ID, check the matching profile under the same user account.
4. Follow the [first watch test](docs/First-Test.md) and [Garmin’s sideload instructions](https://developer.garmin.com/connect-iq/connect-iq-basics/your-first-app/). Copy only the matching release to `GARMIN/APPS` over USB, disconnect and open Fieldlight from Apps. Never install generic builds, test programs or recovery copies.

## Checks

- `make verify` runs the offline tests and benchmarks, builds and tests the preview and validates local documentation links.
- `make benchmark` runs the [Camera Mode benchmarks](tests/benchmark.test.mjs) alone. It reports simulated response and settling times, polls, draws, page paints and cleanup on both displays. See the [measured ranges and limits](docs/Status.md#preview-and-benchmarks).
- `make check` runs offline tests. A small source adapter runs the Monkey C logic with JavaScript numbers and sample device APIs. It tests the NREL solar position example, weather updates and gaps, seasonal crossings, daylight saving changes, forecast selection, GPS lifecycle, all 18 guide cards, double-press entry, adaptive Camera Mode polling, cached drawing, stale readings, smoothing, timeout and DOWN press handling, and navigation at both round screen sizes. The repeated-turn checks measure simulated time and page repaints on both sizes. Other tests cover [injected Camera Mode failures](docs/Status.md#camera-mode-failure-simulations), duplicate forecast hours, wind direction boundaries, partial polar twilight, skipped and failed builds, and simulator reports.
- `make ready` moves prior releases for both sizes to `build/recovery/` before running check, preview and smoke. It then looks for each Solar profile’s `compiler.json` under `~/Library/Application Support/Garmin/ConnectIQ/Devices`. Set `CIQ_DEVICES_DIR` to change the detection path only. The compiler must also know the device. If neither profile is installed, it reports **Offline only**. A compiler failure returns an error.
- `make smoke` compiles both generic release and test sources. Missing device profiles produce manifest warnings even when these generic builds succeed.
- `make compile-test47` and `make compile-test51` build the native test programs without launching the simulator.
- With the matching profile installed, run `make simulator`. Once it opens, run `make test47` then `make run47` for tests and interactive use, or use `make test51` and `make run51` for the larger watch. Record both the [test report and runner exit](docs/First-Test.md#reading-simulator-results).
- Before relying on the app in the field, [repeat the UP hold on all three pages](docs/First-Test.md#up-button-check) on the watch. Also check text fit, compass alignment, GPS acquisition outdoors, time-zone transitions, cached weather and BACK. The simulator cannot verify how the physical watch delivers each button event.

## Development

Use a separate `feature/<topic>` branch for each change. Read [Contributing](CONTRIBUTING.md) for the checks and pull request process. Report sensitive issues through [private vulnerability reporting](SECURITY.md).

No open-source license has been selected for this repository.
