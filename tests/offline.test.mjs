import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createContext, runInContext } from 'node:vm';
import { application, cases } from './host.mjs';

function boot() {
  const ctx = createContext({Test: {assert: assert.ok, assertEqual: assert.equal}});
  const run = script => runInContext(script, ctx);
  run(application());
  return {run, ...run('({Solar, mock, fix, FieldlightApp, Time, FieldScreen})')};
}

test('execute native solar, weather, guide and camera cases against the host adapter', () => {
  const results = boot().run(cases());
  assert.ok(results.some(([name]) => name === 'guideNavigationTest'));
  assert.ok(results.some(([name]) => name === 'cameraSmoothingTest'));
  for (const [name, ok] of results) { assert.equal(ok, true, name); }
});

test('morning and evening cross each threshold in order across seasons and the date line', () => {
  const { Solar } = boot();
  for (const [lat, lon] of [[37.77, -122.42], [-33.87, 151.21], [51.51, -0.13],
      [1.87, -157.4], [0, 179.9], [0, -179.9]]) {
    for (let month = 0; month < 12; month++) {
      const epoch = Date.UTC(2026, month, 15, 12) / 1000;
      const day = Solar.dayIndex(epoch, lon);
      const [am, pm] = Solar.windows(day, lat, lon);
      assert.ok(am.every((at, i) => at < pm[i]));
      for (const half of [am, pm]) {
        half.forEach((at, i) => {
          assert.ok(Number.isInteger(at));
          if (i > 0) { assert.ok(half === am ? at > half[i-1] : at < half[i-1]); }
          const height = Solar.position(at, lat, lon)[1];
          assert.ok(Math.abs(height - Solar.LEVELS[i]) < 0.01);
        });
      }
      const tomorrow = Solar.windows(day + 1, lat, lon);
      const schedule = tomorrow.slice();
      schedule.unshift(am, pm);
      const next = Solar.nextEvent(pm[0], schedule);
      assert.equal(next[0], tomorrow[0][0]);
      assert.equal(next[1], 'Blue');
      assert.equal(next[2], 2);
    }
  }
});

test('GPS timeout, retry, heading release, midnight, weather access and exit', () => {
  const {mock, fix, FieldlightApp, FieldScreen} = boot();
  mock.offset = -28800;
  mock.epoch = Date.parse('2026-12-12T23:58:00-08:00') / 1000;
  mock.position = fix(30, 60, mock.epoch - 4000);
  const [view, buttons] = new FieldlightApp().getInitialView();
  view.onShow();
  assert.equal(view.coords, null);
  assert.equal(mock.sensor, null);
  buttons.onPreviousPage();
  assert.equal(view.page, 2);
  buttons.onBack();
  assert.equal(view.page, 0);
  buttons.onSelect();
  assert.equal(typeof mock.gps, 'function');
  mock.epoch += 60;
  mock.tick();
  assert.equal(view.failed, true);
  assert.equal(mock.gps, null);
  buttons.onSelect();
  mock.gps(fix(37.77, -122.42, mock.epoch));
  assert.equal(view.failed, false);
  assert.equal(view.heading, null);
  mock.sensor({heading:Math.PI / 2});
  assert.equal(view.heading, 90);
  const next = view.upcoming[0];
  assert.equal(FieldScreen.date(FieldScreen.localInfo(next, view.location)), '12/13');
  mock.epoch += 120;
  mock.tick();
  assert.equal(view.upcoming[0], next);
  buttons.onNextPage();
  assert.equal(view.page, 1);
  assert.equal(mock.sensor, null);
  const start = view.windowIndex;
  for (let i = 0; i < 4; i++) { buttons.onSelect(); }
  assert.equal(view.windowIndex, start);
  buttons.onNextPage();
  buttons.onSelect();
  assert.equal(view.forecastIndex, 0);
  buttons.onBack();
  assert.equal(typeof mock.sensor, 'function');
  assert.equal(buttons.onBack(), false);
  buttons.onSelect();
  view.onHide();
  assert.equal(mock.sensor, null);
  assert.equal(mock.gps, null);
  assert.equal(mock.tick, null);
});

// Approximate system fonts and check every line against the circular boundary.
// The SDK simulator and real hardware are still needed for exact font metrics.
function display(size) {
  const rows = [];
  const styles = [];
  let color;
  return {
    rows, styles, getWidth: () => size, getFontHeight: n => n * 1.15,
    getTextWidthInPixels: (text, n) => text.length * n * 0.58,
    setColor(ink, background) {
      color = ink;
      if (background !== -1) assert.equal(background, 0);
    },
    setPenWidth() {}, drawLine() {}, fillCircle() {},
    clear() { rows.length = styles.length = 0; },
    drawText(x, y, font, text) {
      const height = this.getFontHeight(font);
      const width = this.getTextWidthInPixels(text, font);
      const edge = Math.abs(y + height / 2 - size / 2) + height / 2;
      assert.equal(x, size / 2);
      assert.ok(Math.hypot(width / 2, edge) <= size / 2, text);
      assert.doesNotMatch(text, /NaN|undefined|null/);
      rows.push(text);
      styles.push({color, font});
    }
  };
}

