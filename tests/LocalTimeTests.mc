import Toybox.Position;
import Toybox.Test;

// Run against Garmin's time-zone database in the simulator. Use fixed UTC
// instants so the expected clock never depends on the machine running tests.
(:test)
function solarEventClockTest(logger) {
    var sf = new Position.Location({
        :latitude => 37.77d, :longitude => -122.42d, :format => :degrees
    });
    var spring = FieldScreen.localInfo(1772980253, sf);
    Test.assertEqual(FieldScreen.date(spring), "3/8");
    Test.assertEqual(FieldScreen.clock(spring), "07:31");
    Test.assertEqual(FieldScreen.clock(FieldScreen.localInfo(1793543714, sf)), "06:35");

    // The rendered minute crosses the spring jump. Both autumn occurrences
    // of 01:30 are valid, one hour apart in absolute time.
    Test.assertEqual(FieldScreen.clock(FieldScreen.localInfo(1772963999, sf)), "03:00");
    Test.assertEqual(FieldScreen.clock(FieldScreen.localInfo(1793521800, sf)), "01:30");
    Test.assertEqual(FieldScreen.clock(FieldScreen.localInfo(1793525400, sf)), "01:30");
    return true;
}

(:test)
function localDateBoundaryTest(logger) {
    var sf = new Position.Location({
        :latitude => 37.77d, :longitude => -122.42d, :format => :degrees
    });
    var before = FieldScreen.localInfo(1782889140, sf);
    var after = FieldScreen.localInfo(1782889200, sf);
    Test.assertEqual(FieldScreen.date(before), "6/30");
    Test.assertEqual(FieldScreen.clock(before), "23:59");
    Test.assertEqual(FieldScreen.date(after), "7/1");
    Test.assertEqual(FieldScreen.clock(after), "00:00");
    Test.assertEqual(FieldScreen.clock(FieldScreen.localInfo(null, sf)), "--:--");
    return true;
}
