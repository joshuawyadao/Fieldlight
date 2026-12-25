// Simulated work, independent of machine speed. Exclude the initial locked draw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createContext, runInContext } from 'node:vm';
import { application } from './host.mjs';

const source = application();
const down = {getKey: () => 8};
const rad = Math.PI / 180;
const epoch = 1797091200;
const pose = degrees => [-Math.round(Math.sin(degrees * rad) * 1000),
  -Math.round(Math.cos(degrees * rad) * 1000), 0];

function boot(size, guide = true) {
  const context = createContext({});
  const run = script => runInContext(script, context);
  run(source);
  const {mock, FieldlightApp, FieldScreen, WatchUi, Sensor, Storage, fix} =
    run('({mock, FieldlightApp, FieldScreen, WatchUi, Sensor, Storage, fix})');
  mock.epoch = epoch;
  mock.position = fix(37, -122, epoch);
  let pending = false, visible = 0;
  const counts = {polls: 0, reads: 0, batches: 0, frames: 0, paints: 0, buffers: 0, writes: 0};
  function count(api, method, name) {
    const original = api[method];
    api[method] = (...args) => {
      counts[name]++;
      return original(...args);
    };
  }
  count(FieldScreen, 'draw', 'paints');
  count(Sensor, 'getInfo', 'reads');
  count(Storage, 'setValue', 'writes');
  WatchUi.requestUpdate = () => { pending = true; };
  const dc = {
    getWidth: () => size, getFontHeight: n => n * 1.15,
    getTextWidthInPixels: (label, n) => label.length * n * 0.58,
    clear() {}, setColor() {}, setPenWidth() {}, drawLine() {}, fillCircle() {}, drawText() {},
    drawBitmap2(x, y, frame, {transform}) {
      visible = transform.angle / rad;
      counts.frames++;
    }
  };
  mock.createBuffer = () => {
    counts.buffers++;
    return {getDc: () => dc};
  };
  const [view, keys] = new FieldlightApp().getInitialView();
  function draw() {
    if (pending) view.onUpdate(dc);
    pending = false;
  }
  function press() {
    keys.onKeyPressed(down);
    keys.onKeyReleased(down);
    draw();
  }
  function batch(samples) {
    counts.batches++;
    const data = {x: samples.map(p => p[0]), y: samples.map(p => p[1])};
    // The host adapter installs Monkey C array methods only inside its VM.
    mock.rotation(run('({accelerometerData:' + JSON.stringify(data) + '})'));
  }
  function poll() {
    counts.polls++;
    mock.poll();
  }
  view.onShow();
  if (guide) keys.onMenu();
  view.enterCamera();
  draw();
  assert.equal(mock.sensor, null);
  assert.equal(counts.buffers, 1);
  for (const key in counts) counts[key] = 0;
  return {view, keys, draw, press, batch, poll, mock, counts, angle: () => visible};
}

function simulate(size, kind, start = 1000) {
  const {mock, view, draw, counts, press, poll, batch, angle} = boot(size, kind !== 'Light turn');
  function motion(ms) {
    if (kind === 'continuous') return ms * 0.09;
    if (['still', 'locked', 'no samples'].includes(kind)) return 0;
    return 90 * Math.max(0, Math.min(1, (ms - start) / 500));
  }
  if (kind === 'slow timer') {
    mock.schedulePoll = (_, ms) => { if (ms === 50) throw Error('50 ms timer unavailable'); };
  }
  if (kind !== 'locked') press();
  let next = mock.poll ? mock.pollMs : Infinity;
  let first = null, settled = null, active = 0, peak = 0;
  // Direct samples refresh every 100 ms. Deliver each second of 25 Hz samples
  // after the coincident poll, then coalesce pending redraws into one frame.
  for (let ms = 10; ms <= 15000; ms += 10) {
    mock.millis = ms;
    mock.epoch = epoch + Math.floor(ms / 1000);
    if (mock.rotation) active += 10;
    const reading = kind === 'stale direct' ? 0 : motion(100 * Math.floor(ms / 100));
    mock.accel = kind === 'no samples' ? null : pose(reading);
    if (ms === next) {
      poll();
      next = mock.poll ? ms + mock.pollMs : Infinity;
    }
    if (ms % 1000 === 0 && mock.rotation && kind !== 'no samples') {
      batch(Array.from({length: 25}, (_, i) => pose(motion(ms - 960 + i * 40))));
    }
    if (ms % 5000 === 0) mock.tick();
    if (kind === 'early lock' && ms === 2000) {
      press();
      next = Infinity;
    }
    draw();
    peak = Math.max(peak, Math.abs(angle()));
    if (ms >= start && first === null && Math.abs(angle()) > 0.01) first = ms - start;
    if (ms >= start + 500 && ms < 15000) {
      if (Math.abs(angle() - 90) >= 0.1) settled = null;
      else if (settled === null) settled = ms - start - 500;
    }
  }
  const status = view.camera.status();
  assert.equal(status, ['locked', 'early lock'].includes(kind) ? 'Locked' : 'Timed out', kind);
  assert.equal(mock.poll ?? null, null);
  assert.equal(mock.rotation ?? null, null);
  assert.equal(counts.buffers, 0, kind + ' replaced its bitmap');
  if (kind === 'early lock') {
    assert.ok(Math.abs(angle() - 90) < 0.1);
    assert.equal(mock.cameraRadians, view.camera.drawnAngle);
  } else {
    assert.equal(angle(), 0, kind + ' failed to restore the initial lock');
    assert.equal(counts.writes, 0, kind + ' saved an unconfirmed angle');
  }
  view.onHide();
  assert.equal(view.camera.buffer, null);
  return {active, ...counts, first, settled, peak, status};
}