for (const size of [260, 280]) {
  test(size + 'px stale, remote and incomplete weather lead with a warning, including forecasts', () => {
    const {FieldlightApp, FieldScreen, mock, run} = boot();
    mock.epoch = Date.parse('2026-12-12T16:35:00Z') / 1000;
    const [view, keys] = new FieldlightApp().getInitialView();
    const dc = display(size);
    view.onShow();
    keys.onPreviousPage();
    const hours = run('[[mock.epoch + 3600, 95, 90, 5, 90]]');
    for (const [age, distance, warning] of [
      [3600, 40233.6, null], [3601, 1000, 'OLD DATA'], [30, 149000, 'FAR SITE'],
      [null, null, 'VERIFY'], [-1, 1000, 'VERIFY'], [7200, 149000, 'FAR SITE']
    ]) {
      const observed = age === null ? null : mock.epoch - age;
      view.weather.applyData(mock.epoch, [6, 15, 270, 98, 80, observed], hours, distance, true);
      for (const future of [false, true]) {
        view.onUpdate(dc);
        assert.equal(dc.rows[0], warning ?? (future ? 'FORECAST' : 'WEATHER'));
        assert.equal(dc.styles[0].color, warning ? FieldScreen.GOLD : FieldScreen.SKY);
        if (warning) assert.ok(dc.styles[0].font >= dc.styles[3].font);
        assert.match(dc.rows[1], future ? /12\/12.*17:35/ : /Thunderstorms/);
        assert.equal(dc.rows[3], future ? 'Precip 95%' : 'Precip 80%');
        assert.ok(dc.rows[5].includes(view.weather.age));
        assert.equal(dc.rows[6], view.weather.distance);
        keys.onSelect();
      }
    }
    view.onHide();
  });

  test(size + 'px sunrise time leads at night with a separate bearing and blue countdown', () => {
    const {mock, fix, FieldlightApp, FieldScreen} = boot();
    mock.offset = -28800;
    mock.epoch = Date.parse('2026-12-12T21:00:00-08:00') / 1000;
    mock.position = fix(37.7749, -122.4194, mock.epoch - 1800);
    const [view] = new FieldlightApp().getInitialView();
    view.onShow();
    const dc = display(size);
    for (const heading of [null, Math.PI]) {
      mock.sensor({heading});
      view.onUpdate(dc);
      assert.deepEqual(dc.rows.slice(0, 4), ['NEXT SUNRISE', '07:17', '12/13', '119° ESE']);
      assert.equal(dc.styles[1].color, FieldScreen.WHITE);
      assert.equal(dc.styles[2].color, FieldScreen.MUTED);
      assert.ok(dc.styles[1].font > dc.styles[2].font);
      assert.match(dc.rows[4], /^Blue in /);
      assert.equal(dc.styles[4].color, FieldScreen.SKY);
      assert.equal(dc.rows[5], 'Refresh GPS 30m');
      assert.equal(dc.styles[5].color, FieldScreen.GOLD);
    }
    view.onHide();
  });

  test(size + 'px direction stays readable through jitter while the dot tracks each degree', () => {
    const {mock, fix, FieldlightApp} = boot();
    mock.epoch = Date.parse('2026-12-12T16:35:00-08:00') / 1000;
    mock.position = fix(37.7749, -122.4194, mock.epoch);
    const [view, buttons] = new FieldlightApp().getInitialView();
    view.onShow();
    const dc = display(size);
    let dot;
    dc.fillCircle = (x, y, r) => { if (r === 8) dot = [x, y]; };
    function aim(heading, expected) {
      dot = null;
      mock.sensor({heading: heading === null ? null : heading * Math.PI / 180});
      view.onUpdate(dc);
      assert.equal(dc.rows[3], expected);
      return dot;
    }
    const first = aim(178, 'Side right');
    assert.ok(first);
    assert.notDeepEqual(aim(179, 'Side right'), first);
    assert.deepEqual(aim(178, 'Side right'), first);
    aim(179, 'Side right');
    aim(185, 'Rim right');
    aim(178, 'Rim right');
    assert.equal(aim(null, 'True bearing'), null);
    aim(178, 'Side right');
    buttons.onMenu();
    buttons.onBack();
    aim(179, 'Rim right');
    view.onHide();
  });

  test(size + 'px guide covers every situation and panel with no GPS or weather', () => {
    const {mock, FieldlightApp} = boot();
    mock.epoch = 1797116400;
    const [view, keys] = new FieldlightApp().getInitialView();
    view.onShow();
    const dc = display(size);
    assert.equal(keys.onMenu(), true);
    const unique = new Set();
    for (let panel = 0; panel < 3; panel++) {
      for (let scene = 0; scene < 6; scene++) {
        view.onUpdate(dc);
        const [title, topic, primary, secondary, action] = dc.rows;
        assert.equal(title, ['START HERE', 'LIGHT CHECK', 'QUICK FIX'][panel]);
        assert.ok(topic && primary && secondary && action.startsWith('START'));
        unique.add(title + ' ' + topic);
        keys.onNextPage();
      }
      keys.onSelect();
    }
    assert.equal(unique.size, 18);
    assert.equal(mock.gps, null);
    assert.equal(mock.sensor, null);
    keys.onPreviousPage();
    assert.equal(view.guide.name(), 'Street at dusk');
    keys.onSelect();
    keys.onBack();
    assert.ok(view.guide.active);
    assert.equal(view.guide.panel, 0);
    keys.onBack();
    assert.equal(view.guide.active, false);
    view.onUpdate(dc);
    assert.match(dc.rows.join(' '), /Get GPS/);
    keys.onMenu();
    assert.equal(view.guide.name(), 'Street at dusk');
    keys.onMenu();
    assert.equal(keys.onBack(), false);
    view.onHide();
  });

  test(size + 'px round screen, weather, compass fallback and fix expiry', () => {
    const {mock, fix, FieldlightApp, Time, run} = boot();
    const dc = display(size);
    const [view, buttons] = new FieldlightApp().getInitialView();
    const read = () => {
      view.onUpdate(dc);
      return dc.rows.join(' • ');
    };
    mock.offset = -28800;
    mock.epoch = Date.parse('2026-12-12T16:35:00-08:00') / 1000;
    view.onShow();
    assert.match(read(), /Get GPS/);
    buttons.onPreviousPage();
    assert.match(read(), /Sync Garmin/);
    buttons.onBack();
    buttons.onNextPage();
    buttons.onSelect();
    assert.match(read(), /Finding GPS/);
    mock.gps(fix(37.7749, -122.4194, mock.epoch));
    assert.match(read(), /DUSK.*Sunset 16:51/);
    buttons.onSelect();
    assert.match(read(), /DAWN.*Sunrise 07:17/);
    buttons.onBack();
    assert.match(read(), /GOLDEN HOUR.*True bearing/);
    mock.sensor({heading: 240 * Math.PI / 180});
    assert.match(read(), /Backlight/);
    mock.sensor({heading: null});
    assert.match(read(), /True bearing/);
    mock.current = {condition: 11, cloudCover: 90, precipitationChance: 60,
      observationTime: new Time.Moment(mock.epoch - 5400), windSpeed: 10, windBearing: 90,
      observationLocationPosition: fix(36, -121, mock.epoch).position};
    mock.hours = run('[1,2,3].map(i=>({forecastTime:new Time.Moment(mock.epoch+i*3600),precipitationChance:i*10}))');
    buttons.onPreviousPage();
    assert.match(read(), /^FAR SITE.*Showers.*Precip 60%.*1 hr ago.*mi away/);
    for (const pct of [10,20,30]) {
      buttons.onSelect();
      assert.match(read(), new RegExp('^FAR SITE.*Fcst.*Precip ' + pct + '%.*Obs'));
    }
    buttons.onSelect();
    assert.match(read(), /^FAR SITE.*Showers/);
    buttons.onBack();
    mock.epoch += 3600;
    mock.tick();
    assert.match(read(), /Location needed/);
    assert.equal(mock.sensor, null);
    buttons.onSelect();
    mock.gps(fix(37.7749, -122.4194, mock.epoch));
    assert.match(read(), /NEXT SUNRISE/);
    view.onHide();
  });
}

test('UP taps page once, holds toggle once, and native MENU still works', () => {
  const {mock, FieldlightApp, run} = boot();
  const [view, keys] = new FieldlightApp().getInitialView();
  const up = run('({getKey: () => WatchUi.KEY_UP})');
  const menu = run('({getKey: () => WatchUi.KEY_MENU})');
  view.onShow();
  // Both Solar profiles send the page callback just before key release.
  keys.onKeyPressed(up);
  assert.equal(mock.delay, 600);
  mock.millis += 599;
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  assert.equal(mock.oneShot, null);
  assert.equal(view.page, 2);
  assert.equal(view.guide.active, false);

  keys.onKeyPressed(up);
  mock.millis += 600;
  mock.oneShot();
  assert.equal(view.guide.active, true);
  mock.millis += 2400;
  keys.onMenu();
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  assert.equal(view.guide.active, true);
  assert.equal(view.guide.scene, 0);
  // The release can arrive before the timer callback gets scheduled.
  keys.onKeyPressed(up);
  mock.millis += 600;
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  assert.equal(view.guide.active, false);
  assert.equal(view.page, 2);

  keys.onKeyPressed(up);
  keys.onMenu();
  mock.millis += 1000;
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  assert.equal(view.guide.active, true);
  keys.onKeyPressed(menu);
  keys.onMenu();
  keys.onKeyReleased(menu);
  assert.equal(view.guide.active, false);
  keys.onPreviousPage();
  assert.equal(view.page, 1);
  assert.equal(typeof mock.tick, 'function');
  keys.onKeyPressed(up);
  const delayed = mock.oneShot;
  view.onHide();
  assert.equal(mock.oneShot, null);
  delayed();
  assert.equal(view.guide.active, false);
});

for (const [instant, offset, day, blue, sunrise, golden, sunset, remaining] of [
  ['2026-03-08T09:30Z', -8, '3/8', '07:05 - 07:15', '07:31', '07:15 - 08:06', '19:10', '4h 35m'],
  ['2026-11-01T08:30Z', -7, '11/1', '06:08 - 06:19', '06:35', '06:19 - 07:12', '17:11', '5h 39m']
]) {
  test('daylight saving uses the event clock on Light and Timing for ' + day, () => {
    const {mock, fix, FieldlightApp} = boot();
    mock.epoch = Date.parse(instant) / 1000;
    mock.offset = offset * 3600;
    mock.position = fix(37.77, -122.42, mock.epoch, 'America/Los_Angeles');
    const [view, keys] = new FieldlightApp().getInitialView();
    const dc = display(260);
    view.onShow();
    view.onUpdate(dc);
    assert.deepEqual(dc.rows.slice(0, 3), ['NEXT SUNRISE', sunrise, day]);
    assert.equal(dc.rows[4], 'Blue in ' + remaining);
    keys.onNextPage();
    view.onUpdate(dc);
    assert.equal(dc.rows[0], day + '  DAWN');
    assert.equal(dc.rows[2], blue);
    assert.ok(dc.rows[3].startsWith('Sunrise ' + sunrise));
    assert.equal(dc.rows[5], golden);
    keys.onSelect();
    view.onUpdate(dc);
    assert.ok(dc.rows[3].startsWith('Sunset ' + sunset));
    view.onHide();
  });
}

