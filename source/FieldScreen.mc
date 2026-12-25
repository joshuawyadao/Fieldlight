import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Time;
import Toybox.Time.Gregorian;

module FieldScreen {
    const WHITE = 0xFFFFFF;
    const MUTED = 0xAAAAAA;
    const GOLD = 0xFFAA00;
    const SKY = 0x55FFFF;

    function ink(dc, color) {
        dc.setColor(color, Graphics.COLOR_TRANSPARENT);
    }

    // Centers are specified on the 260 px dial. Scale distances and check the
    // device's actual font metrics against the chord through the outer edge.
    function line(dc, y, value, size, color) {
        var mid = dc.getWidth() / 2;
        var cy = Math.round(y * mid / 130.0).toNumber();
        var fonts = [Graphics.FONT_XTINY, Graphics.FONT_TINY,
            Graphics.FONT_SMALL, Graphics.FONT_MEDIUM, Graphics.FONT_LARGE];
        var font = fonts[size];
        var radius = mid - 12;
        while (size > 0) {
            var edge = Math.abs(cy - mid) + dc.getFontHeight(font) / 2;
            var space = 2 * Math.sqrt(radius * radius - edge * edge);
            if (dc.getTextWidthInPixels(value, font) <= space) { break; }
            size -= 1;
            font = fonts[size];
        }
        ink(dc, color);
        dc.drawText(mid, cy - dc.getFontHeight(font) / 2, font, value,
            Graphics.TEXT_JUSTIFY_CENTER);
    }

    function dial(dc, angle) {
        var mid = dc.getWidth() / 2;
        var radius = mid - 6;
        for (var i = 0; i < 36; i += 1) {
            var a = i * 10 * Solar.RAD;
            var x = Math.sin(a);
            var y = -Math.cos(a);
            var major = i % 9 == 0;
            var inner = radius - (major ? 9 : 4);
            ink(dc, major ? WHITE : MUTED);
            dc.setPenWidth(major ? 3 : 1);
            dc.drawLine(mid + x * inner, mid + y * inner,
                mid + x * radius, mid + y * radius);
        }
        if (angle != null) {
            var theta = angle * Solar.RAD;
            var cx = mid + (radius - 6) * Math.sin(theta);
            var cy = mid - (radius - 6) * Math.cos(theta);
            ink(dc, Graphics.COLOR_BLACK);
            dc.fillCircle(cx, cy, 11);
            ink(dc, GOLD);
            dc.fillCircle(cx, cy, 8);
        }
        dc.setPenWidth(1);
    }

    function degree(value) {
        return Math.round(value).toNumber().toString() + "°";
    }

    function compassPoint(az) {
        var points = ["N","NNE","NE","ENE","E","ESE","SE","SSE",
            "S","SSW","SW","WSW","W","WNW","NW","NNW"];
        return points[Math.floor((az + 11.25) / 22.5).toNumber() % 16];
    }

    // Resolve each rounded instant separately. The next sunrise or forecast
    // can be on the other side of a clock change from the current watch time.
    function localInfo(epoch, location) {
        if (epoch == null) { return null; }
        var instant = new Time.Moment(epoch + 30);
        if (location != null) {
            var zoned = Gregorian.localMoment(location, instant);
            if (zoned != null) { return Gregorian.info(zoned, Time.FORMAT_SHORT); }
        }
        return Gregorian.info(instant, Time.FORMAT_SHORT);
    }

    function clock(local) {
        if (local == null) { return "--:--"; }
        return local.hour.format("%02d") + ":" + local.min.format("%02d");
    }

    function date(local) {
        return local.month.toString() + "/" + local.day.toString();
    }

    function countdown(event as Array?, now) {
        if (event == null) { return "No change soon"; }
        var minutes = Math.ceil((event[0] - now) / 60.0).toNumber();
        var hours = (minutes / 60).toNumber();
        var duration = minutes.toString() + "m";
        if (hours > 0) {
            duration = hours.toString() + "h " + (minutes % 60).toString() + "m";
        }
        return event[1] + " in " + duration;
    }

