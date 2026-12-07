// Lists every t('...') string in src/ that has no Arabic entry in src/i18n/ar/*.js.
//   npm run check:i18n            -> all files
//   npm run check:i18n -- pages/pos pages/sales   -> only files whose path contains one of the arguments
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = path.resolve('src');
const filters = process.argv.slice(2);
const dict = {};
for (const f of fs.readdirSync(path.join(src, 'i18n/ar'))) {
  Object.assign(dict, (await import(pathToFileURL(path.join(src, 'i18n/ar', f)).href)).default);
}

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { if (f !== 'i18n') walk(p); } else if (/\.(jsx|js)$/.test(f)) files.push(p);
  }
})(src);

const re = /(?<![\w.$])t\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`)/g;
let missing = 0;
let used = 0;
for (const file of files) {
  const rel = path.relative(src, file).replace(/\\/g, '/');
  if (filters.length && !filters.some((f) => rel.includes(f))) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(re)) {
    const key = (m[1] ?? m[2] ?? m[3]).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, '\n');
    used++;
    if (!(key in dict)) { missing++; console.log(`${rel}: missing "${key}"`); }
  }
}
console.log(`\n${used} t() strings checked, ${missing} without an Arabic entry.`);
process.exit(missing ? 1 : 0);