test('forecast follows the spring clock change and falls back if the fix expires', () => {
  const {mock, fix, FieldlightApp, run} = boot();
  mock.epoch = Date.parse('2026-03-08T09:30Z') / 1000;
  mock.offset = -8 * 3600;
  mock.position = fix(37.77, -122.42, mock.epoch - 3540, 'America/Los_Angeles');
  mock.hours = run('[{forecastTime: new Time.Moment(mock.epoch + 1800)}]');
  const [view, keys] = new FieldlightApp().getInitialView();
  const dc = display(280);
  view.onShow();
  keys.onPreviousPage();
  keys.onSelect();
  view.onUpdate(dc);
  assert.equal(dc.rows[1], 'Fcst 3/8 03:00');
  mock.epoch += 60;
  mock.tick();
  view.onUpdate(dc);
  assert.equal(view.location, null);
  assert.equal(dc.rows[1], 'Fcst 3/8 02:00');
  view.onHide();
});

test('forecast keeps the second 01:00 when the first 01:00 expires in autumn', () => {
  const {mock, fix, FieldlightApp, run} = boot();
  mock.epoch = Date.parse('2026-11-01T07:59Z') / 1000;
  mock.offset = -7 * 3600;
  mock.position = fix(37.77, -122.42, mock.epoch, 'America/Los_Angeles');
  mock.hours = run(`[1,61,121].map((minutes,i)=>({
    forecastTime: new Time.Moment(mock.epoch + minutes * 60), precipitationChance: 10 + i
  }))`);
  const [view, keys] = new FieldlightApp().getInitialView();
  const dc = display(260);
  view.onShow();
  keys.onPreviousPage();
  for (const rain of [10, 11]) {
    keys.onSelect();
    view.onUpdate(dc);
    assert.equal(dc.rows[1], 'Fcst 11/1 01:00');
    assert.equal(dc.rows[3], 'Precip ' + rain + '%');
  }
  keys.onMenu();
  mock.epoch += 60;
  keys.onMenu();
  view.onUpdate(dc);
  assert.equal(dc.rows[1], 'Fcst 11/1 01:00');
  assert.equal(dc.rows[3], 'Precip 11%');
  view.onHide();
});

for (const mode of ['minute refresh', 'guide return', 'shorter feed']) {
  test('forecast keeps its timestamp and uses fresh values on ' + mode, () => {
    const {mock, FieldlightApp, run} = boot();
    mock.epoch = Date.parse('2026-12-16T14:59:00Z') / 1000;
    mock.current = run('({condition: 0, observationTime: new Time.Moment(mock.epoch)})');
    mock.hours = run(`[1, 61, 121].map((minutes, i) => ({
      forecastTime: new Time.Moment(mock.epoch + minutes * 60), precipitationChance: 10 + i
    }))`);
    const [view, keys] = new FieldlightApp().getInitialView();
    const dc = display(260);
    view.onShow();
    keys.onPreviousPage();
    keys.onSelect();
    keys.onSelect();
    view.onUpdate(dc);
    assert.equal(dc.rows[1], '12/16 16:00');
    assert.equal(dc.rows[3], 'Precip 11%');
    if (mode !== 'minute refresh') { keys.onMenu(); }
    mock.hours[1].precipitationChance = 35;
    if (mode === 'shorter feed') { mock.hours = mock.hours.slice(1, 2); }
    mock.epoch += 60;
    mock.tick();
    if (mode === 'guide return') { keys.onMenu(); }
    if (mode === 'shorter feed') { keys.onBack(); }
    view.onUpdate(dc);
    assert.equal(dc.rows[1], '12/16 16:00');
    assert.equal(dc.rows[3], 'Precip 35%');

    // Expiry must leave current conditions selected, even if 17:00 is available.
    mock.epoch += 3600;
    mock.tick();
    view.onUpdate(dc);
    assert.equal(dc.rows[1], 'Clear');
    assert.equal(view.forecastIndex, 0);
    view.onHide();
  });
}

test('a withdrawn forecast falls back to current conditions until the next START', () => {
  const {mock, FieldlightApp, run} = boot();
  mock.epoch = Date.parse('2026-12-16T14:00:00Z') / 1000;
  mock.hours = run('[1,2,3].map(i=>({forecastTime:new Time.Moment(mock.epoch+i*3600)}))');
  const [view, keys] = new FieldlightApp().getInitialView();
  view.onShow();
  keys.onPreviousPage();
  keys.onSelect();
  mock.hours.shift();
  mock.epoch += 60;
  mock.tick();
  assert.equal(view.forecastIndex, 0);
  mock.epoch += 60;
  mock.tick();
  assert.equal(view.forecastIndex, 0);
  keys.onSelect();
  assert.equal(view.forecastIndex, 1);
  mock.hours.length = 0;
  mock.epoch += 60;
  mock.tick();
  assert.equal(view.forecastIndex, 0);
  view.onHide();
});

test('guide preserves timing and weather selections and releases the compass', () => {
  const {mock, fix, FieldlightApp, run} = boot();
  mock.epoch = Date.parse('2026-12-12T16:35:00-08:00') / 1000;
  mock.position = fix(37.77, -122.42, mock.epoch);
  mock.hours = run('[1,2,3].map(i=>({forecastTime:new Time.Moment(mock.epoch+i*3600)}))');
  const [view, keys] = new FieldlightApp().getInitialView();
  view.onShow();
  assert.equal(typeof mock.sensor, 'function');
  keys.onMenu();
  assert.equal(mock.sensor, null);
  keys.onBack();
  assert.equal(typeof mock.sensor, 'function');
  for (const [page, selection] of [[1, 'windowIndex'], [2, 'forecastIndex']]) {
    keys.onNextPage();
    keys.onSelect();
    const prior = view[selection];
    keys.onMenu();
    keys.onNextPage();
    keys.onSelect();
    keys.onMenu();
    assert.equal(view.page, page);
    assert.equal(view[selection], prior);
    assert.equal(mock.sensor, null);
  }
  keys.onBack();
  keys.onMenu();
  mock.epoch += 3601;
  mock.tick();
  assert.equal(view.guide.active, true);
  keys.onBack();
  assert.equal(view.coords, null);
  assert.equal(mock.sensor, null);
  view.onHide();
});

test('UP holds toggle the guide from every page and retain the underlying choice', () => {
  for (const targetPage of [0, 1, 2]) {
    const {mock, fix, FieldlightApp, run} = boot();
    mock.epoch = Date.parse('2026-12-12T16:35:00-08:00') / 1000;
    mock.position = fix(37.77, -122.42, mock.epoch);
    mock.hours = run('[1,2,3].map(i=>({forecastTime:new Time.Moment(mock.epoch+i*3600)}))');
    const [view, keys] = new FieldlightApp().getInitialView();
    const up = run('({getKey: () => WatchUi.KEY_UP})');
    view.onShow();
    if (targetPage === 1) keys.onNextPage();
    if (targetPage === 2) keys.onPreviousPage();
    if (targetPage !== 0) keys.onSelect();
    const chosen = targetPage === 1 ? view.windowIndex : view.forecastIndex;
    if (targetPage === 2) assert.equal(chosen, 1, 'start on a future forecast hour');
    // The guide remembers its situation across openings on the same app run.
    keys.onMenu();
    keys.onNextPage();
    keys.onMenu();
    assert.equal(view.guide.scene, 1);

    for (let attempt = 0; attempt < 3; attempt++) {
      keys.onKeyPressed(up);
      mock.millis += 600;
      mock.oneShot();
      mock.millis += 2400;
      assert.equal(view.guide.active, true, `page ${targetPage} hold ${attempt} opens`);
      keys.onPreviousPage();
      keys.onKeyReleased(up);
      assert.equal(view.guide.active, true, 'release does not close the guide');
      assert.equal(view.guide.scene, 1, 'hold does not change the situation');
      assert.equal(view.page, targetPage);

      keys.onKeyPressed(up);
      mock.millis += 600;
      mock.oneShot();
      mock.millis += 2400;
      keys.onMenu();
      keys.onPreviousPage();
      keys.onKeyReleased(up);
      assert.equal(view.guide.active, false, `page ${targetPage} hold ${attempt} closes`);
      assert.equal(view.page, targetPage);
      if (targetPage !== 0) {
        assert.equal(targetPage === 1 ? view.windowIndex : view.forecastIndex, chosen);
      }
    }
    view.onHide();
  }
});

