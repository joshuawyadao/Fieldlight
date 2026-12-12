import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { devicesDirectory, installedSizes, planBuilds, runReady } from '../tools/ready.mjs';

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
