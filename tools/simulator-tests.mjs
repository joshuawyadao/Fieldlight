// Keep the test report separate from monkeydo's exit code. See docs/First-Test.md.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export function nativeTests(directory = 'tests') {
  const names = [];
  for (const file of readdirSync(directory).filter(name => name.endsWith('.mc'))) {
    const source = readFileSync(join(directory, file), 'utf8');
    for (const match of source.matchAll(/^\s*\(:test\)\s*function\s+(\w+)\s*\(/gm)) {
      names.push(match[1]);
    }
  }
  return names;
}

export function reportStatus(output, expected) {
  const lines = output.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.some(line => /^(?:FAILED|FAIL|ERROR)\b|^\w+\s+(?:FAIL|ERROR)$/.test(line))) return 'failed';
  const start = lines.indexOf('RESULTS');
  if (start < 0) return 'missing';
  // Require each native case exactly once. A previous run can have a valid but stale total.
  const count = expected.length;
  const remaining = new Set(expected);
  if (!count || remaining.size !== count || lines.lastIndexOf('RESULTS') !== start ||
      !/^Test:\s+Status:$/.test(lines[start + 1]) ||
      lines.at(-2) !== 'Ran ' + count + ' tests' ||
      lines.at(-1) !== 'PASSED (passed=' + count + ', failed=0, errors=0)') return 'incomplete';
  for (const row of lines.slice(start + 2, -2)) {
    const match = /^(\w+)\s+PASS$/.exec(row);
    if (!match || !remaining.delete(match[1])) return 'incomplete';
  }
  return remaining.size ? 'incomplete' : 'passed';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [runner, program, device] = process.argv.slice(2);
  const expected = nativeTests();
  const child = spawn(runner, [program, device, '-t'], {stdio: ['ignore', 'pipe', 'inherit']});
  let output = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => {
    process.stdout.write(chunk);
    output += chunk;
  });
  child.on('error', error => console.error(error.message));
  child.on('close', (code, signal) => {
    const report = reportStatus(output, expected);
    const exit = signal || 'exit ' + code;
    console.error(device + ' report ' + report + ' (expected ' + expected.length + ' tests), monkeydo ' + exit + '.');
    if (report === 'passed' && code === 1) {
      console.error('Report and runner disagree. See docs/First-Test.md for the SDK 9.3.1 parser issue.');
    }
    // A passing report must never erase a runner error, including an I/O failure.
    if (code !== 0 || report !== 'passed') process.exitCode = code > 0 ? code : 1;
  });
}