test('UP defers a short page action until release and handles incomplete hold callbacks', () => {
  const {mock, FieldlightApp, run} = boot();
  const [view, keys] = new FieldlightApp().getInitialView();
  const up = run('({getKey: () => WatchUi.KEY_UP})');
  const menu = run('({getKey: () => WatchUi.KEY_MENU})');
  view.onShow();

  keys.onKeyPressed(up);
  mock.millis += 200;
  keys.onPreviousPage();
  assert.equal(view.page, 0, 'an early page event can still become a hold');
  mock.millis += 700;
  mock.oneShot();
  assert.equal(view.guide.active, true);
  keys.onKeyReleased(up);
  keys.onMenu();
  keys.onPreviousPage();
  assert.equal(view.guide.active, true, 'late callbacks cannot reverse a completed hold');
  assert.equal(view.guide.scene, 0, 'late page events cannot shift the guide card');
  assert.equal(view.page, 0);

  keys.onKeyPressed(up);
  mock.millis += 3000;
  keys.onKeyReleased(up);
  assert.equal(view.guide.active, false, 'a release detects a hold even if the timer is delayed');
  assert.equal(view.page, 0);

  keys.onKeyPressed(up);
  mock.millis += 100;
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  assert.equal(view.page, 2, 'a tap still navigates after previous holds');
  assert.equal(view.guide.active, false);

  keys.onKeyPressed(up);
  mock.millis += 3000;
  mock.oneShot();
  keys.onKeyReleased(menu); // Exercise a MENU release in place of UP.
  assert.equal(view.guide.active, true);
  keys.onKeyPressed(up);
  mock.millis += 100;
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  assert.equal(view.page, 2, 'a guide tap leaves Weather underneath');
  assert.equal(view.guide.scene, 5, 'a new UP tap steps back one card after a MENU release');
  assert.equal(view.guide.active, true);

  keys.onKeyPressed(up);
  const delayed = mock.oneShot;
  view.onHide();
  mock.millis += 800;
  delayed();
  assert.equal(view.guide.active, true, 'a hidden view ignores its old hold timer');
});

test('UP recovers from a missing release and accepts native behaviors after key-up', () => {
  const {mock, FieldlightApp, run} = boot();
  const [view, keys] = new FieldlightApp().getInitialView();
  const up = run('({getKey: () => WatchUi.KEY_UP})');
  view.onShow();
  keys.onKeyPressed(up);
  mock.millis += 600;
  mock.oneShot();
  assert.equal(view.guide.active, true);

  // No release for the first hold. The next physical press still closes it.
  keys.onKeyPressed(up);
  mock.millis += 600;
  mock.oneShot();
  keys.onKeyReleased(up);
  assert.equal(view.guide.active, false);
  mock.millis += 50;
  keys.onMenu();
  keys.onPreviousPage();
  assert.equal(view.guide.active, false);
  assert.equal(view.page, 0);

  // No page callback yet. An early key-up alone cannot decide tap vs. MENU.
  keys.onKeyPressed(up);
  mock.millis += 500;
  keys.onKeyReleased(up);
  keys.onMenu();
  assert.equal(view.guide.active, true);
  assert.equal(view.page, 0);
  keys.onBack();

  for (const page of [2, 1]) {
    keys.onKeyPressed(up);
    mock.millis += 70;
    keys.onKeyReleased(up);
    keys.onPreviousPage();
    assert.equal(view.page, page, 'a quick tap with release first pages once');
  }
  keys.onKeyPressed(up);
  mock.millis += 80;
  keys.onPreviousPage();
  keys.onKeyReleased(up);
  keys.onPreviousPage();
  assert.equal(view.page, 0, 'a trailing page event cannot repeat a tap');
  mock.millis += 500;
  keys.onPreviousPage();
  assert.equal(view.page, 2, 'standalone previous-page gestures still work');
  view.onHide();
});

// A physical press may arrive with SELECT before release, after it, or both.
function tapStart(mock, keys, code = 18, duration = 70, order = 'both') {
  const start = {getKey: () => code};
  keys.onKeyPressed(start);
  mock.millis += duration;
  if (order === 'before' || order === 'both') keys.onSelect();
  keys.onKeyReleased(start);
  if (order === 'after' || order === 'both') keys.onSelect();
}

function finishSingle(mock) {
  assert.equal(mock.delay, 350);
  mock.millis += mock.delay;
  mock.singleStart();
}

test('double START keeps the guide card and ignores holds and duplicate SELECT callbacks', () => {
  for (const code of [4, 18]) {
    const {mock, FieldlightApp} = boot();
    const [view, keys] = new FieldlightApp().getInitialView();
    view.onShow();
    keys.onMenu();
    keys.onNextPage();
    tapStart(mock, keys, code, 700);
    assert.equal(view.camera.active, false);
    assert.equal(view.guide.panel, 0);
    assert.ok(mock.singleStart == null);
    tapStart(mock, keys, code);
    assert.equal(view.guide.panel, 0);
    finishSingle(mock);
    assert.equal(view.guide.panel, 1);
    tapStart(mock, keys, code, 60, 'after');
    const delayed = mock.singleStart;
    mock.millis += 180;
    tapStart(mock, keys, code, 80, 'before');
    assert.ok(view.camera.active);
    assert.equal(view.camera.unlocked, false);
    assert.equal(mock.singleStart, null);
    mock.millis += 400;
    delayed();
    keys.onNextPage();
    keys.onPreviousPage();
    keys.onMenu();
    assert.equal(view.guide.scene, 1);
    assert.equal(view.guide.panel, 1);
    assert.equal(view.camera.unlocked, true);
    tapStart(mock, keys, code, 700);
    assert.ok(view.camera.active);
    assert.equal(view.guide.panel, 1);
    tapStart(mock, keys, code);
    assert.equal(view.guide.panel, 2, 'single START is immediate in Camera Mode');
    keys.onBack();
    assert.equal(mock.rotation, null);
    assert.equal(mock.poll, null);
    assert.ok(view.guide.active);
    assert.equal(view.camera.active, false);
    assert.equal(view.guide.panel, 2);
    view.onHide();
  }
});

test('double START preserves GPS state, light window and forecast on each page', () => {
  for (const page of [0, 1, 2]) {
    const {mock, FieldlightApp, fix, run} = boot();
    mock.epoch = Date.parse('2026-12-12T16:35:00-08:00') / 1000;
    mock.position = fix(37.77, -122.42, mock.epoch);
    mock.hours = run('[1,2,3].map(i=>({forecastTime:new Time.Moment(mock.epoch+i*3600)}))');
    const [view, keys] = new FieldlightApp().getInitialView();
    view.onShow();
    for (let i = 0; i < page; i++) keys.onNextPage();
    for (let attempt = 0; attempt < 2; attempt++) {
      const {windowIndex, forecastIndex, seeking} = view;
      tapStart(mock, keys);
      assert.equal(view.seeking, seeking);
      mock.millis += 120;
      tapStart(mock, keys);
      assert.ok(view.camera.active);
      assert.equal(view.page, page);
      assert.equal(view.windowIndex, windowIndex);
      assert.equal(view.forecastIndex, forecastIndex);
      assert.equal(view.seeking, seeking);
      keys.onBack();
      tapStart(mock, keys);
      finishSingle(mock);
      if (page === 0) assert.equal(view.seeking != null, attempt === 0);
      if (page === 1) assert.equal(view.windowIndex, (windowIndex + 1) % 4);
      if (page === 2) assert.equal(view.forecastIndex, forecastIndex + 1);
    }
    view.onHide();
  }
});

