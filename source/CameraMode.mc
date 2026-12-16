import Toybox.Application.Storage;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Sensor;
import Toybox.WatchUi;

class CameraMode {
    const KEY = "cameraRadians";
    var active = false;
    var unlocked = false;
    var angle = 0.0;
    var saved = 0.0;
    var buffer;
    var bufferSize = 0;

    function enter() {
        var last = Storage.getValue(KEY);
        if (last != null) { saved = last; }
        angle = saved;
        active = true;
    }

    function stop() {
        if (unlocked) {
            unlocked = false;
            Sensor.unregisterSensorDataListener();
        }
        angle = saved;
        buffer = null;
    }

    function leave() {
        stop();
        active = false;
    }

    function toggle() {
        if (unlocked) {
            saved = angle;
            stop();
            Storage.setValue(KEY, saved);
        } else {
            Sensor.registerSensorDataListener(method(:sample), {
                :period => 1,
                :accelerometer => { :enabled => true, :sampleRate => 25 }
            });
            unlocked = true;
        }
        WatchUi.requestUpdate();
    }

    function sample(data as Sensor.SensorData) as Void {
        var a = data.accelerometerData;
        if (!unlocked || a == null) { return; }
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
        if (x*x + y*y < 40000 * count * count) { return; }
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
    }
}
