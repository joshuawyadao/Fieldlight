import Toybox.Test;

(:test)
function guideNavigationTest(logger) {
    var guide = new FieldGuide();
    Test.assert(!guide.active);
    guide.toggle();
    Test.assert(guide.active);
    Test.assertEqual(guide.name(), "Backlit portrait");
    guide.move(-1);
    Test.assertEqual(guide.name(), "Street at dusk");
    guide.move(1);
    guide.move(1);
    Test.assertEqual(guide.primary(), "1/500  f/4");
    guide.advance();
    Test.assertEqual(guide.primary(), "Walk the route");
    guide.advance();
    Test.assertEqual(guide.secondary(), "Try 1/1000 second");
    guide.move(1);
    Test.assertEqual(guide.primary(), "Back row soft?");
    guide.back();
    Test.assert(guide.active);
    Test.assertEqual(guide.panel, 0);
    guide.back();
    Test.assert(!guide.active);
    guide.toggle();
    Test.assertEqual(guide.name(), "Group portrait");
    return true;
}

(:test)
function guideCardTest(logger) {
    var guide = new FieldGuide();
    guide.toggle();
    Test.assertEqual(guide.CARDS.size(), 6);
    for (var i = 0; i < 6; i += 1) {
        Test.assertEqual(guide.scene, i);
        Test.assertEqual(guide.CARDS[i].size(), 7);
        for (var j = 0; j < 3; j += 1) {
            Test.assertEqual(guide.panel, j);
            Test.assert(!guide.primary().equals(""));
            Test.assert(!guide.secondary().equals(""));
            guide.advance();
        }
        guide.move(1);
    }
    Test.assertEqual(guide.scene, 0);
    Test.assertEqual(guide.panel, 0);
    return true;
}