test('START uses the gap before the second press, even with late timer delivery', () => {
  const {mock, FieldlightApp} = boot();
  const [view, keys] = new FieldlightApp().getInitialView();
  const start = {getKey: () => 18};
  view.onShow();
  keys.onMenu();
  tapStart(mock, keys);
  const delayed = mock.singleStart;
  mock.millis += 349;
  keys.onKeyPressed(start);
  mock.millis += 120;
  delayed();
  assert.equal(view.guide.panel, 0);
  keys.onKeyReleased(start);
  assert.ok(view.camera.active);
  keys.onBack();
  tapStart(mock, keys);
  const overdue = mock.singleStart;
  mock.millis += 351;
  tapStart(mock, keys);
  assert.equal(view.camera.active, false);
  assert.equal(view.guide.panel, 1, 'expired tap runs exactly once');
  overdue();
  assert.equal(view.guide.panel, 1);
  finishSingle(mock);
  assert.equal(view.guide.panel, 2);
});

test('a pending START is canceled on navigation, hide, or a second hold', () => {
  for (const action of ['next', 'previous', 'menu', 'back', 'hide', 'hold', 'up']) {
    const {mock, FieldlightApp} = boot();
    const [view, keys] = new FieldlightApp().getInitialView();
    view.onShow();
    keys.onMenu();
    tapStart(mock, keys);
    const delayed = mock.singleStart;
    mock.millis += 90;
    if (action === 'next') keys.onNextPage();
    if (action === 'previous') keys.onPreviousPage();
    if (action === 'menu') keys.onMenu();
    if (action === 'back') keys.onBack();
    if (action === 'hide') { view.onHide(); view.onShow(); }
    if (action === 'hold') tapStart(mock, keys, 18, 700);
    if (action === 'up') keys.onKeyPressed({getKey: () => 13});
    assert.equal(mock.singleStart, null, action);
    mock.millis += 700;
    delayed();
    assert.equal(view.camera.active, false);
    assert.equal(view.guide.panel, 0);
    assert.equal(mock.gps, null);
    if (action === 'up') {
      mock.oneShot();
      assert.equal(view.guide.active, false);
    }
    view.onHide();
  }
});

function pollWrist(mock, ticks = 1) {
  for (let i = 0; i < ticks; i++) {
    mock.millis += mock.pollMs;
    mock.poll();
  }
}

for (const size of [260,280]) {
  test(size + 'px Camera Mode rotates about center and persists only explicit locks', () => {
    const {mock, fix, FieldlightApp, run} = boot();
    mock.position = fix(37,-122,0);
    const [view, keys] = new FieldlightApp().getInitialView();
    const dc = display(size), face = display(size);
    mock.createBuffer = (w,h) => {
      assert.equal(w,size);
      assert.equal(h,size);
      return {getDc: () => face};
    };
    let rendered;
    dc.drawBitmap2 = (x,y,frame,{transform}) => {
      assert.deepEqual(Array.from(transform.moves.flat()), [size/2,size/2,-size/2,-size/2]);
      rendered = transform.angle;
    };
    view.onShow();
    assert.ok(mock.sensor);
    view.enterCamera();
    assert.equal(mock.sensor,null);
    view.onUpdate(dc);
    assert.equal(rendered,0);
    assert.equal(face.rows.at(-1),'Locked');
    keys.onNextPage();
    const send = mock.rotation;
    const sample = (x,y) => send({accelerometerData:run("(" + JSON.stringify({x,y}) + ")")});
    for (const degrees of [37,90,179,225,308,359]) {
      const rad = degrees*Math.PI/180;
      sample([-1000*Math.sin(rad)],[-1000*Math.cos(rad)]);
      pollWrist(mock, 10);
      view.onUpdate(dc);
      assert.ok(Math.abs(Math.cos(rendered-rad)-1)<1e-6);
    }
    assert.equal(face.rows.at(-1),'Unlocked');
    sample([18,-18],[999,999]);
    pollWrist(mock, 14);
    assert.equal(Math.abs(view.camera.angle),Math.PI);
    sample([-600],[-800]);
    pollWrist(mock, 12);
    view.onUpdate(dc);
    sample([30],[80]);
    send({accelerometerData:null});
    keys.onNextPage();
    assert.equal(mock.rotation,null);
    sample([-1000],[0]);
    const locked = Math.atan2(600,800);
    assert.equal(view.camera.angle,locked);
    keys.onNextPage();
    mock.rotation({accelerometerData:run('({x:[1000],y:[0]})')});
    view.onHide();
    assert.equal(mock.rotation,null);
    assert.equal(mock.poll,null);
    view.onShow();
    assert.equal(view.camera.angle,locked);
    keys.onBack();
    assert.ok(mock.sensor);
    keys.onNextPage();
    assert.equal(view.page,1);
    view.onHide();
    const [reopened] = new FieldlightApp().getInitialView();
    reopened.onShow();
    reopened.enterCamera();
    assert.equal(reopened.camera.angle,locked);
    assert.equal(reopened.camera.unlocked,false);
  });
}

for (const size of [260, 280]) {
  test(size + 'px starts at 10 Hz only while unlocked and saves the last visible frame', () => {
    const {mock, FieldlightApp, run} = boot();
    const [view, keys] = new FieldlightApp().getInitialView();
    const dc = display(size), face = display(size);
    mock.createBuffer = () => ({getDc: () => face});
    let visible;
    dc.drawBitmap2 = (x, y, frame, {transform}) => { visible = transform.angle; };
    view.onShow();
    const tick = mock.tick;
    keys.onMenu();
    view.enterCamera();
    view.onUpdate(dc);
    assert.equal(visible, 0);
    assert.ok(mock.poll == null);
    keys.onNextPage();
    assert.equal(mock.pollMs, 100);
    assert.equal(mock.tick, tick);
    const poll = mock.poll;
    let requests = 0;
    run('WatchUi').requestUpdate = () => { requests += 1; };
    mock.accel = [-1000, 0, 0];
    poll();
    view.onUpdate(dc);
    const first = visible;
    assert.ok(first > 0 && first < Math.PI / 2);
    // The second update comes directly from a timer tick, before any batch.
    poll();
    view.onUpdate(dc);
    assert.ok(visible > first && visible < Math.PI / 2);
    const locked = visible;
    assert.equal(requests, 2);
    mock.rotation({accelerometerData: run('({x:[1000],y:[0]})')});
    assert.equal(view.camera.angle, locked, 'late batch must not override polling');
    for (const reading of [null, [], [1], [40, 60, 997]]) {
      mock.accel = reading;
      poll();
      assert.equal(view.camera.angle, locked);
    }
    assert.equal(requests, 2, 'flat, missing and delayed samples need no redraw');
    mock.accel = [0, -1000, 0];
    poll();
    assert.notEqual(view.camera.angle, visible, 'a frame is pending');
    keys.onNextPage();
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    assert.equal(mock.cameraRadians, locked);
    poll();
    view.onUpdate(dc);
    assert.equal(visible, locked);
    assert.equal(mock.tick, tick);
    keys.onNextPage();
    mock.poll();
    view.onUpdate(dc);
    assert.ok(visible < locked);
    const late = mock.poll;
    view.onHide();
    assert.equal(mock.poll, null);
    late();
    assert.equal(view.camera.angle, locked);
    view.onShow();
    assert.equal(mock.poll, null);
    assert.equal(view.camera.unlocked, false);
  });
}

function cameraBeforeDraw(size) {
  const app = boot();
  const {mock, FieldlightApp, run} = app;
  mock.cameraRadians = 0.5;
  const [view, keys] = new FieldlightApp().getInitialView();
  const dc = display(size), face = display(size);
  mock.createBuffer = () => ({getDc: () => face});
  const frames = [];
  dc.drawBitmap2 = (x, y, frame, {transform}) => frames.push(transform.angle);
  const draw = () => { view.onUpdate(dc); return face.rows.at(-1); };
  const batch = (x, y) => run('(' + JSON.stringify({accelerometerData: {x, y}}) + ')');
  view.onShow();
  keys.onMenu();
  view.enterCamera();
  return {...app, view, keys, draw, batch, frames, face};
}

function unlockCamera(size = 260) {
  const camera = cameraBeforeDraw(size);
  camera.draw();
  camera.keys.onNextPage();
  camera.draw();
  return camera;
}

