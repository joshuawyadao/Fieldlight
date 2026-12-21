import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGuides, requiredGuides } from '../tools/check-guides.mjs';

function check(readme, firstTest = '# First watch test') {
  const guides = new Map(requiredGuides.map(file => [file, '# Guide']));
  guides.set('README.md', readme);
  guides.set('docs/First-Test.md', firstTest);
  return checkGuides(guides, new Set([...guides.keys(), 'docs/images/light.png']));
}

test('resolves local paths relative to the page and checks anchors and preview images', () => {
  assert.deepEqual(check(
    '# Build and install\n[Watch](docs/First-Test.md#first-watch-test)\n<img src="docs/images/light.png">',
    '# First watch test\n[Setup](../README.md#build-and-install)\n[Top](#first-watch-test)'
  ), []);
});

test('identifies the referring file for missing images, guides and renamed headings', () => {
  const errors = check('[Old](docs/old.md)\n<img src="docs/images/lost.png">\n[Step](docs/First-Test.md#missing)');
  assert.equal(errors.length, 3);
  for (const target of ['docs/old.md', 'docs/images/lost.png', '#missing']) {
    assert.ok(errors.some(error => error.includes('README.md') && error.includes(target)));
  }
});

test('requires nonempty core guides even when no page links to them', () => {
  const errors = checkGuides(new Map([['AGENTS.md', '  ']]), new Set(['AGENTS.md']));
  for (const name of ['AGENTS.md', 'CONTRIBUTING.md', 'docs/Architecture.md', 'docs/Status.md', 'docs/Decisions.md']) {
    assert.ok(errors.some(error => error.includes(name)));
  }
});

test('skips external destinations and literal examples', () => {
  assert.deepEqual(check('[Site](https://example.org/doc#test)\n`[inline](missing)`\n```md\n[example](missing)\n```'), []);
});

test('keeps inline code text in heading fragments without accepting partial titles', () => {
  assert.deepEqual(check('## Run `make verify`\n[Run](#run-make-verify)\n[Bad](#run)'),
    ['README.md — missing heading #run']);
  assert.deepEqual(check('## Run ``make `verify` ``\n[Run](#run-make-verify)'), []);
});

test('numbers repeated headings in document order and resolves slug collisions', () => {
  assert.deepEqual(check('## Setup\n## Setup-1\n## Setup\n[First](#setup)\n[Collision](#setup-1)\n[Last](#setup-2)\n[Absent](#setup-3)'),
    ['README.md — missing heading #setup-3']);
  assert.deepEqual(check('[Other](docs/First-Test.md#setup-1)', '## Setup\n## Setup'), []);
});

test('ignores headings and links inside backtick and tilde fences', () => {
  assert.deepEqual(check('~~~md\n## Hidden\n[Missing](missing)\n~~~\n````md\n## Concealed\n[Missing](missing)\n````\n[Hidden](#hidden)\n[Concealed](#concealed)'),
    ['README.md — missing heading #hidden', 'README.md — missing heading #concealed']);
});

test('resumes checking after CRLF fences and skips literal links in multi-tick spans', () => {
  const lines = [
    '~~~~md', '~~~', '[Example](hidden.md)', '~~~~',
    '  ## Run `make verify` ##', '[Run](#run-make-verify)',
    '``a ` [Example](hidden.md) ` b``', '[Real](gone.md)',
  ];
  assert.deepEqual(check(lines.join('\r\n')), ['README.md — missing or non-local target gone.md']);
});

test('an inline backtick span at line start cannot hide the rest of the guide', () => {
  const lines = [
    '```literal [Example](ignored.md)```', '## Visible', '[Good](#visible)', '[Broken](missing.md)',
    '  ````another````', '[Last](#absent)',
  ];
  assert.deepEqual(check(lines.join('\n')), [
    'README.md — missing or non-local target missing.md',
    'README.md — missing heading #absent',
  ]);
});

test('rejects malformed escapes, absolute paths and paths outside the checkout', () => {
  for (const target of ['broken%xx', '/README.md', '../README.md', '%2e%2e/README.md', 'file:///tmp/x']) {
    assert.equal(check('[Invalid](' + target + ')').length, 1, target);
  }
});

test('CLI checks the working copy and refuses an untracked or symlinked guide', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'fieldlight-guides-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const options = { cwd, encoding: 'utf8', env: { PATH: process.env.PATH } };
  const script = fileURLToPath(new URL('../tools/check-guides.mjs', import.meta.url));
  const run = () => spawnSync(process.execPath, [script], options);
  execFileSync('git', ['init', '-q'], options);
  for (const dir of ['docs', '.github']) mkdirSync(join(cwd, dir));
  for (const name of requiredGuides) writeFileSync(join(cwd, name), '# Guide');
  execFileSync('git', ['add', '--', ...requiredGuides.filter(name => name !== 'AGENTS.md')], options);
  assert.match(run().stderr, /AGENTS\.md is missing/, 'untracked guide');
  execFileSync('git', ['add', '--', 'AGENTS.md'], options);
  assert.equal(run().status, 0, 'all guides tracked');
  writeFileSync(join(cwd, 'README.md'), '[Guide](AGENTS.md#missing)');
  assert.match(run().stderr, /missing heading/, 'unstaged edit');
  rmSync(join(cwd, 'AGENTS.md'));
  symlinkSync('SECURITY.md', join(cwd, 'AGENTS.md'));
  const result = run();
  assert.equal(result.status, 1, 'reject symlink');
  assert.match(result.stderr, /AGENTS\.md is missing/, 'symlink is not a guide');
});
