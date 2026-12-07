// Dev-only check: every API path literal used in src/ must be documented in docs/API.md.
// Static segments must appear in the contract; "${...}" interpolations stand for ids.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const contract = readFileSync(new URL('../../docs/API.md', import.meta.url), 'utf8');
const documented = new Set([...contract.matchAll(/\/([a-z][a-z-]*)/g)].map((m) => m[1]));
const resources = new Set([...contract.matchAll(/`(?:GET |POST |PATCH |DELETE )?\/([a-z-]+)/g)].map((m) => m[1]));

const files = [];
const walk = (dir) => readdirSync(dir).forEach((name) => {
  const full = join(dir, name);
  statSync(full).isDirectory() ? walk(full) : /\.jsx?$/.test(name) && files.push(full);
});
walk(new URL('../src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

const problems = [];
let checked = 0;
files.forEach((file) => {
  const text = readFileSync(file, 'utf8');
  [...text.matchAll(/['"`](\/[a-z][a-z-]*(?:\/[^'"`\s]*)?)['"`]/g)].forEach(([, raw]) => {
    const [first] = raw.slice(1).split('/');
    if (first === 'api' || !resources.has(first) || /^\/(login|forgot-password|reset-password)$/.test(raw) && file.includes('App.jsx')) return;
    if (file.includes('nav.js') || file.includes('App.jsx') || /navigate|to=|Link/.test(text.split(raw)[0].slice(-40))) return;
    checked += 1;
    const segments = raw.slice(1).split('?')[0].split('/').filter((s) => s && !s.startsWith('${'));
    const unknown = segments.filter((s) => !documented.has(s));
    if (unknown.length) problems.push(`${file}: ${raw} -> not in API.md: ${unknown.join(', ')}`);
  });
});

console.log(`Checked ${checked} API path literals in ${files.length} files.`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All API paths are documented in docs/API.md.');