for (const size of [260, 280]) {
  for (const path of ['direct', 'batch']) {
    test(size + 'px ' + path + ' keeps text upright through all four poses without snapping', () => {
      const {mock, batch, draw, frames, view} = unlockCamera(size);
      // Raw poses with the 12, 3, 6 and 9 o'clock edges uppermost.
      for (const [x, y, degrees] of [[0,-1000,0], [-1000,0,90], [0,1000,180], [1000,0,270]]) {
        let last = frames.at(-1);
        if (path === 'direct') mock.accel = [x,y,0];
        else mock.rotation(batch([x],[y]));
        assert.equal(view.camera.angle, last, 'only the timer advances a frame');
        const target = degrees * Math.PI / 180;
        for (let i = 0; i < 10; i++) {
          pollWrist(mock);
          draw();
          const frame = frames.at(-1);
          const step = Math.atan2(Math.sin(frame-last), Math.cos(frame-last));
          assert.ok(Math.abs(step) <= Math.PI / 10 + 1e-6, 'at most 18° per tick');
          assert.ok(degrees === 0 ? step <= 0 : step >= 0, 'follow the short arc');
          last = frame;
        }
        assert.ok(Math.cos(last - target) > 0.999999, 'settle at ' + degrees + '°');
      }
      view.onHide();
    });
  }
}

test('a new batch redirects the turn and DOWN locks only the visible frame', () => {
  const {mock, keys, view, batch, draw, frames} = unlockCamera();
  mock.rotation(batch([-1000],[0]));
  pollWrist(mock);
  draw();
  const visible = frames.at(-1);
  assert.ok(visible > 0.5 && visible < Math.PI/2);
  mock.rotation(batch([1000],[0]));
  pollWrist(mock);
  assert.ok(view.camera.angle < visible);
  keys.onNextPage();
  assert.equal(mock.cameraRadians, visible);
  keys.onNextPage();
  pollWrist(mock);
  assert.equal(view.camera.angle, visible, 'no remaining motion after re-unlock');
  view.onHide();
});

test('a flat batch holds a partial turn until a fresh pose arrives', () => {
  const {mock, batch, view} = unlockCamera();
  mock.accel = [0,-1000,0];
  while (mock.millis < 1000) pollWrist(mock);
  mock.rotation(batch([-1000],[0]));
  pollWrist(mock, 2);
  const partial = view.camera.angle;
  assert.ok(partial > 0 && partial < Math.PI / 2);
  mock.rotation(batch([5],[2]));
  pollWrist(mock, 3);
  assert.equal(view.camera.angle, partial, 'hold still despite cached direct data');
  mock.accel = [1000,0,0];
  pollWrist(mock);
  assert.ok(view.camera.angle < partial, 'fresh direct reading takes over');
  view.onHide();
});

test('stalled direct readings yield to wrist batches and cannot reverse the turn', () => {
  for (const reading of [[0,-1000,0], [0,0,0], [10,20,990], null]) {
    const {mock, view, keys, batch, draw, frames} = unlockCamera();
    mock.accel = reading;
    // Freshness depends on elapsed time across changes in poll frequency.
    while (mock.millis < 1000) pollWrist(mock);
    mock.rotation(batch([-1000,-1000],[0,0]));
    pollWrist(mock, 10);
    draw();
    assert.equal(frames.at(-1), Math.PI / 2);
    pollWrist(mock, 5);
    assert.equal(view.camera.angle, Math.PI / 2);
    mock.accel = [0,1000,0];
    mock.millis += 100;
    mock.poll();
    const fresh = view.camera.angle;
    assert.ok(fresh > Math.PI / 2 && fresh < Math.PI);
    mock.rotation(batch([1000],[0]));
    mock.accel = null;
    pollWrist(mock);
    assert.equal(view.camera.angle, fresh, 'an old batch cannot override fresh input');
    keys.onBack();
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
  }
});

test('unusable readings and malformed batches do not rotate or suppress the next valid batch', () => {
  const {mock, view, batch, draw, frames} = unlockCamera();
  for (const a of [null, [], [0], [null, 1], [0, 0, 0]]) {
    mock.accel = a;
    mock.poll();
  }
  for (const data of [null, {accelerometerData:null}, batch([],[]), batch(null,[]),
      batch([200],null), batch([500,500],[0]), batch([null],[400]), batch([10],[20])]) {
    mock.rotation(data);
    pollWrist(mock);
    assert.equal(view.camera.angle, 0.5);
  }
  mock.rotation(batch([0],[-1000]));
  pollWrist(mock, 10);
  draw();
  assert.ok(Math.abs(frames.at(-1)) < 1e-6);
  view.onHide();
});

for (const size of [260, 280]) {
  test(size + 'px bounds unlock to 15 seconds even during movement and restores the saved angle', () => {
    const {mock, view, keys, batch, draw, frames} = unlockCamera(size);
    const latePoll = mock.poll, lateBatch = mock.rotation;
    assert.equal(draw(), 'Unlocked');
    mock.accel = [1000,0,0];
    mock.millis = 14999;
    mock.poll();
    draw();
    assert.notEqual(frames.at(-1), 0.5);
    mock.millis += 1;
    mock.poll();
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    assert.equal(mock.cameraRadians, 0.5);
    assert.equal(view.camera.active, true);
    assert.equal(view.camera.unlocked, false);
    assert.equal(draw(), 'Timed out');
    assert.equal(frames.at(-1), 0.5);
    keys.onNextPage();
    assert.equal(draw(), 'Unlocked');
    lateBatch(batch([-1000],[0]));
    latePoll();
    assert.equal(view.camera.angle, 0.5, 'callbacks belong only to their original unlock');
    mock.millis += 100;
    mock.poll();
    draw();
    keys.onNextPage();
    const saved = mock.cameraRadians;
    assert.notEqual(saved, 0.5);
    mock.millis += 30000;
    mock.tick();
    assert.equal(draw(), 'Locked');
    assert.equal(mock.cameraRadians, saved);
    keys.onBack();
    assert.ok(view.guide.active);
    assert.equal(view.camera.active, false);
    view.onHide();
  });
}

test('a late batch, the regular view timer or DOWN can enforce expiry without a poll', () => {
  for (const event of ['batch', 'tick', 'down']) {
    const {mock, keys, batch, draw, frames, view} = unlockCamera();
    mock.rotation(batch([1000],[0]));
    pollWrist(mock);
    draw();
    assert.notEqual(frames.at(-1), 0.5);
    mock.millis += 16000;
    if (event === 'batch') mock.rotation(batch([0],[1000]));
    if (event === 'tick') mock.tick();
    if (event === 'down') keys.onNextPage();
    assert.equal(draw(), 'Timed out', event);
    assert.equal(frames.at(-1), 0.5);
    assert.equal(mock.cameraRadians, 0.5);
    assert.equal(mock.rotation, null);
    assert.equal(mock.poll, null);
    view.onHide();
  }
});

test('sensor startup errors leave no running timer or owned listener and allow retry', () => {
  for (const failure of ['register', 'timer']) {
    const {mock, run, keys, draw, view} = unlockCamera();
    keys.onNextPage();
    const sensor = run('Sensor');
    const register = sensor.registerSensorDataListener;
    const fail = () => { throw new Error('simulated startup failure'); };
    const other = () => {};
    if (failure === 'register') {
      mock.rotation = other;
      sensor.registerSensorDataListener = fail;
    } else mock.schedulePoll = fail;
    keys.onNextPage();
    assert.equal(draw(), 'No sensor');
    assert.equal(view.camera.unlocked, false);
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, failure === 'register' ? other : null);
    sensor.registerSensorDataListener = register;
    mock.schedulePoll = null;
    keys.onNextPage();
    assert.equal(draw(), 'Unlocked');
    view.onHide();
  }
});

test('a failed direct read falls back to batches without retrying every frame', () => {
  const {mock, run, batch, draw, frames, view} = unlockCamera();
  let calls = 0;
  run('Sensor').getInfo = () => { calls++; throw new Error('no direct reading'); };
  mock.poll();
  mock.poll();
  assert.equal(calls, 1);
  mock.rotation(batch([-1000],[0]));
  pollWrist(mock, 10);
  draw();
  assert.equal(frames.at(-1), Math.PI / 2);
  assert.equal(calls, 1);
  mock.millis += 15000;
  mock.poll();
  assert.equal(draw(), 'Timed out');
  assert.equal(mock.rotation, null);
  view.onHide();
});

