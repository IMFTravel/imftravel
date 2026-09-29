// Checks every language file in langs/ against English: same keys, working functions.
// Run: node src/i18n/check.mjs [code…]
import { readdirSync } from 'node:fs';
import { translations } from './translations.js';

const en = translations.EN;
const party = { adults: 2, childAges: [5, 9], pets: { count: 2, kind: 'dog' }, minor: true, assist: true };
const probes = [[1], [2], [5], [21], ['X', 'Y', 'Z'], [party], [3, 'X'], ['2026-10-01', 'X']];
const want = process.argv.slice(2);
let bad = 0;

function walk(ref, obj, path, code, same) {
  for (const k of Object.keys(ref)) {
    const p = `${path}${k}`, r = ref[k], o = obj?.[k];
    if (o === undefined) { console.log(`${code}: missing ${p}`); bad++; continue; }
    if (typeof r === 'function') {
      if (typeof o !== 'function') { console.log(`${code}: ${p} must be a function`); bad++; continue; }
      for (const args of probes) {
        let er; try { er = r(...args); } catch { continue; }
        if (typeof er !== 'string') continue;
        try {
          const out = o(...args);
          if (typeof out !== 'string' || !out || /undefined|NaN|\[object/.test(out)) { console.log(`${code}: ${p}(${JSON.stringify(args)}) → ${out}`); bad++; }
        } catch (e) { console.log(`${code}: ${p} throws: ${e.message}`); bad++; }
        break;
      }
    } else if (r && typeof r === 'object') walk(r, o, `${p}.`, code, same);
    else if (typeof r === 'string' && o === r && r.length > 3 && !/^IMF|^https?:/.test(r)) same.push(p);
  }
}

const files = readdirSync(new URL('./langs/', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'index.js');
for (const f of files) {
  const code = f.replace('.js', '').toUpperCase();
  if (want.length && !want.map((w) => w.toUpperCase()).includes(code)) continue;
  const mod = (await import(`./langs/${f}`)).default;
  const same = [];
  const before = bad;
  walk(en, mod, '', code, same);
  if (!mod.locale || !mod.langName) { console.log(`${code}: needs locale and langName`); bad++; }
  console.log(`${code}: ${bad === before ? 'OK' : 'ERRORS'}${same.length ? ` · same as English (${same.length}): ${same.slice(0, 12).join(', ')}` : ''}`);
}
process.exit(bad ? 1 : 0);
