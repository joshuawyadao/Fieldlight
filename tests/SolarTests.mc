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
