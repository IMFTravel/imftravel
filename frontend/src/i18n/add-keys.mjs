// Adds missing top-level keys to the per-language files.
// Usage: node src/i18n/add-keys.mjs batch.json
// batch.json: { "fr": { "retrySearch": "…", "operatedBy": "exploité par {name}" }, … }
// A value containing {name} becomes a template function, as in the English source.
import { readFileSync, writeFileSync } from 'node:fs';

const FN_KEYS = new Set(['operatedBy', 'ticketedBy']);
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

const batch = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let added = 0;

for (const [code, keys] of Object.entries(batch)) {
  const file = new URL(`./langs/${code}.js`, import.meta.url);
  let src = readFileSync(file, 'utf8');
  const lines = [];
  for (const [key, value] of Object.entries(keys)) {
    if (new RegExp(`^\\s{2}${key}:`, 'm').test(src)) continue;   // already there
    lines.push(FN_KEYS.has(key)
      ? `  ${key}: (name) => \`${esc(value).replace('{name}', '${name}')}\`,`
      : `  ${key}: \`${esc(value)}\`,`);
  }
  if (!lines.length) continue;
  const at = src.lastIndexOf('};');
  if (at < 0) throw new Error(`${code}: no closing brace`);
  src = src.slice(0, at) + lines.join('\n') + '\n' + src.slice(at);
  writeFileSync(file, src);
  added += lines.length;
  console.log(`${code}: +${lines.length}`);
}
console.log(`total +${added}`);
