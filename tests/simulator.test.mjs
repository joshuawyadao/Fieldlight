import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nativeTests, reportStatus } from '../tools/simulator-tests.mjs';

const names = ['firstTest', 'secondTest'];
const passing = [
  'Executing test firstTest...', 'PASS', 'Executing test secondTest...', 'PASS',
  '=================', 'RESULTS', 'Test:       Status:',
  'secondTest  PASS', 'firstTest   PASS', 'Ran 2 tests', '',
  'PASSED (passed=2, failed=0, errors=0)', ''
].join('\n');

test('discovers simulator-only local time tests and the rest of the native suite', () => {
  const suite = nativeTests();
  for (const name of ['solarEventClockTest', 'cameraSmoothingTest', 'weatherMissingDataTest',
    'solarReferenceTest', 'guideNavigationTest']) assert.ok(suite.includes(name), name);
  assert.equal(new Set(suite).size, suite.length);
});

test('checks a single full report against the expected tests and totals', () => {
  assert.equal(reportStatus(passing.replaceAll('\n', '\r\n'), names), 'passed');
  assert.equal(reportStatus('', names), 'missing');
  assert.equal(reportStatus('PASSED (passed=2, failed=0, errors=0)', names), 'missing');
  assert.equal(reportStatus('FAIL\n' + passing, names), 'failed');
  assert.equal(reportStatus(passing.replace('PASSED', 'FAILED'), names), 'failed');
  assert.equal(reportStatus(passing.replace('firstTest   PASS', 'firstTest   ERROR'), names), 'failed');
  for (const output of [passing + passing, passing.replaceAll('firstTest', 'secondTest'),
    passing.replace('Ran 2', 'Ran 1'), passing.replace('passed=2', 'passed=1'),
    passing.replace('errors=0', 'errors=1'), passing.replace('failed=0', 'failed=1'),
    passing.slice(0, -10), passing + 'unexpected error']) {
    assert.equal(reportStatus(output, names), 'incomplete', output);
  }
  assert.equal(reportStatus(passing, [...names, 'newTest']), 'incomplete');
});

test('both Make targets separate compilation, report evidence and runner failures', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'Fieldlight simulator '));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  for (const dir of ['tests', 'tools', 'mock sdk/bin']) mkdirSync(join(cwd, dir), {recursive: true});
  for (const file of ['Makefile', 'tools/check-node.mjs', 'tools/simulator-tests.mjs']) {
    cpSync(new URL('../' + file, import.meta.url), join(cwd, file));
  }
  const write = (file, data) => writeFileSync(join(cwd, file), data, {mode: 0o755});
  write('local.mk', 'SDK_HOME := ' + cwd + '/mock sdk\nKEY := fixture.der\n');
  write('fixture.der', 'fixture');
  write('tests/Example.mc', names.map(name => '(:test)\nfunction ' + name + '(logger) {}').join('\n'));
  write('mock sdk/bin/monkeyc', '#!/bin/sh\necho "compile $*"\n');
  write('mock sdk/bin/monkeydo', '#!/bin/sh\necho "runner $*"\nprintf "%s" "$REPORT"\nexit "$STATUS"\n');
  const run = (target, status, report) => spawnSync('make', [target, 'NODE=' + process.execPath], {
    cwd, encoding: 'utf8', env: {PATH: process.env.PATH, STATUS: String(status), REPORT: report}
  });
  for (const size of [47, 51]) {
    const device = 'fenix8solar' + size + 'mm';
    const compile = run('compile-test' + size, 1, '');
    assert.equal(compile.status, 0, compile.stderr);
    assert.ok(compile.stdout.includes('-d ' + device + ' -t -o build/tests/Test' + size + '.prg'));
    assert.doesNotMatch(compile.stdout, /runner /);
    const ok = run('test' + size, 0, passing);
    assert.equal(ok.status, 0, ok.stderr);
    assert.ok(ok.stdout.includes('runner build/tests/Test' + size + '.prg ' + device + ' -t'));
    assert.ok(ok.stdout.includes(passing));
    const mismatch = run('test' + size, 1, passing);
    assert.notEqual(mismatch.status, 0);
    assert.match(mismatch.stderr, /report passed .*monkeydo exit 1/);
    assert.match(mismatch.stderr, /Report and runner disagree/);
  }
  const missing = run('test47', 1, '');
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /report missing/);
  assert.doesNotMatch(missing.stderr, /disagree/);
  const failed = run('test51', 0, passing.replace('PASSED', 'FAILED'));
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr, /report failed/);
  const other = run('test47', 4, passing);
  assert.notEqual(other.status, 0);
  assert.match(other.stderr, /monkeydo exit 4/);
  assert.doesNotMatch(other.stderr, /parser issue/);
});
