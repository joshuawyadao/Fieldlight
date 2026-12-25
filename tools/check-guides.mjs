// Check the inline links, simple headings and screenshots used by Fieldlight.
// Resolve targets against tracked paths. Never fetch a URL or open a link target.
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { posix as path } from 'node:path';
import { pathToFileURL } from 'node:url';

export const requiredGuides = [
  'README.md', 'CONTRIBUTING.md', 'AGENTS.md', 'SECURITY.md',
  'docs/First-Test.md', 'docs/Architecture.md', 'docs/Status.md', 'docs/Decisions.md',
  '.github/pull_request_template.md',
];

function outsideFences(markdown) {
  let fence;
  return markdown.split(/\r?\n/).filter(line => {
    if (fence) {
      const closing = line.match(/^ {0,3}(`+|~+)[ \t]*$/);
      if (closing && closing[1][0] === fence[0] && closing[1].length >= fence.length) fence = undefined;
      return false;
    }
    // Backtick fence info cannot itself contain a backtick. A complete
    // inline span at the start of a line still belongs to the page.
    const opening = line.match(/^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/);
    if (opening) {
      fence = opening[1];
      return false;
    }
    return true;
  }).join('\n');
}

// Both ends of a code span must have the same number of backticks.
const inlineCode = /(?<!`)(`+)(?!`)(.*?)(?<!`)\1(?!`)/g;

function prose(markdown) {
  return outsideFences(markdown).replace(inlineCode, '');
}

function sections(markdown) {
  const headings = outsideFences(markdown).matchAll(/^ {0,3}#{1,6}[ \t]+(.+)$/gm);
  const anchors = new Set();
  for (const [, title] of headings) {
    const heading = title.replace(/[ \t]+#+[ \t]*$/, '').replace(inlineCode, (_, ticks, code) =>
      code.startsWith(' ') && code.endsWith(' ') ? code.slice(1, -1) : code);
    const base = heading.trim().toLowerCase().replaceAll('`', '')
      .replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-');
    let slug = base;
    for (let suffix = 1; anchors.has(slug); suffix++) slug = `${base}-${suffix}`;
    anchors.add(slug);
  }
  return anchors;
}

function linkProblem(name, raw, files, anchors) {
  if (/^(?:https?:\/\/|mailto:)/i.test(raw)) return;
  let target;
  try {
    target = decodeURIComponent(raw);
  } catch {
    return 'invalid link';
  }
  const [file, fragment] = target.split('#', 2);
  const dest = file ? path.join(path.dirname(name), file) : name;
  if (path.isAbsolute(file) || !files.has(dest)) return 'missing or non-local target';
  if (fragment && dest.endsWith('.md') && !anchors.get(dest)?.has(fragment)) return 'missing heading';
}

export function checkGuides(guides, files) {
  const errors = [];
  for (const name of requiredGuides) {
    if (!guides.get(name)?.trim()) errors.push(name + ' is missing or empty');
  }
  const anchors = new Map(Array.from(guides, ([name, body]) => [name, sections(body)]));
  for (const [name, body] of guides) {
    const links = prose(body).matchAll(/\]\(([^\s)]+)\)|<img\b[^>]*?\bsrc=["']([^"']+)["']/gi);
    for (const [, link, image] of links) {
      const raw = link ?? image;
      const problem = linkProblem(name, raw, files, anchors);
      if (problem) errors.push(name + ' — ' + problem + ' ' + raw);
    }
  }
  return errors;
}

function regularFile(name) {
  for (let dir = path.dirname(name); dir !== '.'; dir = path.dirname(dir)) {
    if (!lstatSync(dir, { throwIfNoEntry: false })?.isDirectory()) return false;
  }
  return lstatSync(name, { throwIfNoEntry: false })?.isFile();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  const files = new Set(tracked.split('\0').filter(name => name && regularFile(name)));
  const guides = new Map();
  for (const name of files) {
    if (name.endsWith('.md')) guides.set(name, readFileSync(name, 'utf8'));
  }
  const errors = checkGuides(guides, files);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('Checked local links in ' + guides.size + ' tracked Markdown files.');
  }
}
