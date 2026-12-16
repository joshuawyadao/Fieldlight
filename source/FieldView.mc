import Toybox.Math;
import Toybox.Lang;
import Toybox.Position;
import Toybox.Sensor;
import Toybox.System;
import Toybox.Time;
import Toybox.Timer;
import Toybox.WatchUi;

class FieldView extends WatchUi.View {
    var page as Number = 0;
    var windowIndex as Number = 0;
    var forecastIndex as Number = 0;
    var weather as FieldWeather;
    var camera as CameraMode;
    var startSince;
    var startPending = false;
    var startReleased;
    var guide as FieldGuide;
    var location as Position.Location?;
    var coords as Array?;
    var fixTime;
    var seeking;
    var failed = false;
    var heading;
    var lightingWords;
    var listening = false;
    var visible = false;
    var timer as Timer.Timer;
    const HOLD_MS = 600;
    const RELEASE_TAIL_MS = 150;
    var upTimer as Timer.Timer;
    var upSince;
    var upPagePending = false;
    var upHandled = false;
    var upReleasedAt;
    var now;
    var minute;
    var day;
    var sun as Array = [];
    var schedule as Array<Array> = [];
    var upcoming as Array?;

    function initialize() {
        View.initialize();
        timer = new Timer.Timer();
        upTimer = new Timer.Timer();
        weather = new FieldWeather();
        camera = new CameraMode();
        guide = new FieldGuide();
    }

    function onShow() {
        visible = true;
        now = Time.now().value();
        // Reuse only a timestamped recent fix. Never persist the shoot location.
        if (location == null) {
            var info = Position.getInfo();
            if (info != null && info.accuracy >= Position.QUALITY_LAST_KNOWN) {
                acceptFix(info);
            }
        }
        updateData();
        compass();
        timer.start(method(:tick), 5000, true);
    }

    function onHide() {
        visible = false;
        camera.stop();
        cancelStart();
        cancelUp();
        timer.stop();
        cancelFix();
        compass();
    }

    function compass() {
        var needed = visible && !camera.active && !guide.active && page == 0 && coords != null;
        if (listening == needed) { return; }
        listening = needed;
        heading = null;
        lightingWords = null;
        if (needed) {
            Sensor.enableSensorEvents(method(:onHeading));
        } else {
            Sensor.enableSensorEvents(null);
        }
    }

    function onHeading(info as Sensor.Info) as Void {
        if (!listening) { return; }
        var raw = info.heading;
        var degrees = raw == null ? null : Math.round(raw / Solar.RAD).toNumber();
        if (degrees != heading) {
            heading = degrees;
            if (degrees == null) { lightingWords = null; }
            WatchUi.requestUpdate();
        }
    }

    function lightingLabel(az) {
        if (heading == null) {
            lightingWords = null;
            return "True bearing";
        }
        lightingWords = Solar.lightingStable(az - heading, lightingWords);
        return lightingWords;
    }

    function cancelFix() {
        if (seeking != null) {
            Position.enableLocationEvents(Position.LOCATION_DISABLE, null);
            seeking = null;
        }
    }

    function acceptFix(info as Position.Info) as Boolean {
        var site = info.position;
        var acquired = info.when;
        if (site == null || acquired == null) { return false; }
        var stamp = acquired.value();
        var age = now - stamp;
        if (age < -60 || age >= 3600 || (seeking != null && age > 120)) {
            return false;
        }
        location = site;
        coords = site.toDegrees();
        fixTime = stamp;
        lightingWords = null;
        day = null;
        return true;
    }

    function onFix(info as Position.Info) as Void {
        if (!visible || seeking == null) { return; }
        now = Time.now().value();
        failed = info == null || info.accuracy < Position.QUALITY_POOR || !acceptFix(info);
        cancelFix();
        updateData();
        if (page == 1 && upcoming != null) { windowIndex = upcoming[2]; }
        compass();
        WatchUi.requestUpdate();
    }

    function tick() as Void {
        now = Time.now().value();
        if (seeking != null && now - seeking >= 60) {
            cancelFix();
            failed = true;
        }
        if (minute != (now / 60).toNumber() ||
            (upcoming != null && now >= upcoming[0])) {
            updateData();
        }
        WatchUi.requestUpdate();
    }

    function updateData() {
        minute = (now / 60).toNumber();
        if (coords != null && (now - fixTime >= 3600 || fixTime > now + 60)) {
            coords = null;
            location = null;
            day = null;
            upcoming = null;
            lightingWords = null;
            compass();
        }
        var here = coords;
        if (here != null) {
            var current = Solar.dayIndex(now, here[1]);
            if (day != current) {
                day = current;
                var today = Solar.windows(day, here[0], here[1]);
                var tomorrow = Solar.windows(day + 1, here[0], here[1]);
                schedule = [today[0], today[1], tomorrow[0], tomorrow[1]];
                // Keep an open page on the same event across solar midnight.
                if (windowIndex >= 2) { windowIndex -= 2; }
            }
            sun = Solar.position(now, here[0], here[1]);
            upcoming = Solar.nextEvent(now, schedule);
        }
        if (page == 2 && !guide.active) {
            var selectedTime = forecastIndex > 0 && forecastIndex <= weather.hours.size()
                ? weather.hours[forecastIndex - 1][0] : null;
            weather.refresh(now, location);
            forecastIndex = weather.indexForTime(selectedTime);
        }
    }

