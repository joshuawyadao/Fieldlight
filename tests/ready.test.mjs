import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
