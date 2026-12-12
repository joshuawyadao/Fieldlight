import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const sizes = [47, 51];

export function devicesDirectory(env = process.env, home = homedir()) {
  return env.CIQ_DEVICES_DIR || join(home, 'Library', 'Application Support',
    'Garmin', 'ConnectIQ', 'Devices');
}

export function installedSizes(directory, fileExists = existsSync) {
  return sizes.filter(size => fileExists(join(directory, `fenix8solar${size}mm`, 'compiler.json')));
}

export function planBuilds(installed) {
  return {
    targets: sizes.filter(size => installed.includes(size)).map(size => `solar${size}`),
    missing: sizes.filter(size => !installed.includes(size))
  };
}

export function runReady({env = process.env, make = 'make', home = homedir(),
  fileExists = existsSync, execute = spawnSync, write = console.log} = {}) {
  const directory = devicesDirectory(env, home);
  const {targets, missing} = planBuilds(installedSizes(directory, fileExists));
  if (!targets.length) {
    write('Offline only. No watch build was produced.');
    write('The official fēnix 8 Solar 47 mm and 51 mm profiles are missing.');
    write('In Garmin SDK Manager, open Devices and download your Solar size, then rerun make ready.');
  } else if (missing.length) {
    write(`Skipping the uninstalled ${missing[0]} mm profile. You only need your own size.`);
  }
  let exitCode = 0;
  for (const target of targets) {
    const size = Number(target.slice(5));
    write(`Building the ${size} mm watch app...`);
    const result = execute(make, [target], {stdio: 'inherit', env});
    if (result.error || result.status !== 0) {
      write(`The ${size} mm watch build failed. Check the SDK Manager profile and compiler output.`);
      exitCode = 1;
      continue;
    }
    write(`Built build/${size}mm/FLight.prg for the ${size} mm Solar.`);
    write(`Start the simulator with make simulator. Once open, run make test${size}, then make run${size}.`);
  }
  return exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = runReady({make: process.argv[2] || 'make'});
}