test('adaptive tracking uses one timer and returns to idle after direct or batched movement', () => {
  for (const path of ['direct', 'batch']) {
    const {mock, view, keys, batch, draw, frames} = unlockCamera();
    const delays = [];
    let active = false;
    mock.schedulePoll = (callback, ms) => {
      assert.equal(active, false, 'the previous timer must be stopped first');
      active = true;
      delays.push(ms);
      return () => { active = false; };
    };
    assert.equal(mock.pollMs, 100);
    pollWrist(mock, 3);
    assert.deepEqual(delays, []);
    if (path === 'direct') mock.accel = [-1000, 0, 0];
    else mock.rotation(batch([-1000], [0]));
    pollWrist(mock);
    assert.equal(mock.pollMs, 50);
    pollWrist(mock, 10);
    draw();
    assert.equal(frames.at(-1), Math.PI / 2);
    assert.equal(mock.pollMs, 100);
    assert.deepEqual(delays, [50, 100]);
    mock.accel = [0, -1000, 0];
    pollWrist(mock);
    assert.equal(mock.pollMs, 50);
    keys.onBack();
    assert.equal(mock.poll, null);
    assert.equal(active, false);
    assert.equal(view.camera.session, null);
  }
});

test('a failed fast timer falls back once per unlock and a failed restart releases sensors', () => {
  for (const failBoth of [false, true]) {
    const {mock, view, draw, keys} = unlockCamera();
    const delays = [];
    mock.schedulePoll = (callback, ms) => {
      delays.push(ms);
      if (ms === 50 || failBoth) throw new Error('timer unsupported');
    };
    mock.accel = [-1000, 0, 0];
    pollWrist(mock);
    assert.deepEqual(delays, [50, 100]);
    if (failBoth) {
      assert.equal(draw(), 'No sensor');
      assert.equal(mock.poll, null);
      assert.equal(mock.rotation, null);
      assert.equal(view.camera.angle, 0.5);
      mock.schedulePoll = null;
      keys.onNextPage();
      assert.equal(draw(), 'Unlocked');
    } else {
      pollWrist(mock, 10);
      assert.equal(view.camera.angle, Math.PI / 2);
      assert.deepEqual(delays, [50, 100]);
      assert.equal(mock.pollMs, 100);
    }
    view.onHide();
  }
});

test('physical DOWN toggles on press, ignoring repeats and page events around release', () => {
  const {keys, mock, view, draw, frames} = unlockCamera();
  const down = {getKey: () => 8};
  mock.accel = [-1000, 0, 0];
  pollWrist(mock);
  draw();
  const visible = frames.at(-1);
  pollWrist(mock);
  assert.notEqual(view.camera.angle, visible);
  for (const expected of ['Locked', 'Unlocked', 'Locked']) {
    assert.equal(keys.onKeyPressed(down), true);
    assert.equal(draw(), expected);
    assert.equal(mock.cameraRadians, visible);
    keys.onKeyPressed(down);
    keys.onNextPage();
    mock.millis += 60;
    keys.onKeyReleased(down);
    keys.onNextPage();
    assert.equal(draw(), expected);
    assert.equal(view.guide.scene, 0);
  }
  mock.millis += 300;
  keys.onNextPage();
  assert.equal(draw(), 'Unlocked', 'standalone page actions still toggle');
  keys.onBack();
  keys.onKeyPressed(down);
  keys.onKeyReleased(down);
  keys.onNextPage();
  assert.equal(view.guide.scene, 1, 'ordinary DOWN advances exactly once');
  view.onHide();
});

test('returning to idle between ticks still checks the original unlock deadline', () => {
  const {mock, draw, view} = unlockCamera();
  mock.accel = [-1000, 0, 0];
  pollWrist(mock);
  mock.accel = null;
  pollWrist(mock);
  assert.equal(mock.millis, 150);
  assert.equal(mock.pollMs, 100);
  pollWrist(mock, 148);
  assert.equal(mock.millis, 14950);
  assert.equal(draw(), 'Unlocked');
  pollWrist(mock);
  assert.equal(mock.millis, 15000);
  assert.equal(draw(), 'Timed out');
  assert.equal(mock.poll, null);
  view.onHide();
});

test('physical DOWN at expiry cannot relock or start another session on release', () => {
  const {keys, mock, view, draw} = unlockCamera();
  const down = {getKey: () => 8};
  mock.millis = 15000;
  keys.onKeyPressed(down);
  assert.equal(draw(), 'Timed out');
  keys.onKeyReleased(down);
  keys.onNextPage();
  assert.equal(mock.poll, null);
  keys.onKeyPressed(down);
  assert.equal(draw(), 'Unlocked');
  view.onHide();
  view.onShow();
  keys.onKeyPressed(down);
  assert.equal(draw(), 'Unlocked', 'hiding clears an interrupted press');
  keys.onKeyReleased(down);
  view.onHide();
});

for (const size of [260, 280]) {
  test(size + 'px reuses guide pixels across rotations and redraws changed content', () => {
    const {mock, view, keys, draw, face, frames, FieldScreen} = unlockCamera(size);
    const render = FieldScreen.draw;
    let paints = 0;
    FieldScreen.draw = (...args) => { paints++; render(...args); };
    mock.accel = [-1000, 0, 0];
    const before = frames.at(-1);
    for (let i = 0; i < 5; i++) {
      pollWrist(mock);
      assert.equal(draw(), 'Unlocked');
    }
    assert.notEqual(frames.at(-1), before);
    mock.tick();
    draw();
    assert.equal(paints, 0, 'unchanged guide and angle-only frames reuse the bitmap');
    keys.onSelect();
    draw();
    assert.equal(paints, 1);
    assert.ok(face.rows.includes('LIGHT CHECK'));
    mock.evicted = true;
    draw();
    mock.evicted = false;
    assert.equal(paints, 2, 'restore a recycled bitmap');
    draw();
    assert.equal(paints, 2);
    const buffer = view.camera.buffer;
    keys.onNextPage();
    assert.equal(draw(), 'Locked');
    assert.equal(view.camera.buffer, buffer, 'locking reuses the same allocation');
    assert.equal(paints, 3);
    keys.onNextPage();
    assert.equal(draw(), 'Unlocked');
    assert.equal(paints, 4);
    mock.millis = 16000;
    mock.poll();
    assert.equal(draw(), 'Timed out');
    assert.equal(paints, 5);
    keys.onBack();
    assert.equal(view.camera.buffer, null);
    view.onHide();
  });
}

test('cached pages refresh after GPS, time, START and an intervening size change', () => {
  const {mock, FieldlightApp, fix} = boot();
  const [view, keys] = new FieldlightApp().getInitialView();
  let face, allocations = 0;
  mock.createBuffer = size => {
    face = display(size);
    allocations++;
    return {getDc: () => face};
  };
  function lines(size = 260) {
    const dc = display(size);
    dc.drawBitmap2 = () => {};
    view.onUpdate(dc);
    return face.rows.join('|');
  }
  mock.epoch = Date.parse('2026-12-12T16:35:00Z') / 1000;
  view.onShow();
  view.enterCamera();
  assert.match(lines(), /Location needed/);
  keys.onSelect();
  assert.match(lines(), /Finding GPS/);
  mock.gps(fix(37.77, -122.42, mock.epoch));
  assert.match(lines(), /GPS now/);
  mock.epoch += 120;
  mock.tick();
  assert.match(lines(), /GPS 2m ago/);
  assert.equal(allocations, 1);
  assert.match(lines(280), /GPS 2m ago/);
  assert.equal(allocations, 2);
  view.onHide();
  assert.equal(view.camera.buffer, null);
});