    function enterCamera() {
        if (!visible || camera.active) { return; }
        camera.enter();
        compass();
        WatchUi.requestUpdate();
    }

    function exitCamera() {
        camera.leave();
        compass();
        WatchUi.requestUpdate();
    }

    function cancelStart() {
        startSince = null;
        startPending = false;
        startReleased = null;
    }

    // Garmin can deliver the select behavior on either side of release.
    function releaseStart() {
        if (startSince == null) { return; }
        var released = System.getTimer();
        if (released - startSince >= HOLD_MS) {
            if (camera.active) { exitCamera(); }
            else { enterCamera(); }
        }
        else if (startPending) { select(); }
        else { cancelStart(); return; }
        cancelStart();
        startReleased = released;
    }

    function startAction() {
        if (!visible) { return; }
        if (startSince != null) { startPending = true; return; }
        if (startReleased != null && System.getTimer() - startReleased < RELEASE_TAIL_MS) { return; }
        select();
    }

    // A new press must work even if the last UP never sent its release.
    // MENU can also be the long-press part of an UP that is still down.
    function keyDown(key) {
        cancelStart();
        if (visible && (key == WatchUi.KEY_START || key == WatchUi.KEY_ENTER)) {
            startSince = System.getTimer();
        }
        if (key == WatchUi.KEY_MENU) {
            upReleasedAt = null;
            return;
        }
        cancelUp();
        if (!visible || camera.active || key != WatchUi.KEY_UP) { return; }
        upSince = System.getTimer();
        upTimer.start(method(:heldUp), HOLD_MS, false);
    }

    function cancelUp() {
        if (upSince != null) { upTimer.stop(); }
        upSince = null;
        upPagePending = false;
        upReleasedAt = null;
        upHandled = false;
    }

    function releaseUp(menu) {
        if (upSince == null) { return; }
        var released = System.getTimer();
        if (!upHandled) {
            // The timer may still be queued when the key comes up.
            if (menu || released - upSince >= HOLD_MS) { showGuide(); }
            else if (upPagePending) { changePage(-1); }
            else {
                // Release came first. Let the upcoming page or MENU
                // behavior decide instead of guessing that this was a tap.
                cancelUp();
                return;
            }
        }
        cancelUp();
        upReleasedAt = released;
    }

    // Ignore only trailing behavior callbacks. A fresh physical key down
    // immediately clears this guard, including for fast consecutive taps.
    function justReleasedUp() {
        return upReleasedAt != null && System.getTimer() - upReleasedAt < RELEASE_TAIL_MS;
    }

    function heldUp() as Void {
        if (upSince != null && System.getTimer() - upSince >= HOLD_MS) { showGuide(); }
    }

    // A page callback can arrive while UP is still down. Wait for release
    // to commit a tap so a hold never moves the underlying page or card.
    function previousPage() {
        if (!visible || camera.active || justReleasedUp()) { return; }
        if (upSince == null) { changePage(-1); return; }
        upPagePending = true;
        heldUp();
    }

    // Overlay the guide so a quick lookup preserves the selected forecast or
    // light window. Returning refreshes time-dependent data before redrawing.
    function showGuide() {
        if (!visible || camera.active || justReleasedUp()) { return; }
        if (upSince != null) {
            if (upHandled) { return; }
            upHandled = true;
        }
        guide.toggle();
        guideChanged();
    }

    function backFromGuide() {
        guide.back();
        guideChanged();
    }

    function guideChanged() {
        if (!guide.active) {
            now = Time.now().value();
            updateData();
        }
        compass();
        WatchUi.requestUpdate();
    }

    function changePage(step as Number) {
        if (camera.active) {
            if (visible && step == 1) { camera.toggle(); }
            return;
        }
        if (guide.active) {
            guide.move(step);
            WatchUi.requestUpdate();
            return;
        }
        page = (page + step + 3) % 3;
        now = Time.now().value();
        forecastIndex = 0;
        updateData();
        windowIndex = upcoming == null ? 0 : upcoming[2];
        compass();
        WatchUi.requestUpdate();
    }

    function select() {
        if (guide.active) {
            guide.advance();
        } else if (page == 2) {
            forecastIndex = (forecastIndex + 1) % (weather.hours.size() + 1);
        } else if (page == 1 && coords != null) {
            windowIndex = (windowIndex + 1) % 4;
        } else if (seeking == null) {
            failed = false;
            seeking = Time.now().value();
            Position.enableLocationEvents(Position.LOCATION_ONE_SHOT, method(:onFix));
        } else {
            cancelFix();
        }
        WatchUi.requestUpdate();
    }

    function onUpdate(dc) {
        if (camera.active) { camera.draw(dc, self); }
        else { FieldScreen.draw(dc, self); }
    }
}
