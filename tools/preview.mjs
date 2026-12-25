// Generate a portable approximation of the watch using the offline test harness.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { application } from '../tests/host.mjs';
import { dirname } from 'node:path';
const output = process.argv[2] || 'build/Fieldlight.html';
const template = readFileSync(new URL('./preview.html', import.meta.url), 'utf8');
const fragment = template.replace('/* FIELDLIGHT */', () => application());
mkdirSync(dirname(output), {recursive:true});
const preamble = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fieldlight • fēnix 8 Solar preview</title>
<style>
body { max-width:1020px; margin:clamp(10px,6vh,72px) auto; padding-inline:clamp(10px,3vw,32px);
  background:light-dark(#f5f6f1,#141a17); color-scheme:light dark }
@media (max-width:600px) {body {margin-block:12px}}
</style><body>`;
writeFileSync(output, process.argv.includes('--fragment') ? fragment : preamble + fragment + '</body></html>');
console.log(output);