for (const size of [260, 280]) {
  test(size + 'px repeated wrist turns and physical locks reuse pixels and release each session', () => {
    const {mock, keys, view, draw, frames, batch, FieldScreen} = unlockCamera(size);
    const down = {getKey: () => 8};
    const buffer = view.camera.buffer;
    const originalDraw = FieldScreen.draw;
    let paints = 0;
    FieldScreen.draw = (...args) => { paints++; originalDraw(...args); };
    for (const [x, y, target] of [[-1000, 0, Math.PI / 2],
      [0, 1000, Math.PI], [1000, 0, -Math.PI / 2]]) {
      const beforeMotion = paints;
      const startedTurn = mock.millis;
      mock.accel = [x, y, 0];
      let polls = 0;
      while (Math.cos(frames.at(-1) - target) < 0.999999 && polls < 12) {
        pollWrist(mock);
        draw();
        polls++;
      }
      assert.ok(polls > 0 && polls <= 12, 'the turn settles within twelve polls');
      assert.ok(mock.millis - startedTurn <= 500, 'the turn settles within 500 simulated ms');
      assert.ok(Math.cos(frames.at(-1) - target) >= 0.999999);
      assert.equal(paints, beforeMotion, 'motion transforms cached pixels');
      assert.equal(view.camera.buffer, buffer, 'motion keeps one allocation');
      const visible = frames.at(-1);
      const oldPoll = mock.poll, oldBatch = mock.rotation;
      keys.onKeyPressed(down);
      assert.equal(draw(), 'Locked');
      assert.equal(paints, beforeMotion + 1, 'the lock status repaints');
      assert.equal(mock.cameraRadians, visible);
      assert.equal(mock.poll, null);
      assert.equal(mock.rotation, null);
      keys.onKeyPressed(down);
      assert.equal(draw(), 'Locked', 'a held button cannot start another unlock');
      keys.onKeyReleased(down);
      keys.onKeyPressed(down);
      assert.equal(draw(), 'Unlocked');
      assert.equal(paints, beforeMotion + 2, 'the unlock status repaints');
      keys.onKeyReleased(down);
      mock.accel = [0, -1000, 0];
      oldBatch(batch([0], [-1000]));
      oldPoll();
      assert.equal(view.camera.angle, visible, 'old callbacks cannot steer the new session');
      assert.ok(mock.poll);
      assert.ok(mock.rotation);
    }
    const saved = mock.cameraRadians;
    mock.millis = view.camera.session.started + 15000;
    mock.poll();
    assert.equal(draw(), 'Timed out');
    assert.equal(mock.cameraRadians, saved);
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    assert.equal(view.camera.session, null);
    view.onHide();
    assert.equal(view.camera.buffer, null);
  });

  test(size + 'px recovers after a timer restart failure without keeping sensor callbacks', () => {
    const {mock, keys, view, draw, frames} = unlockCamera(size);
    const down = {getKey: () => 8};
    const saved = frames.at(-1);
    mock.schedulePoll = () => { throw new Error('timer unavailable'); };
    mock.accel = [-1000, 0, 0];
    pollWrist(mock);
    assert.equal(draw(), 'No sensor');
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    assert.equal(view.camera.session, null);
    assert.equal(mock.cameraRadians, 0.5);
    assert.equal(frames.at(-1), saved);
    mock.schedulePoll = null;
    keys.onKeyPressed(down);
    assert.equal(draw(), 'Unlocked');
    keys.onKeyReleased(down);
    pollWrist(mock, 10);
    draw();
    assert.ok(Math.cos(frames.at(-1) - Math.PI / 2) > 0.999999);
    keys.onKeyPressed(down);
    assert.equal(draw(), 'Locked');
    assert.equal(mock.cameraRadians, frames.at(-1));
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    keys.onKeyReleased(down);
    view.onHide();
  });
}

// Require the fault to occur, but allow future watch code to handle it internally.
// An unrelated exception must still fail the test.
function injectFault(t, api, method, description, action) {
  const original = api[method];
  const fault = new Error(description);
  let triggered = false;
  api[method] = () => { triggered = true; throw fault; };
  try {
    action();
  } catch (error) {
    if (error !== fault) throw error;
    t.diagnostic(description + ' reached the caller.');
  } finally {
    api[method] = original;
  }
  assert.ok(triggered, description);
}

for (const size of [260, 280]) {
  test(size + 'px redraws after bitmap allocation and restore failures clear', t => {
    const {mock, run, view, keys, draw, frames} = cameraBeforeDraw(size);
    injectFault(t, run('Graphics'), 'createBufferedBitmap', 'Bitmap allocation failure', draw);
    assert.equal(mock.cameraRadians, 0.5);
    assert.equal(draw(), 'Locked');
    assert.equal(frames.at(-1), 0.5);

    keys.onNextPage();
    injectFault(t, view.camera.buffer, 'get', 'Cached bitmap restore failure', draw);
    if (mock.poll && mock.rotation) t.diagnostic('Tracking continued after the failed draw.');
    assert.equal(draw(), 'Unlocked');
    keys.onBack();
    assert.equal(view.camera.buffer, null);
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    view.onHide();
  });

  test(size + 'px keeps the durable angle after a failed lock save', t => {
    const {mock, run, view, keys, draw, frames} = unlockCamera(size);
    const down = {getKey: () => 8};
    mock.accel = [-1000, 0, 0];
    pollWrist(mock);
    draw();
    assert.notEqual(frames.at(-1), 0.5);
    injectFault(t, run('Storage'), 'setValue', 'Angle save failure', () => keys.onKeyPressed(down));
    keys.onKeyReleased(down);
    if (view.camera.saved !== mock.cameraRadians) {
      t.diagnostic('The in-memory lock differs from the stored angle until reentry.');
    }
    assert.equal(mock.cameraRadians, 0.5, 'the durable value remains unchanged');
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    keys.onBack();
    view.enterCamera();
    assert.equal(draw(), 'Locked');
    assert.equal(frames.at(-1), 0.5, 'reentry reads the previous durable angle');
    view.onHide();
    assert.equal(view.camera.buffer, null);
  });

  test(size + 'px expires missing direct and batch readings, then accepts a fresh retry', t => {
    const {mock, batch, view, keys, draw, frames} = unlockCamera(size);
    const latePoll = mock.poll, lateBatch = mock.rotation;
    mock.accel = null;
    lateBatch(batch([], []));
    pollWrist(mock, 100);
    assert.equal(mock.millis, 10000);
    assert.equal(draw(), 'Unlocked');
    mock.millis = 14999;
    latePoll();
    assert.equal(draw(), 'Unlocked');
    assert.equal(frames.at(-1), 0.5);
    assert.equal(mock.cameraRadians, 0.5);
    mock.millis = 15000;
    latePoll();
    assert.equal(draw(), 'Timed out');
    t.diagnostic('No reading leaves Unlocked visible until the 15-second deadline.');
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    assert.equal(view.camera.session, null);
    keys.onNextPage();
    assert.equal(draw(), 'Unlocked');
    lateBatch(batch([-1000], [0]));
    latePoll();
    assert.equal(view.camera.angle, 0.5, 'callbacks from the expired session stay inert');
    mock.rotation(batch([-1000], [0]));
    pollWrist(mock, 10);
    draw();
    assert.ok(Math.cos(frames.at(-1) - Math.PI / 2) > 0.999999);
    keys.onBack();
    assert.equal(mock.cameraRadians, 0.5, 'a retried but unconfirmed angle is discarded');
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    view.onHide();
  });

  test(size + 'px dropped DOWN release cannot save at expiry and recovers after release', t => {
    const {mock, view, keys, draw, frames} = unlockCamera(size);
    const down = {getKey: () => 8};
    keys.onKeyPressed(down);
    keys.onKeyReleased(down);
    keys.onKeyPressed(down); // Lose this release while turning the wrist.
    mock.accel = [-1000, 0, 0];
    pollWrist(mock);
    assert.equal(draw(), 'Unlocked');
    assert.notEqual(frames.at(-1), 0.5);
    mock.millis = view.camera.session.started + 15000;
    mock.poll();
    assert.equal(draw(), 'Timed out');
    assert.equal(frames.at(-1), 0.5);
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    keys.onKeyPressed(down);
    keys.onKeyReleased(down);
    assert.equal(mock.cameraRadians, 0.5, 'a held press cannot lock an expired angle');
    if (!view.camera.unlocked) {
      t.diagnostic('The first DOWN after a dropped release was ignored.');
      keys.onKeyPressed(down);
      keys.onKeyReleased(down);
    }
    assert.equal(draw(), 'Unlocked');
    keys.onBack();
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    assert.equal(mock.cameraRadians, 0.5);
    view.onHide();
  });
}
