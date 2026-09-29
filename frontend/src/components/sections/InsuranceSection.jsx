import { useMemo, useState } from 'react';
import { TARIFCHECK, INSURANCE_PARTNER_LINKS } from '../../data/partners.js';
import {
  searchInsurance, INSURANCE_PRODUCTS, INSURANCE_GROUPS, INS_WHO, INS_AGE, INS_DEST, INS_PRICE, INS_ADDONS,
} from '../../data/mock.js';
import {
  inputStyle, card, titleStyle, subStyle, priceStyle, message, Field, Row, Button, Rating,
  DemoNote, PartnerLinks, money, localDate, daysBetween, fmtDate,
} from '../ui.jsx';

// Everything is picked from dropdown lists — no long rows of boxes to fill in —
// and only the fields the chosen product actually needs are shown.
export default function InsuranceSection({ t, onBook, onSearched }) {
  const [product, setProduct] = useState('platinum');
  const [who, setWho] = useState('couple');
  const [age, setAge] = useState('to40');
  const [dest, setDest] = useState('europe');
  const [tripCost, setTripCost] = useState(2000);
  const [start, setStart] = useState(localDate(14));
  const [end, setEnd] = useState(localDate(21));
  const [excess, setExcess] = useState(true);
  const [addon, setAddon] = useState('none');
  const [problem, setProblem] = useState('');
  const [query, setQuery] = useState(null);

  const p = INSURANCE_PRODUCTS.find((x) => x.key === product);
  const asks = (f) => p.ask.includes(f);

  function submit(e) {
    e.preventDefault();
    setProblem('');
    if (asks('dates') && end <= start) return setProblem(t.checkoutAfter);
    onSearched?.();
    setQuery({ product, who, age, dest, tripCost, excess, addon, start, end, days: asks('dates') ? daysBetween(start, end) : 365 });
  }

  const offers = useMemo(() => (query ? searchInsurance(query) : []), [query]);
  const select = (value, onChange, options) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
      {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={submit} onInput={() => problem && setProblem('')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label={t.insProduct}>
          <select value={product} onChange={(e) => { setProduct(e.target.value); setQuery(null); }} style={{ ...inputStyle, fontWeight: 600 }}>
            {INSURANCE_GROUPS.map((g) => (
              <optgroup key={g} label={t.insGroups[g]}>
                {INSURANCE_PRODUCTS.filter((x) => x.group === g).map((x) => (
                  <option key={x.key} value={x.key}>{t.insProducts[x.key]}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <div style={{ ...subStyle, marginTop: -6 }}>
          {t.insIncludes}: {p.parts.map((k) => t.insParts[k]).join(' · ')}
        </div>

        <Row>
          <Field label={t.insWho}>{select(who, setWho, INS_WHO.map((k) => [k, t.insWhoNames[k]]))}</Field>
          <Field label={t.insAge}>{select(age, setAge, INS_AGE.map((k) => [k, t.insAgeNames[k]]))}</Field>
          <Field label={t.insDest}>{select(dest, setDest, INS_DEST.map((k) => [k, t.insDestNames[k]]))}</Field>
        </Row>

        <Row>
          {asks('tripCost') && (
            <Field label={p.group === 'event' ? t.eventCost : t.tripCost}>
              {select(tripCost, (v) => setTripCost(+v), INS_PRICE.map((v) => [v, `${t.upToPrice} ${money(t, v)}`]))}
            </Field>
          )}
          {asks('dates') && (
            <>
              <Field label={t.tripStart}>
                <input type="date" required min={localDate(0)} value={start}
                  onChange={(e) => { setStart(e.target.value); if (end <= e.target.value) setEnd(localDate(1, e.target.value)); }} style={inputStyle} />
              </Field>
              <Field label={t.tripEnd}>
                <input type="date" required min={localDate(1, start)} value={end} onChange={(e) => setEnd(e.target.value)} style={inputStyle} />
              </Field>
            </>
          )}
          {asks('eventDate') && (
            <Field label={t.eventDate}>
              <input type="date" required min={localDate(0)} value={start} onChange={(e) => setStart(e.target.value)} style={inputStyle} />
            </Field>
          )}
        </Row>

        <Row>
          <Field label={t.insExcess}>{select(excess ? 'with' : 'without', (v) => setExcess(v === 'with'), [['with', t.withExcess], ['without', t.withoutExcess]])}</Field>
          {p.group !== 'event' && (
            <Field label={t.insAddon}>{select(addon, setAddon, INS_ADDONS.map((k) => [k, t.insAddonNames[k]]))}</Field>
          )}
        </Row>

        {problem && <div role="alert" style={{ ...message, color: '#ffb070', padding: 0 }}>{problem}</div>}
        <Button type="submit">{t.compareIns}</Button>
      </form>

      {query && (
        <>
          <PartnerLinks t={t} partner={TARIFCHECK.name} links={INSURANCE_PARTNER_LINKS} />
          <DemoNote t={t} />
          {offers.map((o, i) => (
            <div key={o.id} style={{ ...card, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center',
              ...(i === 0 ? { borderColor: 'rgba(96,208,160,0.45)' } : {}) }}>
              <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                <div style={{ fontSize: 11, color: '#8fc4ff', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t.insProducts[o.product]}</div>
                <div style={titleStyle}>{o.insurer}</div>
                <div style={{ ...subStyle, color: '#9fe3c3' }}>{o.parts.map((k) => `✓ ${t.insParts[k]}`).join('   ')}</div>
                <div style={subStyle}>{t.excess(o.excess)}{query.addon !== 'none' ? ` · + ${t.insAddonNames[query.addon]}` : ''}</div>
                <Rating value={o.rating} />
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                <div>
                  <div style={priceStyle}>{money(t, o.price)}</div>
                  <div style={subStyle}>{p.annual ? t.perYear : t.perTrip} · {t.insWhoNames[query.who]}</div>
                </div>
                <Button onClick={() => onBook({
                  kind: 'insurance',
                  title: `${t.insProducts[o.product]} — ${o.insurer}`,
                  subtitle: `${t.insWhoNames[query.who]} · ${t.insDestNames[query.dest]} · ${t.excess(o.excess)}`,
                  lines: asks('dates')
                    ? [[t.tripStart, fmtDate(t, query.start)], [t.tripEnd, fmtDate(t, query.end)]]
                    : [[t.insValidFrom, fmtDate(t, localDate(1))]],
                  total: o.price,
                })}>{t.select}</Button>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