    function locationLabel(v as FieldView) {
        if (v.seeking != null) { return "Finding GPS"; }
        if (v.failed) { return "Retry GPS"; }
        var age = (v.now - v.fixTime) / 60;
        if (age >= 30) { return "Refresh GPS " + age.toNumber().toString() + "m"; }
        return age < 1 ? "GPS now" : "GPS " + age.toNumber().toString() + "m ago";
    }

    function light(dc, v as FieldView, here as Array) {
        var alt = v.sun[1];
        var az = v.sun[0];
        var title = Solar.phase(alt);
        var sub = alt < 0 ? "At horizon" : degree(alt) + " high";
        var tint = alt < -4 ? SKY : GOLD;
        var note = "True bearing";
        var sunrise = null;
        if (alt < -0.833) {
            sub = degree(-alt) + " below";
            note = "Below horizon";
            // After dark aim at the next sunrise, not the underground sun.
            if (alt < -6) {
                for (var i = 0; i < v.schedule.size(); i += 2) {
                    var rise = v.schedule[i][2];
                    if (rise != null && rise > v.now) {
                        az = Solar.position(rise, here[0], here[1])[0];
                        title = "NEXT SUNRISE";
                        var local = localInfo(rise, v.location);
                        sunrise = clock(local);
                        sub = date(local);
                        break;
                    }
                }
            }
        } else if (v.heading != null) {
            note = alt > 80 ? "Overhead" : v.lightingLabel(az);
        }
        var angle = v.heading == null ? null : Solar.wrap(az - v.heading);
        if (angle == null) { note = "True bearing"; }
        if (!v.camera.active) { dial(dc, angle); }
        line(dc, 47, title, 1, tint);
        var bearing = degree(Math.round(az).toNumber() % 360) + " " + compassPoint(az);
        line(dc, 82, sunrise == null ? bearing : sunrise, 4, WHITE);
        line(dc, 114, sub, 2, MUTED);
        line(dc, 147, sunrise == null ? note : bearing, 3, WHITE);
        line(dc, 181, countdown(v.upcoming, v.now), 1, tint);
        line(dc, v.camera.active ? 206 : 211, locationLabel(v), 0, v.failed || v.now - v.fixTime >= 1800 ? GOLD : MUTED);
    }

    function span(first, last) {
        return clock(first) + " - " + clock(last);
    }

    function windows(dc, v as FieldView, here as Array) {
        var index = v.windowIndex;
        var am = index % 2 == 0;
        var t = v.schedule[index];
        var times = [null, null, null, null];
        var anchor = null;
        for (var i = 0; i < 4; i += 1) {
            var local = localInfo(t[i], v.location);
            times[i] = local;
            if (local != null) { anchor = local; }
        }
        if (anchor == null) {
            var noon = (v.day + (index / 2).toNumber()) * 86400 + 43200
                - Math.round(here[1] * 240).toNumber();
            anchor = localInfo(noon, v.location);
        }
        var label = (am ? "Sunrise " : "Sunset ") + clock(times[2]);
        if (t[2] != null) {
            var az = Solar.position(t[2], here[0], here[1])[0];
            label += "  " + degree(Math.round(az).toNumber() % 360);
        }
        var gold = am ? span(times[1], times[3]) : span(times[3], times[1]);
        var blue = am ? span(times[0], times[1]) : span(times[1], times[0]);
        line(dc, 33, date(anchor) + (am ? "  DAWN" : "  DUSK"), 1, WHITE);
        line(dc, 65, am ? "BLUE HOUR" : "GOLDEN HOUR", 1, am ? SKY : GOLD);
        line(dc, 92, am ? blue : gold, 3, WHITE);
        line(dc, 130, label, 2, WHITE);
        line(dc, 165, am ? "GOLDEN HOUR" : "BLUE HOUR", 1, am ? GOLD : SKY);
        line(dc, 192, am ? gold : blue, 3, WHITE);
        if (!v.camera.active) { line(dc, 226, "START  Next", 0, MUTED); }
    }

