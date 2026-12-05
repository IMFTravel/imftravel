// Runtime sanity check for the newly filled keys: node src/i18n/verify.mjs
import { readdirSync } from 'node:fs';
const STR = ['retrySearch','terms','imprint','privacy','liveTitle','liveNote','liveConfirm',
  'confirmLive','cardNote','cardFailed','cardIncomplete','cardPayFirst','loanExample'];
// Labels of the partner links — every one of these is rendered on the site.
const SUB = ['flug', 'hotel', 'mietwagen', 'pauschalreise', 'girokonto', 'kreditkarte',
  'kredit', 'baufinanzierung', 'krankenzusatz', 'haftpflicht', 'kfz', 'motorrad'];
const bad = [];
let n = 0;
for (const f of readdirSync(new URL('./langs', import.meta.url))) {
  const t = (await import(new URL(`./langs/${f}`, import.meta.url))).default;
  for (const k of STR) if (typeof t[k] !== 'string' || !t[k].length) bad.push(`${f}:${k}`);
  if (typeof t.partnerOnly !== 'string' || !t.partnerOnly.length) bad.push(`${f}:partnerOnly`);
  for (const k of SUB) if (typeof t.partnerLinks?.[k] !== 'string') bad.push(`${f}:partnerLinks.${k}`);
  for (const k of ['operatedBy', 'ticketedBy', 'poweredBy']) {
    if (typeof t[k] !== 'function' || !t[k]('Lufthansa').includes('Lufthansa')) bad.push(`${f}:${k}`);
  }
  n++;
}
console.log(`языков: ${n}`);
console.log(bad.length ? 'ПРОБЛЕМЫ: ' + bad.join(', ') : 'все ключи корректны во всех языках');
const fr = (await import(new URL('./langs/fr.js', import.meta.url))).default;
const ja = (await import(new URL('./langs/ja.js', import.meta.url))).default;
console.log('fr operatedBy:', fr.operatedBy('ITA'), '| ja retrySearch:', ja.retrySearch);
