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

    // Observe UP without swallowing Garmin's page or native MENU behavior.
    function onKeyPressed(event) {
        if (event.getKey() == WatchUi.KEY_UP) { view.beginUp(); }
        return false;
    }

    function onKeyReleased(event) {
        if (event.getKey() == WatchUi.KEY_UP) { view.endUp(); }
        return false;
    }

    function onPreviousPage() {
        view.previousPage();
        return true;
    }

    function onNextPage() {
        view.changePage(1);
        return true;
    }

    function onSelect() {
        view.select();
        return true;
    }

    function onMenu() {
        view.showGuide();
        return true;
    }

    function onBack() {
        if (view.guide.active) {
            view.backFromGuide();
            return true;
        }
        if (view.page == 0) { return false; }
        view.changePage(-view.page);
        return true;
    }
}