    function conditions(dc, v as FieldView) {
        var wx = v.weather;
        var index = v.forecastIndex;
        var future = index != 0;
        var row = future ? wx.hours[index - 1] : [null, wx.rain, wx.cloud, wx.wind];
        var warning = wx.isStale || wx.isRemote;
        var title = future ? "FORECAST" : "WEATHER";
        var subtitle = wx.condition;
        if (future) {
            var local = localInfo(row[0], v.location);
            subtitle = date(local) + " " + clock(local);
        }
        var status = future ? "Obs  " + wx.age : wx.age;
        if (warning) {
            title = wx.isRemote ? "FAR SITE" : (wx.isOld ? "OLD DATA" : "VERIFY");
            if (future) { subtitle = "Fcst " + subtitle; }
        }
        if (subtitle.equals("Scattered showers")) { subtitle = "Showers"; }
        // Move warnings inward so the curved edge allows a full-size label.
        line(dc, warning ? 44 : 32, title, warning ? 2 : 1, warning ? GOLD : SKY);
        line(dc, warning ? 75 : 65, subtitle, warning ? 2 : 3, WHITE);
        line(dc, 106, "Cloud " + row[2], 2, WHITE);
        line(dc, 135, "Precip " + row[1], 2, SKY);
        line(dc, 164, "Wind " + row[3], 2, WHITE);
        line(dc, v.camera.active ? 189 : 195, status, 0, warning ? GOLD : MUTED);
        line(dc, v.camera.active ? 211 : 220, wx.distance, 0, wx.isRemote ? GOLD : MUTED);
    }

    function guideCard(dc as Graphics.Dc, guide as FieldGuide, camera) {
        var panel = guide.panel;
        var color = panel == 0 ? GOLD : SKY;
        line(dc, 38, guide.TITLES[panel], 1, color);
        line(dc, 72, guide.name(), 2, WHITE);
        line(dc, 110, guide.primary(), panel == 0 ? 4 : 3, color);
        line(dc, 146, guide.secondary(), 2, WHITE);
        line(dc, 185, "START  " + guide.ACTIONS[panel], 1, MUTED);
        if (camera) { return; }
        var count = guide.CARDS.size();
        var mid = dc.getWidth() / 2;
        var y = mid * 1.67;
        for (var i = 0; i < count; i += 1) {
            var x = mid + (2 * i - count + 1) * 7;
            ink(dc, i == guide.scene ? color : MUTED);
            dc.fillCircle(x, y, i == guide.scene ? 4 : 2);
        }
    }

    function draw(dc as Graphics.Dc, v as FieldView) {
        dc.setColor(WHITE, Graphics.COLOR_BLACK);
        dc.clear();
        if (v.guide.active) {
            guideCard(dc, v.guide, v.camera.active);
            return;
        }
        var here = v.coords;
        if (v.page == 2) {
            if (v.weather.condition.equals("No weather") && v.weather.hours.size() == 0 &&
                v.weather.wind.equals("--") && v.weather.cloud.equals("--") &&
                v.weather.rain.equals("--")) {
                line(dc, 66, "WEATHER", 1, SKY);
                line(dc, 109, "No forecast", 3, WHITE);
                line(dc, 149, "Sync Garmin", 2, WHITE);
                line(dc, 178, "Connect", 2, WHITE);
            } else {
                conditions(dc, v);
            }
        } else if (here == null) {
            if (!v.camera.active) { dial(dc, null); }
            line(dc, 59, v.page == 0 ? "FIELDLIGHT" : "LIGHT TIMES", 1, GOLD);
            line(dc, 103, v.seeking != null ? "Finding GPS" :
                (v.failed ? "No GPS fix" : "Location needed"), 3, WHITE);
            line(dc, 141, v.seeking != null ? "START  Cancel" : "START  Get GPS", 2, SKY);
            if (v.camera.active) { return; }
            line(dc, 178, v.page == 0 ? "UP  Weather" : "DOWN  Weather", 1, MUTED);
            line(dc, 209, "Hold UP  Guide", 0, GOLD);
        } else if (v.page == 0) {
            light(dc, v, here);
        } else {
            windows(dc, v, here);
        }
    }
}