function stress(size) {
  const {view, keys, mock, draw, press, poll, counts} = boot(size);
  for (let i = 0; i < 100; i++) {
    const previous = view.camera.buffer;
    press();
    const old = mock.poll;
    mock.accel = pose(i % 2 ? 0 : 90);
    for (let j = 0; j < 10; j++) {
      mock.millis += mock.pollMs;
      poll();
      draw();
    }
    press();
    assert.equal(view.camera.buffer, previous);
    assert.equal(mock.poll, null);
    assert.equal(mock.rotation, null);
    const saved = mock.cameraRadians;
    assert.equal(saved, view.camera.drawnAngle);
    old();
    assert.equal(view.camera.angle, saved);
    if (i % 10 === 9) {
      keys.onBack();
      assert.equal(view.camera.buffer, null);
      view.enterCamera();
      draw();
    }
  }
  view.onHide();
  assert.equal(mock.tick, null);
  assert.equal(view.camera.buffer, null);
  return counts;
}

// Per-scenario ceilings for polls and bitmap draws, with headroom over
// the recorded workload. Check visible results as well as upper bounds.
const workloads = [
  ['locked', 0, 5], ['still', 160, 5], ['one turn', 170, 25],
  ['early lock', 35, 30], ['continuous', 310, 320],
  ['slow timer', 160, 22], ['stale direct', 170, 22],
  ['no samples', 160, 5], ['Light turn', 170, 25]
];
const moving = new Set(['one turn', 'early lock', 'continuous', 'slow timer', 'stale direct', 'Light turn']);

for (const size of [260, 280]) {
  test(`${size}px 15-second workload limits and outcomes`, t => {
    for (const [kind, maxPolls, maxFrames] of workloads) {
      const result = simulate(size, kind);
      assert.ok(result.polls <= maxPolls, `${kind} polls ${result.polls} > ${maxPolls}`);
      assert.ok(result.frames <= maxFrames, `${kind} frames ${result.frames} > ${maxFrames}`);
      assert.ok(result.frames >= (moving.has(kind) ? 8 : 3), `${kind} did not render its expected updates`);
      assert.ok(result.paints <= (kind === 'Light turn' ? 4 : 2), `${kind} repainted pages`);
      if (kind === 'locked') {
        assert.equal(result.active, 0);
        assert.equal(result.reads, 0);
        assert.equal(result.paints, 0);
      } else if (kind === 'early lock') {
        assert.equal(result.active, 2000);
        assert.ok(result.polls >= 20);
        assert.equal(result.writes, 1);
      } else {
        assert.equal(result.active, 15000, `${kind} listener lifetime`);
        assert.ok(result.polls >= 140, `${kind} stopped monitoring early`);
      }
      if (['one turn', 'early lock', 'slow timer', 'stale direct', 'Light turn'].includes(kind)) {
        assert.ok(result.peak > 89.9, `${kind} never reached the target angle`);
        assert.ok(result.first !== null && result.settled !== null, `${kind} lacks motion timing`);
      }
      if (kind === 'continuous') assert.ok(result.peak > 100, 'continuous wrist motion was ignored');
      if (kind === 'no samples') {
        assert.equal(result.batches, 0);
        assert.equal(result.peak, 0);
      }
      t.diagnostic(`${kind}: ${result.polls} polls, ${result.frames} frames, ${result.paints} page paints, ${result.active} ms tracking, ${result.status}`);
    }
  });

  test(`${size}px motion onset and settling across 20 timer phases`, t => {
    for (const [kind, firstLimit, settledLimit] of [
      ['one turn', 150, 250], ['slow timer', 150, 450], ['stale direct', 1200, 1350]
    ]) {
      const rows = Array.from({length: 20}, (_, i) => simulate(size, kind, 1000 + 50*i));
      const first = rows.map(row => row.first);
      const settled = rows.map(row => row.settled);
      assert.ok(first.every(value => Number.isFinite(value) && value >= 0 && value <= firstLimit),
        `${kind} first response ${Math.max(...first)} ms`);
      assert.ok(settled.every(value => Number.isFinite(value) && value >= 0 && value <= settledLimit),
        `${kind} settled ${Math.max(...settled)} ms after motion`);
      assert.ok(rows.every(row => row.peak > 89.9), `${kind} missed target`);
      t.diagnostic(`${kind}: first ${Math.min(...first)}–${Math.max(...first)} ms, settled ${Math.min(...settled)}–${Math.max(...settled)} ms after turn`);
    }
  });

  test(`${size}px 100 lock cycles reuse and release the bitmap and sensor callbacks`, t => {
    const result = stress(size);
    assert.equal(result.writes, 100, 'every lock persists the visible angle');
    assert.ok(result.frames >= 1000 && result.frames <= 1100, 'draw count per cycle changed');
    assert.equal(result.buffers, 10, 'only re-entry replaces the retained bitmap');
    assert.ok(result.paints <= 220, 'underlying page paint grew');
    t.diagnostic(`100 cycles: ${result.polls} polls, ${result.frames} frames, ${result.paints} page paints, ${result.buffers} replacement bitmaps, ${result.writes} saves`);
  });
}
