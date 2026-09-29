// All languages of the site: the three hand-written ones (DE/EN/RU) plus every
// file in langs/. A language only has to translate what it translates — anything
// missing falls back to English, so a half-finished file never shows a blank label.
import { translations } from './translations.js';

const files = import.meta.glob('./langs/*.js', { eager: true });

// Region order of the language menu: Europe, Eurasia, Asia, Middle East.
const ORDER = [
  'DE', 'EN', 'RU',
  'FR', 'ES', 'IT', 'PT', 'NL', 'SV', 'DA', 'NO', 'FI', 'ET', 'LV', 'LT',
  'PL', 'CS', 'SK', 'SL', 'HR', 'SR', 'HU', 'RO', 'BG', 'EL', 'UK', 'TR',
  'KK', 'UZ', 'AZ', 'KA', 'HY',
  'ZH', 'JA', 'KO', 'HI', 'TH', 'VI', 'ID', 'MS', 'AR',
];

// Flag shown next to the language: the country the language is most read in.
export const FLAGS = {
  DE: 'de', EN: 'gb', RU: 'ru', FR: 'fr', ES: 'es', IT: 'it', PT: 'pt', NL: 'nl',
  SV: 'se', DA: 'dk', NO: 'no', FI: 'fi', ET: 'ee', LV: 'lv', LT: 'lt', PL: 'pl',
  CS: 'cz', SK: 'sk', SL: 'si', HR: 'hr', SR: 'rs', HU: 'hu', RO: 'ro', BG: 'bg',
  EL: 'gr', UK: 'ua', TR: 'tr', KK: 'kz', UZ: 'uz', AZ: 'az', KA: 'ge', HY: 'am',
  ZH: 'cn', JA: 'jp', KO: 'kr', HI: 'in', TH: 'th', VI: 'vn', ID: 'id', MS: 'my',
  AR: 'ae',
};

const NAMES = { DE: 'Deutsch', EN: 'English', RU: 'Русский' };

const fill = (base, part) => {
  const out = { ...base };
  for (const [k, v] of Object.entries(part)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && typeof base[k] === 'object'
      ? fill(base[k], v)
      : v;
  }
  return out;
};

export const langs = { ...translations };
for (const [path, mod] of Object.entries(files)) {
  const code = path.slice(8, -3).toUpperCase();          // ./langs/fr.js → FR
  langs[code] = fill(translations.EN, mod.default);
}
for (const [code, name] of Object.entries(NAMES)) langs[code].langName = name;

export const LANG_CODES = [
  ...ORDER.filter((c) => langs[c]),
  ...Object.keys(langs).filter((c) => !ORDER.includes(c)),
];

// Browser language → our code, e.g. "pt-BR" → PT, "zh-Hans" → ZH. German if unknown.
export function detectLang() {
  for (const tag of navigator.languages || [navigator.language || '']) {
    const code = tag.slice(0, 2).toUpperCase();
    if (langs[code]) return code;
  }
  return 'DE';
}
