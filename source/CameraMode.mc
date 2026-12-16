import Toybox.Application.Storage;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Sensor;
import Toybox.Timer;
import Toybox.WatchUi;

class CameraMode {
    const KEY = "cameraRadians";
    const POLL_MS = 100;
    const FOLLOW = 0.65;
    const MIN_TILT_MG = 200;
    const DEGREE = Math.PI / 180.0;
    var active = false;
    var unlocked = false;
    var angle = 0.0;
    var drawnAngle = 0.0;
    var saved = 0.0;
    var pollTimer = new Timer.Timer();
    var polledThisBatch = false;
    var buffer;
    var bufferSize = 0;

    function enter() {
        var last = Storage.getValue(KEY);
        if (last != null) { saved = last; }
        angle = saved;
        drawnAngle = saved;
        active = true;
    }

    function stop() {
        if (unlocked) {
            unlocked = false;
            pollTimer.stop();
            Sensor.unregisterSensorDataListener();
        }
        angle = saved;
        drawnAngle = saved;
        buffer = null;
    }

    function leave() {
        stop();
        active = false;
    }

    function toggle() {
        if (unlocked) {
            // A sensor tick may have requested a frame that isn't visible yet.
            saved = drawnAngle;
            stop();
            Storage.setValue(KEY, saved);
        } else {
            // Some watches need a listener to activate Sensor.Info.accel.
            polledThisBatch = false;
            Sensor.registerSensorDataListener(method(:fallback), {
                :period => 1,
                :accelerometer => { :enabled => true, :sampleRate => 25 }
            });
            unlocked = true;
            pollTimer.start(method(:poll), POLL_MS, true);
        }
        WatchUi.requestUpdate();
    }

    function poll() as Void {
        if (!unlocked) { return; }
        var a = Sensor.getInfo().accel;
        if (a == null || a.size() < 2) { return; }
        polledThisBatch = true;
        var next = smooth(angle, a[0], a[1]);
        if (angle != next) {
            angle = next;
            WatchUi.requestUpdate();
        }
    }

    // Normalize a single step or difference of two angles in [-pi, pi].
    function wrap(radians) {
        if (radians > Math.PI) { return radians - 2 * Math.PI; }
        if (radians < -Math.PI) { return radians + 2 * Math.PI; }
        return radians;
    }

    function smooth(current, x, y) {
        // Below 0.2 g in the display plane the upright direction is unreliable.
        if (x*x + y*y < MIN_TILT_MG * MIN_TILT_MG) { return current; }
        var target = Math.atan2(x, y);
        var delta = wrap(target - current);
        // Ignore small tremors and finish the last degree without a long tail.
        if (Math.abs(delta) < 0.3 * DEGREE) { return current; }
        if (Math.abs(delta) < DEGREE) { return target; }
        return wrap(current + FOLLOW * delta);
    }

    // Retain the old averaged batch only when no direct reading was available
    // this second. A delayed batch must never pull live rotation backwards.
    function fallback(data as Sensor.SensorData) as Void {
        if (!unlocked) { return; }
        if (polledThisBatch) {
            polledThisBatch = false;
            return;
        }
        var a = data.accelerometerData;
        if (a == null) { return; }
        // Average the latest quarter second in Cartesian space so crossing
        // +/-180 degrees never averages two upside-down poses to upright.
        var x = 0.0;
        var y = 0.0;
        var n = a.x.size();
        var count = n > 6 ? 6 : n;
        if (count == 0) { return; }
        for (var i = n - count; i < n; i += 1) {
            x += a.x[i];
            y += a.y[i];
        }
        // Below 0.2 g in the display plane, retain the last readable pose.
        if (x*x + y*y < MIN_TILT_MG * MIN_TILT_MG * count * count) { return; }
        // Positive X points to 3 o'clock, positive Y to 12 o'clock.
        angle = Math.atan2(x, y);
        WatchUi.requestUpdate();
    }

    function draw(dc as Graphics.Dc, view as FieldView) {
        var size = dc.getWidth();
        if (buffer == null || bufferSize != size) {
            bufferSize = size;
            buffer = Graphics.createBufferedBitmap({ :width => size, :height => size });
        }
        var frame = buffer.get();
        var face = frame.getDc();
        FieldScreen.draw(face, view);
        FieldScreen.line(face, 234, unlocked ? "DOWN Lock" : "Locked", 0,
            unlocked ? FieldScreen.GOLD : FieldScreen.SKY);
        var mid = size * 0.5;
        var transform = new Graphics.AffineTransform();
        transform.translate(mid, mid);
        transform.rotate(angle);
        transform.translate(-mid, -mid);
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
        dc.clear();
        dc.drawBitmap2(0, 0, frame, { :transform => transform });
        drawnAngle = angle;
    }
}
