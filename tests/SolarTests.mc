import Toybox.Test;
import Toybox.Math;

(:test)
function solarReferenceTest(logger) {
    // NREL SPA A.5, Colorado, 2003-10-17 at 19:30:30 UTC.
    var pos = Solar.position(1066419030, 39.742476d, -105.1786d);
    Test.assert(Math.abs(pos[0] - 194.34024d) < 0.1);
    Test.assert(Math.abs(pos[1] - 39.87d) < 0.1);
    var index = Solar.dayIndex(1066419030, -105.1786d);
    var times = Solar.windows(index, 39.742476d, -105.1786d);
    Test.assert(Math.abs(times[0][2] - 1066396380) < 120);
    Test.assert(Math.abs(times[1][2] - 1066436340) < 120);
    return true;
}

(:test)
function solarExtremesTest(logger) {
    var north = Solar.windows(Solar.dayIndex(1782043200, 15), 78, 15);
    var south = Solar.windows(Solar.dayIndex(1797854400, 15), 78, 15);
    Test.assert(north[0][2] == null && north[1][2] == null);
    Test.assert(south[0][2] == null && south[1][2] == null);
    Test.assert(Solar.nextEvent(1782043200, north) == null);
    return true;
}

(:test)
function solarSouthernPolarDayAndNightTest(logger) {
    // At 78 S the sun never crosses the display thresholds on either solstice.
    var longitude = 15;
    var summerEpoch = 1797854400;
    var winterEpoch = 1782043200;
    var summer = Solar.windows(Solar.dayIndex(summerEpoch, longitude), -78, longitude);
    var winter = Solar.windows(Solar.dayIndex(winterEpoch, longitude), -78, longitude);
    for (var half = 0; half < 2; half += 1) {
        for (var level = 0; level < 4; level += 1) {
            Test.assert(summer[half][level] == null);
            Test.assert(winter[half][level] == null);
        }
    }
    Test.assert(Solar.nextEvent(summerEpoch, summer) == null);
    Test.assert(Solar.nextEvent(winterEpoch, winter) == null);
    return true;
}

(:test)
function solarSouthernPartialTwilightTest(logger) {
    // The summer sun sets without reaching blue hour at 65 S.
    var summerEpoch = 1797854400;
    var summer = Solar.windows(Solar.dayIndex(summerEpoch, 15), -65, 15);
    Test.assert(summer[1][0] == null && summer[1][1] == null);
    Test.assert(summer[1][2] != null && summer[1][3] != null);
    var next = Solar.nextEvent(summerEpoch, summer);
    Test.assertEqual(next[0], summer[1][3]);
    Test.assertEqual(next[1], "Golden");
    next = Solar.nextEvent(summer[1][3], summer);
    Test.assertEqual(next[0], summer[1][2]);
    Test.assertEqual(next[1], "Sunset");

    // The winter sun crosses the first blue-hour level but never reaches sunrise.
    var winterEpoch = 1782043200;
    var winter = Solar.windows(Solar.dayIndex(winterEpoch, 15), -72, 15);
    Test.assert(winter[1][0] != null);
    Test.assert(winter[1][1] == null && winter[1][2] == null && winter[1][3] == null);
    next = Solar.nextEvent(winterEpoch, winter);
    Test.assertEqual(next[0], winter[1][0]);
    Test.assertEqual(next[1], "Blue ends");
    return true;
}

(:test)
function solarLightTest(logger) {
    Test.assertEqual(Solar.lighting(360), "Backlight");
    Test.assertEqual(Solar.lighting(-90), "Side left");
    Test.assertEqual(Solar.lighting(90), "Side right");
    Test.assertEqual(Solar.lighting(175), "Front light");
    Test.assertEqual(Solar.phase(-5), "BLUE HOUR");
    Test.assertEqual(Solar.phase(-2), "GOLDEN HOUR");
    Test.assertEqual(Solar.phase(12), "DAYLIGHT");
    return true;
}

(:test)
function stableLightingWordsTest(logger) {
    // Repeated one-degree heading changes at the side/rim boundary should
    // leave the words stable until they cross the three-degree buffer.
    var words = Solar.lightingStable(60, null);
    Test.assertEqual(words, "Side right");
    words = Solar.lightingStable(59, words);
    Test.assertEqual(words, "Side right");
    words = Solar.lightingStable(60, words);
    Test.assertEqual(words, "Side right");
    words = Solar.lightingStable(55, words);
    Test.assertEqual(words, "Rim right");
    words = Solar.lightingStable(59, words);
    Test.assertEqual(words, "Rim right");
    words = Solar.lightingStable(64, words);
    Test.assertEqual(words, "Side right");

    // Both sides, due north and a large turn retain the correct sign.
    Test.assertEqual(Solar.lightingStable(-60, "Side left"), "Side left");
    Test.assertEqual(Solar.lightingStable(-56, "Side left"), "Rim left");
    Test.assertEqual(Solar.lightingStable(-59, "Rim left"), "Rim left");
    Test.assertEqual(Solar.lightingStable(-64, "Rim left"), "Side left");
    Test.assertEqual(Solar.lightingStable(32, "Backlight"), "Backlight");
    Test.assertEqual(Solar.lightingStable(34, "Backlight"), "Rim right");
    Test.assertEqual(Solar.lightingStable(122, "Side right"), "Side right");
    Test.assertEqual(Solar.lightingStable(124, "Side right"), "Front right");
    Test.assertEqual(Solar.lightingStable(149, "Front light"), "Front light");
    Test.assertEqual(Solar.lightingStable(146, "Front light"), "Front right");
    Test.assertEqual(Solar.lightingStable(-179, "Front light"), "Front light");
    Test.assertEqual(Solar.lightingStable(179, "Front light"), "Front light");
    Test.assertEqual(Solar.lightingStable(361, "Backlight"), "Backlight");
    Test.assertEqual(Solar.lightingStable(100, "Rim right"), "Side right");

    // Clearing the remembered word starts from the current raw angle.
    Test.assertEqual(Solar.lightingStable(59, null), "Rim right");
    return true;
}
