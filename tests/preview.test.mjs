import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

function generate() {
  const folder = mkdtempSync(join(tmpdir(), 'Fieldlight preview '));
  try {
    const path = join(folder, 'preview.html');
    execFileSync(process.execPath, [fileURLToPath(new URL('../tools/preview.mjs', import.meta.url)), path]);
    return readFileSync(path, 'utf8');
  } finally {
    rmSync(folder, {recursive: true, force: true});
  }
}

const html = generate();

// Run the generated script with a simulated clock and a minimal drawing surface.
// Measure the transforms and accessible text produced by the real preview code.
function preview(size, host) {
  let now = 0, rotation = 0;
  const tasks = new Set();
  function schedule(fn, delay, repeat = false) {
    const task = {fn, at: now + delay, repeat, delay};
    tasks.add(task);
    return task;
  }
  function advance(ms) {
    const end = now + ms;
    while (tasks.size) {
      const task = [...tasks].sort((a, b) => a.at - b.at)[0];
      if (task.at > end) break;
      now = task.at;
      if (task.repeat) task.at += task.delay;
      else tasks.delete(task);
      task.fn();
    }
    now = end;
  }
  const pen = {
    scale() {}, setTransform() {}, save() {}, restore() {}, fillRect() {}, beginPath() {},
    moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {}, fillText() {}, drawImage() {},
    rotate(angle) { rotation = angle; }, translate() {}, measureText() { return {width: 60}; }
  };
  function element() {
    const events = new Map();
    return {
      dataset: {}, parentElement: {}, querySelector: get, getContext: () => pen,
      setAttribute(key, value) { this[key] = value; },
      addEventListener(type, fn) { events.set(type, fn); },
      emit(type, detail = {}) { events.get(type)({detail: 0, preventDefault() {}, ...detail}); },
      click() { this.emit('click'); }
    };
  }
  const elements = new Map();
  function get(selector) {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  const action = name => get('[data-action=' + name + ']');
  const actions = Array.from(html.matchAll(/data-action="(\w+)"/g), ([, name]) => {
    const button = action(name);
    button.dataset.action = name;
    return button;
  });
  const sizes = Array.from(html.matchAll(/data-size="(\d+ mm)"/g), ([, value]) =>
    ({...element(), dataset: {size: value}}));
  const root = {...element(), querySelectorAll: selector => selector === 'button[data-size]' ? sizes : actions};
  const window = element();
  if (host) {
    host.restore = widgetState => window.emit('openai:set_globals', {detail:{globals:{widgetState}}});
    window.openai = {setWidgetState(state) { host.saved = state; host.restore(state); }};
  }
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], {
    Tweak: host && class {
      constructor({onChange}) { host.paint = onChange; }
      addSelect(model) { host.model = model; }
    },
    document: {getElementById: () => root, createElement: element}, window,
    performance: {now: () => now}, setTimeout: schedule, setInterval: (fn, ms) => schedule(fn, ms, true),
    clearInterval: task => tasks.delete(task), clearTimeout: task => tasks.delete(task)
  });
  const choose = name => {
    assert.ok(html.includes('<option value="' + name + '">'), name);
    get('#fl-scenario').value = name;
    get('#fl-scenario').emit('change');
  };
  const resize = mm => sizes.find(button => button.dataset.size === mm + ' mm').click();
  resize(size);
  return {action, choose, get, resize, advance, tasks, angle: () => rotation,
    text: () => get('canvas')['aria-label'], label: name => action(name)['aria-label']};
}

