import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { devicesDirectory, installedSizes, planBuilds, runReady } from '../tools/ready.mjs';
import { needsNodePatch } from '../tools/check-node.mjs';

test('blocks affected Node 26 builds without rejecting CI or patched versions', () => {
  for (const version of ['26.0.0', '26.12.1', '26.14.9', '26.15.0', '26.15.1-rc.1']) {
    assert.equal(needsNodePatch(version), true, version);
  }
  for (const version of ['22.22.3', '24.0.0', '26.15.1', '26.15.2', '26.16.0', '27.0.0']) {
    assert.equal(needsNodePatch(version), false, version);
  }
});

test('checks both official Solar profiles and treats incomplete downloads as missing', () => {
  const directory = '/device-library';
  const checked = [];
  const installed = installedSizes(directory, path => {
    checked.push(path);
    return path === join(directory, 'fenix8solar47mm', 'compiler.json');
  });
  assert.deepEqual(checked, [
    join(directory, 'fenix8solar47mm', 'compiler.json'),
    join(directory, 'fenix8solar51mm', 'compiler.json')
  ]);
  assert.deepEqual(installed, [47]);
  assert.deepEqual(planBuilds(installed), {targets: ['solar47'], missing: [51]});
  assert.equal(devicesDirectory({}, '/home/photographer'),
    join('/home/photographer', 'Library', 'Application Support', 'Garmin', 'ConnectIQ', 'Devices'));
  assert.equal(devicesDirectory({CIQ_DEVICES_DIR: '/other/devices'}), '/other/devices');
});

test('reports a missing profile without invoking a device build', () => {
  const output = [];
  let calls = 0;
  assert.equal(runReady({
    env: {CIQ_DEVICES_DIR: '/device-library'},
    fileExists: () => false,
    execute: () => { calls++; throw Error('No build expected'); },
    write: message => output.push(message)
  }), 0);
  assert.equal(calls, 0);
  assert.match(output.join(' '), /47 mm and 51 mm profiles/);
  assert.match(output.join(' '), /SDK Manager/);
});

test('builds only available profiles and surfaces a failed compiler exit', () => {
  const output = [];
  const calls = [];
  const fileExists = path => path.endsWith('/fenix8solar51mm/compiler.json');
  const execute = (command, args) => { calls.push([command, args]); return {status: 0}; };
  assert.equal(runReady({
    env: {CIQ_DEVICES_DIR: '/device-library'}, make: '/usr/bin/make',
    fileExists, execute, write: message => output.push(message)
  }), 0);
  assert.deepEqual(calls, [['/usr/bin/make', ['solar51']]]);
  assert.match(output.join(' '), /build\/51mm\/FLight\.prg/);
  assert.match(output.join(' '), /make test51/);
  assert.match(output.join(' '), /make run51/);

  assert.equal(runReady({
    env: {CIQ_DEVICES_DIR: '/device-library'}, fileExists,
    execute: () => ({status: 2}), write: () => {}
  }), 1);
});

test('tries each installed size and reports only the build that succeeded', () => {
  const calls = [];
  const output = [];
  const status = runReady({
    fileExists: () => true,
    execute: (_, [target]) => {
      calls.push(target);
      return {status: target === 'solar47' ? 1 : 0};
    },
    write: message => output.push(message)
  });
  assert.equal(status, 1);
  assert.deepEqual(calls, ['solar47', 'solar51']);
  assert.doesNotMatch(output.join(' '), /47mm\/FLight/);
  assert.match(output.join(' '), /51mm\/FLight/);
});

