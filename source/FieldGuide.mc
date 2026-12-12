import Toybox.Lang;

// Reference cards only. They require no location, connectivity or camera data.
// Each row has a scene name, then pairs for settings, a light check and a fix.
class FieldGuide {
    const CARDS = [
        ["Backlit portrait", "1/250  f/2.8", "Auto ISO  /  AF-S",
            "Check the eyes", "Look for catchlights",
            "Face too dark?", "Bounce light onto it"],
        ["Walking portrait", "1/500  f/4", "Auto ISO  /  AF-C",
            "Walk the route", "Watch for patchy sun",
            "Motion blur?", "Try 1/1000 second"],
        ["Group portrait", "1/250  f/5.6", "Auto ISO  /  AF-S",
            "Check each face", "Find even shade",
            "Back row soft?", "Try f/8 or align rows"],
        ["Open shade", "1/250  f/2.8", "Auto ISO  /  AF-S",
            "Turn your palm", "Find soft, even light",
            "Dark eyes?", "Face the open sky"],
        ["Bright midday", "1/3200  f/4", "ISO 200  /  Full sun",
            "Check shadows", "Hard edges, hard light",
            "Harsh shadows?", "Try shade, then meter"],
        ["Street at dusk", "1/250  f/2", "Auto ISO  /  AF-C",
            "Find a lit door", "Wait for a passerby",
            "Too much noise?", "Find a brighter spot"]
    ];
    const TITLES = ["START HERE", "LIGHT CHECK", "QUICK FIX"];
    const ACTIONS = ["Light tip", "Quick fix", "Settings"];

    var active as Boolean = false;
    var scene as Number = 0;
    var panel as Number = 0;

    function toggle() as Void {
        active = !active;
        panel = 0;
    }

    function move(step as Number) as Void {
        scene = (scene + step + CARDS.size()) % CARDS.size();
    }

    function advance() as Void {
        panel = (panel + 1) % TITLES.size();
    }

    function back() as Void {
        if (panel == 0) { active = false; }
        panel = 0;
    }

    function name() as String {
        return CARDS[scene][0];
    }

    function primary() as String {
        return CARDS[scene][1 + panel * 2];
    }

    function secondary() as String {
        return CARDS[scene][2 + panel * 2];
    }
}
