// Runtime sanity check for the newly filled keys: node src/i18n/verify.mjs
import { readdirSync } from 'node:fs';
const STR = ['retrySearch','terms','imprint','privacy','liveTitle','liveNote','liveConfirm',
  'confirmLive','cardNote','cardFailed','cardIncomplete','cardPayFirst','popularDestinations','loanExample'];
const bad = [];
let n = 0;
for (const f of readdirSync(new URL('./langs', import.meta.url))) {
  const t = (await import(new URL(`./langs/${f}`, import.meta.url))).default;
  for (const k of STR) if (typeof t[k] !== 'string' || !t[k].length) bad.push(`${f}:${k}`);
  for (const k of ['operatedBy', 'ticketedBy']) {
    if (typeof t[k] !== 'function' || !t[k]('Lufthansa').includes('Lufthansa')) bad.push(`${f}:${k}`);
  }
  n++;
}
console.log(`языков: ${n}`);
console.log(bad.length ? 'ПРОБЛЕМЫ: ' + bad.join(', ') : 'все 16 ключей корректны во всех языках');
const fr = (await import(new URL('./langs/fr.js', import.meta.url))).default;
const ja = (await import(new URL('./langs/ja.js', import.meta.url))).default;
console.log('fr operatedBy:', fr.operatedBy('ITA'), '| ja retrySearch:', ja.retrySearch);
