# Fieldlight status

Maintained by the project maintainer · Reviewed December 20, 2026

**Prototype.** Light, Timing, Weather and the shooting guide are available in the [offline preview](../README.md#try-it). The watch targets both fēnix 8 Solar sizes. Check the revision under review before assuming a feature or device result is present.

## Evidence to collect

| Layer | How to check | What remains outside it |
| --- | --- | --- |
| Offline | Run `make verify` in the checkout. It tests the host adapter, simulated navigation and rendering, build helpers, preview markers and local documentation links. | Native compilation, Garmin’s time zone database and real sensors. |
| Native | With the SDK and a private key, run `make ready`. Record the build result for each installed profile. | A missing profile can be skipped even on a successful exit. Generic builds must never be sideloaded. |
| Simulator | Start `make simulator`, then use the [model-specific commands](First-Test.md#on-the-mac). Include the native [local time tests](../tests/LocalTimeTests.mc). | Physical button delivery, outdoor readability, GPS and compass accuracy. |

**Next field check.** Repeat the [UP button sequence](First-Test.md#up-button-check), including release and return to the prior page, then verify text fit, alignment and fix acquisition outdoors. Record the model and revision with the result. Keep real coordinates private.

## Recovery

If the offline checks fail, reproduce on the same commit with the [supported toolchain](../CONTRIBUTING.md#check-the-change). Stop a device trial on unexpected behavior. Preserve a sanitized reproduction and keep the last verified build for that model. Propose a fix or revert in a separate PR, repeat the affected checks and obtain maintainer approval before merging or restoring a build.
