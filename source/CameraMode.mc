import Toybox.Application.Storage;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Sensor;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

class CameraMode {
    const KEY = "cameraRadians";
    const FOLLOW = 0.65;
    const MAX_STEP = Math.PI / 10.0; // 18 degrees per motion update
    const MIN_TILT_MG = 200;
    const DEGREE = Math.PI / 180.0;
    var active = false;
    var unlocked = false;
    var angle = 0.0;
    var drawnAngle = 0.0;
    var saved = 0.0;
    var session;
    var notice;
    var buffer;
    var bufferSize = 0;
    var dirty = true;

    function invalidate() {
        dirty = true;
    }

    function enter() {
        var last = Storage.getValue(KEY);
        if (last != null) { saved = last; }
        angle = saved;
        drawnAngle = saved;
        notice = null;
        active = true;
        invalidate();
    }

    function status() {
        if (notice != null) { return notice; }
        return unlocked ? "Unlocked" : "Locked";
    }

    function endTracking() {
        unlocked = false;
        if (session != null) {
            session.stop();
            session = null;
        }
        notice = null;
        angle = saved;
        drawnAngle = saved;
        invalidate();
    }

    // Release the bitmap only when leaving or hiding the view. A lock
    // changes the footer, but the next draw still needs the same surface.
    function stop() {
        endTracking();
        buffer = null;
    }

    function leave() {
        stop();
        active = false;
    }

    // Check elapsed time, not tick count. Missed timer callbacks cannot
    // extend the window or let a late DOWN save an unconfirmed angle.
    function expire() {
        if (!unlocked || !session.expired(System.getTimer())) { return false; }
        endTracking();
        notice = "Timed out";
        WatchUi.requestUpdate();
        return true;
    }

    function sensorFailed() {
        endTracking();
        notice = "No sensor";
        WatchUi.requestUpdate();
    }

    function toggle() {
        if (!active || expire()) { return; }
        if (unlocked) {
            // A sensor tick may have requested a frame that isn't visible yet.
            saved = drawnAngle;
            endTracking();
            Storage.setValue(KEY, saved);
        } else {
            notice = null;
            session = new WristSession(self);
            try {
                session.start();
                unlocked = true;
                invalidate();
            } catch (error) {
                sensorFailed();
                return;
            }
        }
        WatchUi.requestUpdate();
    }

