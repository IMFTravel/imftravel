// Adds missing keys to the per-language files.
// Usage: node src/i18n/add-keys.mjs batch.json
// batch.json: { "fr": { "retrySearch": "…", "partnerLinks.flug": "…" }, … }
// A dotted key goes into that nested object, which must already exist.
// A value containing {name} becomes a template function, as in the English source.
import { readFileSync, writeFileSync } from 'node:fs';

const FN_KEYS = new Set(['operatedBy', 'ticketedBy', 'poweredBy']);
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
const body = (key, value) => (FN_KEYS.has(key)
  ? `(name) => \`${esc(value).replace('{name}', '${name}')}\``
  : `\`${esc(value)}\``);

const batch = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let added = 0;

for (const [code, keys] of Object.entries(batch)) {
  const file = new URL(`./langs/${code}.js`, import.meta.url);
  let src = readFileSync(file, 'utf8');
  const top = [];

  for (const [path, value] of Object.entries(keys)) {
    const [parent, child] = path.split('.');
    if (child) {
      // Into an existing nested object, right after its opening brace.
      if (new RegExp(`${parent}:\\s*\\{[^}]*\\b${child}:`).test(src)) continue;
      const open = new RegExp(`(${parent}:\\s*\\{)`);
      if (!open.test(src)) throw new Error(`${code}: no object ${parent}`);
      src = src.replace(open, `$1 ${child}: ${body(child, value)},`);
      added++;
    } else {
      if (new RegExp(`^\\s{2}${parent}:`, 'm').test(src)) continue;
      top.push(`  ${parent}: ${body(parent, value)},`);
    }
  }

  if (top.length) {
    const at = src.lastIndexOf('};');
    if (at < 0) throw new Error(`${code}: no closing brace`);
    src = src.slice(0, at) + top.join('\n') + '\n' + src.slice(at);
    added += top.length;
  }
  writeFileSync(file, src);
  console.log(`${code}: ok`);
}
console.log(`total +${added}`);
