# How Fieldlight works

Maintained by the watch app contributors · Reviewed December 25, 2026

Fieldlight is a button-operated Connect IQ app. The [manifest](../manifest.xml) targets the 47 mm and 51 mm fēnix 8 Solar and requests positioning and sensor access.

## From wrist to screen

| Component | Responsibility |
| --- | --- |
| [FieldlightApp and FieldButtons](../source/FieldlightApp.mc) | Create the view and route button and system callbacks to it. |
| [FieldView](../source/FieldView.mc) | Own page selection, guide state, fix acquisition, heading updates and the refresh timer. Stop the timer, cancel acquisition and release the compass when hidden. |
| [CameraMode and WristSession](../source/CameraMode.mc) | Rotate the cached page, save the visible angle on lock and stop tracking after 15 seconds, on lock or on exit. |
| [Solar](../source/Solar.mc) | Calculate sun position, light direction and solar windows locally. |
| [FieldWeather](../source/FieldWeather.mc) | Read Garmin’s cached conditions and forecast, normalize values and flag gaps. The watch app makes no network request for these readings. |
| [FieldGuide](../source/FieldGuide.mc) | Supply built-in shooting examples without a fix or a connection. |
| [FieldScreen](../source/FieldScreen.mc) | Draw the current state. Resolve event times individually so a clock change between now and sunrise is respected. |

Location stays in memory. The view rejects fixes an hour old and limits actively requested fixes to two minutes of age. Heading updates are useful on Light when a position is available. Opening the guide or entering Camera Mode releases the compass. Only the confirmed Camera Mode angle persists across launches. Keep personal readings out of logs and fixtures.

## Display design

Make the main answer legible at a glance on both 260 px and 280 px round faces. Keep text inside the bezel. Preserve the [button paths](../README.md#on-a-shoot), including BACK and short versus held UP. Use labels for missing or stale readings. Without heading, retain the numeric sun bearing and hide the relative dot.

## Offline preview

[The generator](../tools/preview.mjs) embeds the host adapter and [preview controls](../tools/preview.html) in one offline file. The size buttons and optional host selector share a display setting. A size change redraws the same view. A new scenario hides the old view, cancels its timers and starts with synthetic readings on the relevant page. The delayed wrist example feeds a sample into the batch handler once per second from the current poll. The silent example supplies neither motion source. Both use the watch code’s original unlock deadline.

The [preview tests](../tests/preview.test.mjs) run the generated script with simulated input, time and canvas operations. The [benchmarks](../tests/benchmark.test.mjs) exercise the watch logic directly. They count bitmap draws separately from rendering the underlying page, excluding the first locked frame.

## Verification boundary

The [host adapter](../tests/host.mjs) translates a subset of Monkey C and supplies simulated APIs. The [preview](../tools/preview.mjs) shares that adapter. JavaScript numbers and approximate fonts can mask device differences. The repeated-turn tests advance a simulated timer and count page paints. They cannot establish sensor delivery, real latency or power use. Check [status](Status.md) for evidence gaps and [decisions](Decisions.md) for the rationale.
