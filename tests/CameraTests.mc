import Toybox.Math;
import Toybox.Test;

(:test)
function cameraSmoothingTest(logger) {
    var camera = new CameraMode();
    var angle = camera.smooth(0.0, 1000, 0);
    Test.assert(angle > Math.PI / 4 && angle < Math.PI / 2);
    for (var i = 0; i < 6; i += 1) {
        var next = camera.smooth(angle, 1000, 0);
        Test.assert(next >= angle && next <= Math.PI / 2);
        angle = next;
    }
    Test.assert(Math.abs(angle - Math.PI / 2) < 0.0001);
    Test.assertEqual(camera.smooth(angle, 1000, 3), angle);
    Test.assertEqual(camera.smooth(angle, 0, -199), angle);
    Test.assert(camera.smooth(angle, 0, -200) != angle);
    return true;
}

(:test)
function cameraShortestArcTest(logger) {
    var camera = new CameraMode();
    // From +179 to -179 degrees and back, cross the seam without flipping.
    var start = Math.atan2(17, -1000);
    var forward = camera.smooth(start, -17, -1000);
    var reverse = camera.smooth(-start, 17, -1000);
    Test.assert(forward < -start && forward >= -Math.PI);
    Test.assert(reverse > start && reverse <= Math.PI);
    // A half turn from upright must not stall at zero.
    Test.assert(Math.abs(camera.smooth(0.0, 0, -1000)) > Math.PI / 2);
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