    function moveTo(next) {
        if (unlocked && angle != next) {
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
        // The projected gravity vector points toward the bottom of the
        // text. Use the opposite direction for the top of the bitmap.
        var target = Math.atan2(-x, -y);
        var delta = wrap(target - current);
        // Ignore small tremors and finish the last degree without a long tail.
        if (Math.abs(delta) < 0.3 * DEGREE) { return current; }
        if (Math.abs(delta) < DEGREE) { return target; }
        var step = FOLLOW * delta;
        if (step > MAX_STEP) { step = MAX_STEP; }
        if (step < -MAX_STEP) { step = -MAX_STEP; }
        return wrap(current + step);
    }

    function draw(dc as Graphics.Dc, view as FieldView) {
        var size = dc.getWidth();
        if (buffer == null || bufferSize != size) {
            bufferSize = size;
            buffer = Graphics.createBufferedBitmap({ :width => size, :height => size });
            invalidate();
        }
        var frame = buffer.get();
        // Rotation changes the transform only. Garmin can reclaim bitmap
        // pixels between draws even while we retain the reference.
        if (dirty || !frame.isCached()) {
            var face = frame.getDc();
            FieldScreen.draw(face, view);
            FieldScreen.line(face, 234, status(), 0,
                unlocked || notice != null ? FieldScreen.GOLD : FieldScreen.SKY);
            dirty = false;
        }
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

// Each unlock owns its callbacks. Detach the camera before stopping so a
// queued reading from an earlier unlock cannot affect a new one.
class WristSession {
    const IDLE_MS = 100;
    const MOVING_MS = 50;
    const FRESH_MS = 900;
    const LIMIT_MS = 15000;
    var camera;
    var started;
    var timer = new Timer.Timer();
    var interval = IDLE_MS;
    var fastAllowed = true;
    var listening = false;
    var direct = true;
    var lastX;
    var lastY;
    var changedAt;
    var batch as Array? = null;

    function initialize(owner) {
        camera = owner;
        started = System.getTimer();
    }

    function expired(now) {
        return now - started >= LIMIT_MS;
    }

    function start() {
        Sensor.registerSensorDataListener(method(:fallback), {
            :period => 1,
            :accelerometer => { :enabled => true, :sampleRate => 25 }
        });
        listening = true;
        timer.start(method(:poll), interval, true);
    }

    function intervalFor(moving, now) {
        // A burst can leave the idle timer half a tick out of phase.
        // Keep a short final check when the deadline is closer than 100 ms.
        var remaining = LIMIT_MS - (now - started);
        return fastAllowed && (moving || remaining < IDLE_MS) ? MOVING_MS : IDLE_MS;
    }

    function tryInterval(ms) {
        try {
            timer.start(method(:poll), ms, true);
            interval = ms;
            return true;
        } catch (error) {
            return false;
        }
    }

    // Only change the existing timer on transitions. Keep the listener
    // and original unlock deadline, even if fast updates are unsupported.
    function setPace(next) {
        if (next == interval) { return; }
        timer.stop();
        if (tryInterval(next)) { return; }
        if (next == MOVING_MS) {
            fastAllowed = false;
            if (tryInterval(IDLE_MS)) { return; }
        }
        camera.sensorFailed();
    }

    function stop() {
        camera = null;
        timer.stop();
        if (listening) {
            listening = false;
            Sensor.unregisterSensorDataListener();
        }
    }

    function poll() as Void {
        if (camera == null || camera.expire()) { return; }
        // Only this timer advances the display. A batch can change the
        // destination between frames, even if direct reads have failed.
        var now = System.getTimer();
        var sample = batch;
        if (direct) {
            var a = null;
            try {
                a = Sensor.getInfo().accel;
            } catch (error) {
                direct = false;
            }
            if (a != null && a.size() >= 2 && acceptDirect(a[0], a[1], now)) {
                sample = a;
            }
        }
        var previous = camera.angle;
        if (sample != null) {
            camera.moveTo(camera.smooth(previous, sample[0], sample[1]));
        }
        setPace(intervalFor(camera.angle != previous, now));
    }

    // Keep smoothing a steady target, but don't steer back to a stale
    // value after the listener has supplied a newer pose.
    function acceptDirect(x, y, now) {
        if (x == null || y == null || x*x + y*y < camera.MIN_TILT_MG * camera.MIN_TILT_MG) {
            return false;
        }
        if (x != lastX || y != lastY) {
            lastX = x;
            lastY = y;
            changedAt = now;
            batch = null;
        }
        return batch == null;
    }

    // Allow a one-second batch after 900 ms without a fresh direct sample.
    // Until then a delayed batch could pull a live turn backwards.
    function allowBatch(now) {
        return !direct || changedAt == null || now - changedAt >= FRESH_MS;
    }

    function fallback(data as Sensor.SensorData) as Void {
        if (camera == null || camera.expire() || data == null) { return; }
        if (!allowBatch(System.getTimer())) { return; }
        var a = data.accelerometerData;
        if (a == null || a.x == null || a.y == null) { return; }
        var n = a.x.size();
        if (n == 0 || n != a.y.size()) { return; }
        // Average the last quarter second in Cartesian space across +/-180°.
        var count = n > 6 ? 6 : n;
        var x = 0.0;
        var y = 0.0;
        for (var i = n - count; i < n; i += 1) {
            if (a.x[i] == null || a.y[i] == null) { return; }
            x += a.x[i];
            y += a.y[i];
        }
        // Keep even a flat pose. The tilt guard in smooth() then stops
        // any unfinished turn without steering back to stale direct data.
        batch = [x / count, y / count];
    }
}
