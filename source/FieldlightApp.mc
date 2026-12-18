import Toybox.Application;
import Toybox.WatchUi;

class FieldlightApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() {
        var view = new FieldView();
        return [view, new FieldButtons(view)];
    }
}

class FieldButtons extends WatchUi.BehaviorDelegate {
    var view;

    function initialize(target) {
        BehaviorDelegate.initialize();
        view = target;
    }

    // Keep Garmin's standalone MENU and swipe behaviors available.
    function onKeyPressed(event) {
        return view.keyDown(event.getKey());
    }

    function onKeyReleased(event) {
        var key = event.getKey();
        if (key == WatchUi.KEY_DOWN) { return view.releaseDown(); }
        if (key == WatchUi.KEY_START || key == WatchUi.KEY_ENTER) { view.releaseStart(); }
        if (key == WatchUi.KEY_UP || key == WatchUi.KEY_MENU) {
            view.releaseUp(key == WatchUi.KEY_MENU);
        }
        return false;
    }

    function onPreviousPage() {
        view.previousPage();
        return true;
    }

    function onNextPage() {
        view.nextPage();
        return true;
    }

    function onSelect() {
        view.startAction();
        return true;
    }

    function onMenu() {
        view.showGuide();
        return true;
    }

    function onBack() {
        view.cancelStart();
        if (view.camera.active) {
            view.exitCamera();
            return true;
        }
        if (view.guide.active) {
            view.backFromGuide();
            return true;
        }
        if (view.page == 0) { return false; }
        view.changePage(-view.page);
        return true;
    }
}