test('SDK commands read ignored local.mk and preserve paths containing spaces', () => {
  const directory = mkdtempSync(join(tmpdir(), 'Fieldlight build test '));
  try {
    const sdk = join(directory, 'Garmin SDK');
    const key = join(directory, 'Signing key.der');
    const argsFile = join(directory, 'compiler args.txt');
    mkdirSync(join(sdk, 'bin'), {recursive: true});
    const compiler = join(sdk, 'bin', 'monkeyc');
    writeFileSync(compiler, '#!/bin/sh\nprintf "%s\\n" "$@" >> "$FIELDLIGHT_TEST_ARGS"\n', {mode: 0o755});
    writeFileSync(key, 'test-only key placeholder');
    const project = fileURLToPath(new URL('../', import.meta.url));
    writeFileSync(join(directory, 'Makefile'), readFileSync(join(project, 'Makefile')));
    writeFileSync(join(directory, 'local.mk'), `SDK_HOME := ${sdk}\nKEY := ${key}\n`);
    const run = (target, variables = []) => spawnSync('make', [target, ...variables], {
      cwd: directory,
      encoding: 'utf8',
      env: {...process.env, FIELDLIGHT_TEST_ARGS: argsFile}
    });
    const smoke = run('smoke');
    assert.equal(smoke.status, 0, smoke.stderr);
    const args = readFileSync(argsFile, 'utf8').split('\n');
    assert.equal(args.filter(arg => arg === key).length, 2);
    const badSdk = run('smoke', ['SDK_HOME=']);
    assert.notEqual(badSdk.status, 0);
    assert.match(badSdk.stderr, /Connect IQ SDK missing/);
    const badKey = run('smoke', ['KEY=']);
    assert.notEqual(badKey.status, 0);
    assert.match(badKey.stderr, /Developer signing key missing/);
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});

function solarFixture(t, profiles = []) {
  const cwd = mkdtempSync(join(tmpdir(), 'Fieldlight release '));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  const path = file => join(cwd, file);
  const write = (file, data) => {
    mkdirSync(dirname(path(file)), {recursive: true});
    writeFileSync(path(file), data, {mode: 0o755});
  };
  for (const file of ['Makefile', 'tools/check-node.mjs', 'tools/ready.mjs', 'tools/release.sh']) {
    write(file, readFileSync(new URL('../' + file, import.meta.url)));
  }
  // Exercise the real ready recipe without recursively running this test file.
  for (const file of ['tests/offline.test.mjs', 'tests/ready.test.mjs',
    'tests/simulator.test.mjs', 'tools/preview.mjs']) write(file, '');
  write('local.mk', 'SDK_HOME := ' + path('fake SDK') + '\nKEY := ' + path('fake key.der') + '\n');
  write('fake key.der', 'fixture');
  write('fake SDK/bin/monkeyc', `#!/bin/sh
set -eu
device=generic
while [ "$#" -gt 0 ]; do
  case "$1" in
    -d) device=$2; shift ;;
    -o) output=$2; shift ;;
    -y) test -f "$2"; shift ;;
  esac
  shift
done
case "$device" in
  fenix8solar47mm)
    test ! -e build/47mm/FLight.prg
    case "$FAULT" in
      partial) echo partial > "$output"; exit 1 ;;
      absent) exit 0 ;;
      empty) : > "$output"; exit 0 ;;
      link) ln -s "$PWD/fake key.der" "$output"; exit 0 ;;
    esac ;;
esac
printf %s "$device" > "$output"
printf %s "$device debug" > "$output.debug.xml"
`);
  for (const size of [47, 51]) {
    write(`build/${size}mm/FLight.prg`, 'old ' + size);
    write(`build/${size}mm/FLight.prg.debug.xml`, 'old debug ' + size);
  }
  for (const size of profiles) write(`profiles/fenix8solar${size}mm/compiler.json`, '{}');
  const run = (target, fault = '', ...args) => spawnSync('make', [target, 'NODE=' + process.execPath, ...args], {
    cwd, encoding: 'utf8', env: {PATH: process.env.PATH, CIQ_DEVICES_DIR: path('profiles'), FAULT: fault}
  });
  const release = size => path(`build/${size}mm/FLight.prg`);
  const recovered = () => readdirSync(path('build/recovery')).map(folder =>
    readFileSync(path('build/recovery/' + folder + '/FLight.prg.previous'), 'utf8')).sort();
  return {run, release, recovered};
}

test('ready retires both old releases before offline checks or profile detection', t => {
  for (const failEarly of [true, false]) {
    const {run, release, recovered} = solarFixture(t);
    const result = run('ready', '', ...(failEarly ? ['NODE=false'] : []));
    if (failEarly) assert.notEqual(result.status, 0);
    else {
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /Offline only/);
    }
    for (const size of [47, 51]) assert.equal(existsSync(release(size)), false);
    assert.deepEqual(recovered(), ['old 47', 'old 51']);
  }
});

test('ready publishes only installed models and keeps earlier releases recoverable', t => {
  const {run, release, recovered} = solarFixture(t, [51]);
  const result = run('ready');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Skipping the uninstalled 47 mm/);
  assert.equal(existsSync(release(47)), false);
  assert.equal(readFileSync(release(51), 'utf8'), 'fenix8solar51mm');
  assert.equal(readFileSync(release(51) + '.debug.xml', 'utf8'), 'fenix8solar51mm debug');
  assert.deepEqual(recovered(), ['old 47', 'old 51']);
});

test('a partial failed build stays out of the install path while the other model succeeds', t => {
  const {run, release, recovered} = solarFixture(t, [47, 51]);
  const result = run('ready', 'partial');
  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.stdout, /Built build\/47mm/);
  assert.deepEqual(readdirSync(dirname(release(47))), [], 'no partial files remain');
  assert.match(result.stdout, /Built build\/51mm/);
  assert.equal(existsSync(release(47)), false);
  assert.equal(readFileSync(release(51), 'utf8'), 'fenix8solar51mm');
  assert.deepEqual(recovered(), ['old 47', 'old 51']);
});

test('direct builds reject failed prerequisites and invalid output for just the requested size', t => {
  for (const fault of ['key', 'sdk', 'absent', 'empty', 'link']) {
    const {run, release, recovered} = solarFixture(t);
    const overrides = {key: ['KEY='], sdk: ['SDK_HOME=']};
    const result = run('solar47', fault, ...(overrides[fault] || []));
    assert.notEqual(result.status, 0, fault);
    if (!overrides[fault]) assert.match(result.stderr, /No usable release/);
    assert.equal(existsSync(release(47)), false, fault);
    assert.equal(readFileSync(release(51), 'utf8'), 'old 51');
    assert.deepEqual(recovered(), ['old 47']);
  }
});

test('a direct retry can publish fresh output without overwriting earlier backups', t => {
  const {run, release, recovered} = solarFixture(t);
  for (const fault of ['', 'partial', '']) {
    const result = run('solar47', fault);
    if (fault) {
      assert.notEqual(result.status, 0);
      assert.equal(existsSync(release(47)), false);
    } else {
      assert.equal(result.status, 0, result.stderr);
      assert.equal(readFileSync(release(47), 'utf8'), 'fenix8solar47mm');
    }
  }
  assert.deepEqual(recovered(), ['fenix8solar47mm', 'old 47']);
});
