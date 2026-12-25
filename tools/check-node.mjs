import { pathToFileURL } from 'node:url';

// GHSA-x786-6gw9-p85p affects Node 26 before the V8 fix in 26.15.1.
export function needsNodePatch(version) {
  const [release, prerelease] = version.split('-');
  const [major, minor, patch] = release.split('.').map(Number);
  if (major !== 26) return false;
  if (minor !== 15) return minor < 15;
  return patch < 1 || (patch === 1 && prerelease !== undefined);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href &&
    needsNodePatch(process.versions.node)) {
  console.error(`Node ${process.version} is affected by GHSA-x786-6gw9-p85p. Use Node 24 or update Node 26 to 26.15.1 or later.`);
  process.exitCode = 1;
}
