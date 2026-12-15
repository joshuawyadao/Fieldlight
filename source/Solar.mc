import Toybox.Math;
import Toybox.Lang;

// USNO approximate solar coordinates. Keep intermediate arithmetic in Double,
// especially when local noon in the Pacific falls on a different UTC date.
module Solar {
    const RAD = 0.017453292519943295d;
    const LEVELS = [-6.0d, -4.0d, -0.833d, 6.0d];

    function wrap(angle) {
        return angle - 360 * Math.floor(angle / 360.0d);
    }

    // Returns declination (radians) and equation of time (degrees).
    function coordinates(epoch) as Array {
        var days = (epoch - 946728000) / 86400.0d;
        var mean = wrap(280.459d + 0.98564736d * days);
        var anomaly = wrap(357.529d + 0.98560028d * days) * RAD;
        var lon = (mean + 1.915d * Math.sin(anomaly)
            + 0.020d * Math.sin(2 * anomaly)) * RAD;
        var tilt = (23.439d - 0.00000036d * days) * RAD;
        var ra = Math.atan2(Math.cos(tilt) * Math.sin(lon), Math.cos(lon));
        return [Math.asin(Math.sin(tilt) * Math.sin(lon)),
            wrap(mean - ra / RAD + 180) - 180];
    }

    // Degrees clockwise from true north, then geometric height above horizon.
    function position(epoch, latitude, longitude) as Array {
        var sun = coordinates(epoch);
        var lat = latitude * RAD;
        var hour = ((epoch % 86400) / 240.0d - 180 + longitude + sun[1]) * RAD;
        var east = -Math.cos(sun[0]) * Math.sin(hour);
        var north = Math.sin(sun[0]) * Math.cos(lat)
            - Math.cos(sun[0]) * Math.sin(lat) * Math.cos(hour);
        var up = Math.sin(sun[0]) * Math.sin(lat)
            + Math.cos(sun[0]) * Math.cos(lat) * Math.cos(hour);
        return [wrap(Math.atan2(east, north) / RAD),
            Math.atan2(up, Math.sqrt(east * east + north * north)) / RAD];
    }

    function dayIndex(epoch, longitude) {
        return Math.floor((epoch + longitude * 240.0d) / 86400.0d).toNumber();
    }

    // A solar day has a rising and a setting half. Each array holds crossings
    // of LEVELS in altitude order. A null is a real possibility at high latitude.
    function windows(day, latitude, longitude) as Array<Array> {
        var noon = day * 86400.0d + 43200 - longitude * 240.0d;
        var lat = latitude * RAD;
        var sinLat = Math.sin(lat);
        var cosLat = Math.cos(lat);
        var result = [[null, null, null, null], [null, null, null, null]];
        for (var half = 0; half < 2; half += 1) {
            var sign = half == 0 ? -1 : 1;
            var seed = coordinates(noon + sign * 21600);
            for (var i = 0; i < 4; i += 1) {
                var sun = seed;
                var height = Math.sin(LEVELS[i] * RAD);
                var candidate = null;
                // Refine declination at each crossing. Clamp only the seed, so
                // polar day and polar night cannot fabricate a rise or set.
                for (var step = 0; step < 3; step += 1) {
                    var denom = cosLat * Math.cos(sun[0]);
                    if (denom < 0.0000001d) { break; }
                    var cosine = (height - sinLat * Math.sin(sun[0])) / denom;
                    var outside = cosine > 1 || cosine < -1;
                    if (outside && step > 0) { break; }
                    var bounded = cosine > 1 ? 1 : (cosine < -1 ? -1 : cosine);
                    var time = noon + 240 * (sign * Math.acos(bounded) / RAD - sun[1]);
                    if (step == 2) {
                        candidate = Math.round(time).toNumber();
                    } else {
                        sun = coordinates(time);
                    }
                }
                result[half][i] = candidate;
            }
        }
        return result;
    }

    // Find the earliest upcoming event across two solar days, even after dusk.
    function nextEvent(epoch, schedule as Array<Array>) as Array? {
        var labels = [["Blue", "Golden", "Sunrise", "Gold ends"],
            ["Blue ends", "Blue", "Sunset", "Golden"]];
        var best = null;
        for (var i = 0; i < schedule.size(); i += 1) {
            for (var j = 0; j < 4; j += 1) {
                var at = schedule[i][j];
                if (at != null && at > epoch && (best == null || at < best[0])) {
                    best = [at, labels[i % 2][j], i];
                }
            }
        }
        return best;
    }

    function phase(alt) {
        if (alt < -6) { return "NIGHT"; }
        if (alt < -4) { return "BLUE HOUR"; }
        if (alt <= 6) { return "GOLDEN HOUR"; }
        return "DAYLIGHT";
    }

    // Point the top edge of the watch along the camera-to-subject axis.
    function lighting(relative) {
        var signed = wrap(relative + 180) - 180;
        var angle = Math.abs(signed);
        if (angle <= 30) { return "Backlight"; }
        if (angle >= 150) { return "Front light"; }
        var side = signed > 0 ? "right" : "left";
        if (angle < 60) { return "Rim " + side; }
        if (angle > 120) { return "Front " + side; }
        return "Side " + side;
    }

    // Keep the wording steady near a boundary while the dot follows the raw
    // compass heading. A deliberate turn beyond the three-degree buffer
    // changes the wording immediately.
    function lightingStable(relative, previous) {
        var current = lighting(relative);
        if (previous == null || previous.equals(current)) { return current; }
        if (previous.equals(lighting(relative - 3)) ||
            previous.equals(lighting(relative + 3))) {
            return previous;
        }
        return current;
    }
}
