import Toybox.Math;
import Toybox.Lang;
import Toybox.Position;
import Toybox.System;
import Toybox.Weather;

// A small, display-ready view of Garmin's cached weather. No network request is made.
class FieldWeather {
    var condition;
    var wind;
    var cloud;
    var rain;
    var age;
    var distance;
    var isStale;
    var isOld;
    var isRemote;
    var hours as Array<Array> = [];

    function initialize() {
        reset();
    }

    function reset() {
        condition = "No weather";
        wind = "--";
        cloud = "--";
        rain = "--";
        age = "Age unknown";
        distance = "Site unknown";
        isStale = true;
        isOld = false;
        isRemote = false;
        hours = [];
    }

    // Match the selected hour by its timestamp as Garmin refreshes the list.
    // Zero means current conditions or no match.
    function indexForTime(epoch) as Number {
        if (epoch == null) { return 0; }
        for (var i = 0; i < hours.size(); i += 1) {
            if (hours[i][0] == epoch) { return i + 1; }
        }
        return 0;
    }

    // now is Unix seconds. location may be null while GPS is acquiring.
    function refresh(now, location as Position.Location?) {
        var current = Weather.getCurrentConditions();
        var forecast = Weather.getHourlyForecast();
        var currentData = null;
        var forecastData = [];
        var siteMeters = null;

        if (current != null) {
            var observed = current.observationTime;
            currentData = [current.condition, current.windSpeed,
                current.windBearing, current.cloudCover,
                current.precipitationChance,
                observed == null ? null : observed.value()];
            var station = current.observationLocationPosition;
            if (location != null && station != null) {
                siteMeters = metersBetween(location, station);
            }
        }

        if (forecast != null) {
            for (var f = 0; f < forecast.size(); f += 1) {
                var item = forecast[f];
                var validAt = item.forecastTime;
                if (validAt != null) {
                    forecastData.add([validAt.value(),
                        item.precipitationChance, item.cloudCover,
                        item.windSpeed, item.windBearing]);
                }
            }
        }

        applyData(now, currentData, forecastData, siteMeters,
            System.getDeviceSettings().distanceUnits == System.UNIT_STATUTE);
    }

    // Pure-data seam for simulator tests. current: [condition, m/s, bearing,
    // cloud %, rain %, observed epoch]. forecast rows: [epoch, rain %, cloud %,
    // m/s, bearing]. siteMeters is distance to observation, if known.
    function applyData(now, current as Array?, forecast as Array<Array>?, siteMeters, statute) {
        reset();
        if (current != null) {
            condition = conditionName(current[0]);
            wind = windText(current[1], current[2], statute);
            cloud = percentText(current[3]);
            rain = percentText(current[4]);

            var observed = current[5];
            if (observed != null && observed <= now) {
                var elapsed = now - observed;
                var minutes = (elapsed / 60).toNumber();
                if (elapsed < 60) {
                    age = "Just now";
                } else if (minutes < 60) {
                    age = minutes.toString() + " min ago";
                } else {
                    age = (minutes / 60).toNumber().toString() + " hr ago";
                }
                isOld = elapsed > 3600;
                isStale = isOld || current[0] == null ||
                    condition.equals("No weather");
            }
        }

        if (siteMeters != null && siteMeters >= 0) {
            isRemote = siteMeters > 40233.6; // 25 statute miles
            var units = statute ? " mi away" : " km away";
            var scale = statute ? 1609.344 : 1000.0;
            distance = Math.round(siteMeters / scale).toNumber().toString() + units;
        }

        if (forecast != null) {
            // Keep the three earliest future hours, even if Garmin gives an
            // unsorted array. Insertion into at most three slots is cheap.
            for (var f = 0; f < forecast.size(); f += 1) {
                var row = forecast[f];
                if (row != null && row[0] != null && row[0] > now) {
                    var index = 0;
                    while (index < hours.size() && hours[index][0] < row[0]) {
                        index += 1;
                    }
                    if (index < hours.size() && hours[index][0] == row[0]) { continue; }
                    if (index < 3) {
                        var formatted = [row[0], percentText(row[1]),
                            percentText(row[2]), windText(row[3], row[4], statute)];
                        hours.add(formatted);
                        var shift = hours.size() - 1;
                        while (shift > index) {
                            hours[shift] = hours[shift - 1];
                            shift -= 1;
                        }
                        hours[index] = formatted;
                        if (hours.size() > 3) {
                            hours.remove(hours[3]);
                        }
                    }
                }
            }
        }
    }

    function percentText(value) {
        if (value == null || value < 0 || value > 100) {
            return "--";
        }
        return value.toString() + "%";
    }

    function windText(speed, bearing, statute) {
        if (speed == null || speed < 0) {
            return "--";
        }
        var amount = Math.round(speed * (statute ? 2.236936 : 3.6)).toNumber();
        var direction = "";
        if (bearing != null) {
            var points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
            var normalized = ((bearing % 360) + 360) % 360;
            var point = Math.floor((normalized + 22.5) / 45).toNumber() % 8;
            direction = points[point] + " ";
        }
        return direction + amount.toString() + (statute ? " mph" : " km/h");
    }

    function metersBetween(first as Position.Location, second as Position.Location) {
        var a = first.toRadians();
        var b = second.toRadians();
        var dLat = b[0] - a[0];
        var dLon = b[1] - a[1];
        var hav = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(a[0]) * Math.cos(b[0]) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        if (hav > 1) { hav = 1; }
        return 12742000.0 * Math.atan2(Math.sqrt(hav), Math.sqrt(1 - hav));
    }

    function conditionName(code) {
        if (code == null) {
            return "No weather";
        }
        var names = ["Clear", "Partly cloudy", "Mostly cloudy", "Rain",
            "Snow", "Windy", "Thunderstorms", "Wintry mix", "Fog", "Hazy",
            "Hail", "Scattered showers", "Scattered storms", "Precipitation",
            "Light rain", "Heavy rain", "Light snow", "Heavy snow",
            "Light rain/snow", "Heavy rain/snow", "Cloudy", "Rain/snow",
            "Partly clear", "Mostly clear", "Light showers", "Showers",
            "Heavy showers", "Showers possible", "Storms possible", "Mist",
            "Dust", "Drizzle", "Tornado", "Smoke", "Ice", "Sand", "Squall",
            "Sandstorm", "Volcanic ash", "Haze", "Fair", "Hurricane",
            "Tropical storm", "Snow possible", "Possible mix",
            "Possible rain", "Possible snow",
            "Possible mix", "Flurries", "Freezing rain",
            "Sleet", "Ice/snow", "Thin clouds"];
        if (code < 0 || code >= names.size()) {
            return "No weather";
        }
        return names[code];
    }
}
