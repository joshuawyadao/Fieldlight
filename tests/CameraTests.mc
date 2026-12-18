import Toybox.Math;
import Toybox.Test;

(:test)
function cameraSmoothingTest(logger) {
    var camera = new CameraMode();
    var angle = camera.smooth(0.0, -1000, 0);
    Test.assert(angle > 0 && angle <= 18.01 * camera.DEGREE);
    for (var i = 0; i < 9; i += 1) {
        var next = camera.smooth(angle, -1000, 0);
        Test.assert(next >= angle && next <= Math.PI / 2);
        angle = next;
    }
    Test.assert(Math.abs(angle - Math.PI / 2) < 0.0001);
    Test.assertEqual(camera.smooth(angle, -1000, -3), angle);
    Test.assertEqual(camera.smooth(angle, 0, -199), angle);
    Test.assert(camera.smooth(angle, 0, -200) != angle);
    return true;
}

(:test)
function cameraShortestArcTest(logger) {
    var camera = new CameraMode();
    // From +179 to -179 degrees and back, cross the seam without flipping.
    var start = Math.atan2(17, -1000);
    var forward = camera.smooth(start, 17, 1000);
    var reverse = camera.smooth(-start, -17, 1000);
    Test.assert(forward < -start && forward >= -Math.PI);
    Test.assert(reverse > start && reverse <= Math.PI);
    // A half turn from upright must not stall at zero.
    var half = camera.smooth(0.0, 0, 1000);
    Test.assert(Math.abs(half) > 0 && Math.abs(half) <= 18.01 * camera.DEGREE);
    for (var i = 0; i < 14; i += 1) {
        half = camera.smooth(half, 0, 1000);
    }
    Test.assert(Math.abs(Math.abs(half) - Math.PI) < 0.0001);
    Test.assertEqual(camera.smooth(0.0, 0, -1000), 0.0);
    return true;
}

(:test)
function cameraSampleAgeTest(logger) {
    var session = new WristSession(new CameraMode());
    Test.assert(!session.acceptDirect(10, 20, 0));
    Test.assert(session.allowBatch(0));
    Test.assert(session.acceptDirect(0, 1000, 100));
    Test.assert(session.acceptDirect(0, 1000, 900));
    Test.assert(!session.allowBatch(999));
    Test.assert(session.allowBatch(1000));
    Test.assert(session.acceptDirect(1000, 0, 1100));
    Test.assert(!session.allowBatch(1100));
    Test.assert(!session.expired(session.started + 14999));
    Test.assert(session.expired(session.started + 15000));
    return true;
}

(:test)
function cameraAdaptiveIntervalTest(logger) {
    var session = new WristSession(new CameraMode());
    var start = session.started;
    Test.assertEqual(session.intervalFor(false, start), 100);
    Test.assertEqual(session.intervalFor(true, start + 100), 50);
    Test.assertEqual(session.intervalFor(false, start + 450), 100);
    Test.assertEqual(session.intervalFor(false, start + 14900), 100);
    Test.assertEqual(session.intervalFor(false, start + 14950), 50);
    Test.assert(session.expired(start + 15000));
    return true;
}