for (const size of [47, 51]) {
  test(size + ' mm preview keeps the chosen card and accurate button labels across size changes', () => {
    const {get, text, action, label, resize, advance} = preview(size);
    assert.equal(get('canvas').width, size === 47 ? 520 : 560);
    assert.match(text(), /GOLDEN HOUR.*238° WSW.*Side right/);
    action('menu').click();
    action('down').click();
    action('start').click();
    advance(140);
    action('start').click();
    assert.match(text(), /START HERE.*Walking portrait.*Locked/);
    assert.equal(label('start'), 'Start, Light tip');
    assert.equal(label('back'), 'Back, leave Camera Mode');
    action('start').emit('keydown', {key:'Enter'});
    action('start').emit('keyup', {key:'Enter'});
    resize(size === 47 ? 51 : 47);
    assert.equal(get('canvas').width, size === 47 ? 560 : 520);
    assert.match(text(), /LIGHT CHECK.*Walking portrait.*Locked/);
    assert.equal(label('start'), 'Start, Quick fix');
    action('back').click();
    assert.match(text(), /LIGHT CHECK.*Walking portrait/);
    assert.doesNotMatch(text(), /Locked/);
  });

  test(size + ' mm preview distinguishes missing, stale, remote and undated weather', () => {
    const {choose, action, text, advance, get, label} = preview(size);
    choose('missing');
    assert.match(text(), /^WEATHER, No forecast, Sync Garmin, Connect/);
    assert.equal(label('start'), 'Start, no forecast available');
    for (const [name, warning] of [['unknown', 'VERIFY'], ['old', 'OLD DATA'], ['distant', 'FAR SITE']]) {
      choose(name);
      assert.equal(text().split(',')[0], warning);
      assert.match(text(), /Wind NW 8 mph/);
    }
    action('start').click();
    advance(350);
    assert.match(text(), /^FAR SITE, Fcst 12\/12 17:00.*Wind W 7 mph.*43 mi away/);
    get('#fl-metric').checked = true;
    get('#fl-metric').emit('change');
    assert.match(text(), /^FAR SITE, Fcst 12\/12 17:00.*Wind W 11 km\/h.*70 km away/);
    get('#fl-time').value = '1020';
    get('#fl-time').emit('input');
    assert.match(text(), /^FAR SITE, Partly cloudy/);
    assert.equal(label('start'), 'Start, next forecast hour');
  });

  test(size + ' mm polar preview keeps the missing twilight boundaries after refreshing GPS', () => {
    const {choose, action, text, advance} = preview(size);
    choose('polar');
    assert.match(text(), /12\/21  DUSK.*Sunset \d\d:\d\d.*BLUE HOUR, --:-- - --:--/);
    const before = text();
    action('back').click();
    action('start').click();
    advance(350);
    action('down').click();
    assert.equal(text(), before);
  });

  test(size + ' mm delayed and silent readings use the normal timeout and release their timers', () => {
    const {choose, action, text, angle, advance, tasks, get, resize} = preview(size);
    choose('delayed');
    action('down').click();
    advance(1000);
    assert.equal(angle(), 0);
    advance(1000);
    assert.ok(Math.abs(angle() - Math.PI / 2) < 0.001);
    action('down').click();
    assert.equal(tasks.size, 0);
    assert.match(text(), /Locked$/);
    choose('silent');
    action('down').click();
    advance(10000);
    resize(size === 47 ? 51 : 47);
    advance(4900);
    assert.match(text(), /Unlocked$/);
    assert.equal(angle(), 0);
    advance(100);
    assert.match(text(), /Timed out$/);
    assert.equal(tasks.size, 0);
    action('down').click();
    advance(100);
    get('#fl-reset').click();
    assert.equal(tasks.size, 0);
    assert.equal(get('#fl-scenario').value, 'normal');
    assert.equal(get('canvas').width, size === 47 ? 560 : 520);
    action('start').click();
    choose('missing');
    advance(1000);
    assert.equal(tasks.size, 0);
    assert.match(text(), /No forecast/);
  });
}

test('host size edits, held keys and echoed widget state keep the same live view', () => {
  const host = {};
  const {action, advance, choose, text, get, angle, tasks} = preview(51, host);
  assert.equal(host.model.size, '51 mm');
  action('up').emit('keydown', {key:' '});
  advance(700);
  action('up').emit('keyup', {key:' '});
  assert.match(text(), /START HERE.*Backlit portrait/);
  action('camera').click();
  action('start').emit('keydown', {key:'Enter'});
  advance(700);
  action('start').emit('keyup', {key:'Enter'});
  assert.match(text(), /START HERE.*Backlit portrait.*Locked/);
  host.model.size = '47 mm';
  host.paint();
  assert.equal(host.saved.privateContent.size, '47 mm');
  assert.equal(get('canvas').width, 520);
  assert.match(text(), /Backlit portrait.*Locked/);
  choose('delayed');
  action('down').emit('pointerdown', {isPrimary:true, button:0});
  assert.match(text(), /Unlocked$/);
  action('down').emit('pointerup');
  action('down').emit('click', {detail:1});
  advance(1800);
  assert.ok(Math.abs(angle() - Math.PI / 2) < 0.001);
  action('down').click();
  const lock = host.saved;
  get('#fl-reset').click();
  host.restore(lock);
  assert.equal(get('#fl-scenario').value, 'delayed');
  assert.match(text(), /Locked$/);
  assert.ok(Math.abs(angle() - Math.PI / 2) < 0.001);
  assert.equal(tasks.size, 0);
});
