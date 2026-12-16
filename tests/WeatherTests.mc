import Toybox.Test;

(:test)
function weatherMissingDataTest(logger) {
    var weather = new FieldWeather();
    weather.applyData(10000, null, null, null, true);
    Test.assertEqual(weather.condition, "No weather");
    Test.assertEqual(weather.age, "Age unknown");
    Test.assertEqual(weather.distance, "Site unknown");
    Test.assert(weather.isStale);
    Test.assert(!weather.isRemote);
    Test.assertEqual(weather.hours.size(), 0);
    Test.assertEqual(weather.indexForTime(13600), 0);
    return true;
}

(:test)
function weatherFreshnessAndUnitsTest(logger) {
    var weather = new FieldWeather();
    weather.applyData(10000, [1, 3.5, 315, 40, 20, 9520],
        [], 4828.032, true);
    Test.assertEqual(weather.condition, "Partly cloudy");
    Test.assertEqual(weather.wind, "NW 8 mph");
    Test.assertEqual(weather.cloud, "40%");
    Test.assertEqual(weather.rain, "20%");
    Test.assertEqual(weather.age, "8 min ago");
    Test.assertEqual(weather.distance, "3 mi away");
    Test.assert(!weather.isStale);
    Test.assert(!weather.isRemote);

    weather.applyData(10000, [0, 3.5, 90, null, null, 6399],
        [], 41000, false);
    Test.assertEqual(weather.wind, "E 13 km/h");
    Test.assertEqual(weather.cloud, "--");
    Test.assertEqual(weather.distance, "41 km away");
    Test.assert(weather.isStale);
    Test.assert(weather.isRemote);
    return true;
}

(:test)
function weatherMissingTimeAndFutureHoursTest(logger) {
    var weather = new FieldWeather();
    weather.applyData(10000, [null, null, null, -1, 101, null],
        [[13600, 60, 80, 2.0, 0], [9900, 10, 20, 1.0, 90],
         [11800, null, 25, null, null], [10900, 0, 0, 0.0, 225],
         [14500, 70, 90, 4.0, 180]], null, true);
    Test.assertEqual(weather.condition, "No weather");
    Test.assertEqual(weather.age, "Age unknown");
    Test.assertEqual(weather.wind, "--");
    Test.assertEqual(weather.cloud, "--");
    Test.assertEqual(weather.rain, "--");
    Test.assert(weather.isStale);
    Test.assertEqual(weather.hours.size(), 3);
    Test.assertEqual(weather.hours[0][0], 10900);
    Test.assertEqual(weather.hours[0][3], "SW 0 mph");
    Test.assertEqual(weather.hours[1][0], 11800);
    Test.assertEqual(weather.hours[1][1], "--");
    Test.assertEqual(weather.hours[2][0], 13600);
    Test.assertEqual(weather.indexForTime(11800), 2);
    Test.assertEqual(weather.indexForTime(10900), 1);
    Test.assertEqual(weather.indexForTime(13600), 3);
    Test.assertEqual(weather.indexForTime(14500), 0);
    Test.assertEqual(weather.indexForTime(null), 0);
    weather.applyData(11000, null,
        [[13600, 60, 80, 2.0, 0], [11800, null, 25, null, null]],
        null, true);
    Test.assertEqual(weather.indexForTime(11800), 1);
    Test.assertEqual(weather.indexForTime(10900), 0);
    return true;
}

(:test)
function weatherStaleBoundaryAndBadClockTest(logger) {
    var weather = new FieldWeather();
    weather.applyData(10000, [0, 0.0, null, 0, 0, 6400],
        [], 40233.6, true);
    Test.assert(!weather.isStale);
    Test.assert(!weather.isRemote);
    Test.assertEqual(weather.wind, "0 mph");
    Test.assert(!weather.isOld);

    weather.applyData(10000, [0, 0.0, null, 0, 0, 6399],
        [], 40233.7, true);
    Test.assert(weather.isStale);
    Test.assert(weather.isRemote);
    Test.assert(weather.isOld);

    weather.applyData(10000, [0, 0.0, null, 0, 0, 10001],
        [], null, true);
    Test.assertEqual(weather.age, "Age unknown");
    Test.assert(weather.isStale);
    Test.assert(!weather.isOld);
    return true;
}
