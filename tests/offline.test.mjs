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

test('execute native solar and weather cases against the host adapter', () => {
  for (const [name, ok] of boot().run(cases())) { assert.equal(ok, true, name); }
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
      const next = Solar.nextEvent(pm[0], tomorrow.slice(0, 0).concat([am, pm], tomorrow));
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
  assert.equal(FieldScreen.date(next), '12/13');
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
