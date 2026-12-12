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
body { font: 15px/1.4 system-ui,sans-serif; max-width:740px; margin:4vh auto; padding:10px;
  color:light-dark(#202527,#f2f4ed); background:light-dark(#fafaf8,#191b1b); color-scheme:light dark }
.viz-dotted-background { background: radial-gradient(circle, #87878335 1px, transparent 1px) 0 0/15px 15px }
.form-label { display:grid; gap:7px }
.form-range { width:100%; margin:0; accent-color:light-dark(#273637,#e0eee9) }
.text-muted {color:light-dark(#595e59,#b7bcb8)} .text-small {font-size:13px}
button {cursor:pointer} *{box-sizing:border-box} output{font-variant-numeric:tabular-nums}
.btn {font:500 14px system-ui,sans-serif;border:1px solid light-dark(#abaea9,#717773);
  color:inherit;background:light-dark(#fff,#2e302f);border-radius:9px;padding:10px 14px;min-height:44px}
.btn:hover {border-color:currentColor}
</style><body>`;
writeFileSync(output, process.argv.includes('--fragment') ? fragment : preamble + fragment + '</body></html>');
console.log(output);
