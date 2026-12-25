# Fieldlight status

Maintained by the project maintainer · Reviewed December 25, 2026

**Prototype.** Light, Timing, Weather, the shooting guide and Camera Mode are available in the [offline preview](../README.md#try-it). The watch targets both fēnix 8 Solar sizes. Check the revision under review before assuming a feature or device result is present.

## Evidence to collect

| Layer | How to check | What remains outside it |
| --- | --- | --- |
| Offline | Run `make verify` in the checkout. It tests the host adapter, simulated navigation and rendering, build helpers, preview scenarios, Camera Mode workloads and local documentation links. | Native compilation, Garmin’s time zone database and real sensors. |
| Native | With the SDK and a private key, run `make ready`. Record the build result for each installed profile. | Only copy a release [published for your model](First-Test.md#on-the-mac) in this run. A missing profile can be skipped even on a successful exit. |
| Simulator | Start `make simulator`, then use the [model-specific commands](First-Test.md#on-the-mac). Include the native [local time tests](../tests/LocalTimeTests.mc). | Physical button delivery, outdoor readability, GPS and compass accuracy. |

**Camera Mode verification.** At `a3b76a3`, `make ready` and both native test builds succeeded. The 47 mm and 51 mm release files matched fresh builds of `2ce6b2d` byte for byte. The 260 px and 280 px host tests check that repeated turns of up to 90° settle within 500 ms of simulated time without repainting the page. They also check locking, stale callbacks, timeout and recovery after a timer failure.

The host adapter exercised 18 of the 20 native cases, including the new weather and polar twilight examples. The two local clock cases require Garmin’s time zone database. The 20-test suite still needs a live run on each simulator. Earlier [16-test reports](First-Test.md#reading-simulator-results) cover the previous suite only.

**Release verification.** At `00c4149`, `make ready compile-test47 compile-test51` passed in an isolated export. All 81 offline checks passed. Both Solar releases matched fresh `make solar47 solar51` builds of `2ce6b2d` byte for byte. Both native test programs compiled. The simulator and physical watches were outside this check.

## Preview and benchmarks

At `97975a4`, `make verify` passed 107 tests, including nine [preview checks](../tests/preview.test.mjs) and six [benchmark checks](../tests/benchmark.test.mjs). Chromium Headless Shell exercised all eight scenarios, 18 guide panels, pointer and keyboard input, button labels, the 179° to 181° crossing and reset on both Solar sizes. A simulated host also checked size selection and restoring a saved lock. Layout checks covered 320–1280 px windows. Watch inputs and existing release files were unchanged. This check used no Garmin simulator or hardware.

`make benchmark` runs nine 15-second workloads on each size. A 90° guide turn used 156 polls and 16 bitmap draws. Locking after two seconds cut polling to 26 and added one draw for the lock status. Both cases painted the underlying page twice. Each size also completed 100 lock cycles, releasing the listener and timer on every lock and replacing the bitmap only on the ten returns to Camera Mode.

A separate sweep starts a 500 ms turn at 20 different offsets per input path and size. Direct samples refresh every 100 ms. Batches arrive once per second. First movement is measured from the start of the turn. Settling starts at the end of the turn and ends when the angle stays within 0.1° of the target for the rest of the session.

| Simulated input | First movement | Settling | Maximum allowed, first / settled |
| --- | --- | --- | --- |
| Direct | 50–100 ms | 150–200 ms | 150 / 250 ms |
| Fast timer unavailable | 50–100 ms | 350–400 ms | 150 / 450 ms |
| Stuck direct reading with batches | 150–1,100 ms | 650–1,300 ms | 1,200 / 1,350 ms |

These are host measurements. They cannot establish physical latency, battery drain or native memory usage.

## Camera Mode failure simulations

The [host tests](../tests/offline.test.mjs) at `00c4149` reproduced these results on both 260 px and 280 px faces. The harness catches only the injected error so it can test the next action. A passing recovery check does not establish that Garmin will keep the app running after an exception.

| Injected fault | Observed result |
| --- | --- |
| Bitmap allocation or restore fails | The error escapes drawing. Tracking continues after a failed restore. Redrawing works once the fault clears and BACK stops tracking. |
| Saving a changed angle fails | Tracking stops and the error escapes the button handler. The in-memory lock changes. Reentering Camera Mode restores the earlier stored angle. |
| Both motion sources are silent | The display stays **Unlocked** until the 15-second timeout. A retry accepts fresh readings and ignores callbacks from the expired session. |
| A DOWN release is lost | Timeout restores the earlier angle. The next DOWN press is ignored. Releasing it and pressing again works. |

**Next field check.** Follow the [Camera Mode retest](First-Test.md#camera-mode) for DOWN response, wrist tracking and timeout. Note battery use separately. Repeat the [UP button sequence](First-Test.md#up-button-check), including release and return to the prior page, then verify text fit, alignment and fix acquisition outdoors. Record the model and revision with the result. Keep real coordinates private.

## Recovery

If the offline checks fail, reproduce on the same commit with the [supported toolchain](../CONTRIBUTING.md#check-the-change). Stop a device trial on unexpected behavior. Preserve a sanitized reproduction and keep the last verified build for that model. Propose a fix or revert in a separate PR, repeat the affected checks and obtain maintainer approval before merging or restoring a build.
