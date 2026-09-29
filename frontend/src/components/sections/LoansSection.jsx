import { useMemo, useState } from 'react';
import { searchLoans, searchMortgages, LOAN_KINDS, PROPERTY_KINDS, FIXED_YEARS } from '../../data/mock.js';
import { TARIFCHECK, LOAN_PARTNER_LINKS } from '../../data/partners.js';
import { inputStyle, card, titleStyle, subStyle, priceStyle, Field, Row, Button, DemoNote, PartnerLinks, money } from '../ui.jsx';

const TERMS = [12, 24, 36, 48, 60, 72, 84, 96, 120];
const REPAY = [1, 1.5, 2, 2.5, 3, 4, 5];
const pct = (t, v) => new Intl.NumberFormat(t.locale, { style: 'percent', minimumFractionDigits: 2 }).format(v / 100);
const clamp = (v, lo, hi, step) => Math.min(hi, Math.max(lo, Math.round((+v || lo) / step) * step));

// Consumer loans and real-estate financing (mortgages). Consumer loans come from
// Tarifcheck later (their calculators, styled as ours); all numbers here are samples.
export default function LoansSection({ t, onBook, onSearched }) {
  const [kind, setKind] = useState('installment');
  const isProperty = LOAN_KINDS.find((k) => k.key === kind).group === 'property';
  const hasPrice = kind === 'purchase' || kind === 'newBuild';

  // consumer
  const [amount, setAmount] = useState(10000);
  const [months, setMonths] = useState(48);
  // property
  const [propKind, setPropKind] = useState('flat');
  const [use, setUse] = useState('own');
  const [price, setPrice] = useState(400000);
  const [equity, setEquity] = useState(80000);
  const [loanWish, setLoanWish] = useState(250000);   // follow-up / forward / equity release
  const [fixedYears, setFixedYears] = useState(10);
  const [repayPct, setRepayPct] = useState(2);

  const [query, setQuery] = useState(null);

  function submit(e) {
    e.preventDefault();
    onSearched?.();
    if (!isProperty) return setQuery({ kind, amount: clamp(amount, 1000, 100000, 500), months, purpose: kind });
    setQuery({
      kind, propKind, use, fixedYears, repayPct,
      price: hasPrice ? clamp(price, 20000, 5000000, 1000) : clamp(loanWish, 10000, 5000000, 1000),
      equity: hasPrice ? clamp(equity, 0, 5000000, 1000) : 0,
    });
  }

  const offers = useMemo(() => {
    if (!query) return [];
    return query.price !== undefined ? searchMortgages(query) : searchLoans(query);
  }, [query]);

  const selectRow = (value, onChange, options) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
      {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
  );
  const euroInput = (value, set, lo, hi, step) => (
    <input type="number" min={lo} max={hi} step={step} value={value}
      onChange={(e) => set(e.target.value)} onBlur={() => set(clamp(value, lo, hi, step))} style={inputStyle} />
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label={t.loanKind}>
          <select value={kind} onChange={(e) => { setKind(e.target.value); setQuery(null); }} style={{ ...inputStyle, fontWeight: 600 }}>
            {['consumer', 'property'].map((g) => (
              <optgroup key={g} label={t.loanGroups[g]}>
                {LOAN_KINDS.filter((k) => k.group === g).map((k) => <option key={k.key} value={k.key}>{t.loanKinds[k.key]}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>

        {!isProperty && (
          <>
            <Field label={`${t.loanAmount}: ${money(t, clamp(amount, 1000, 100000, 500))}`}>
              <input type="range" min={1000} max={100000} step={500} value={clamp(amount, 1000, 100000, 500)}
                onChange={(e) => setAmount(+e.target.value)} style={{ width: '100%' }} />
            </Field>
            <Row>
              <Field label={t.loanAmount}>{euroInput(amount, setAmount, 1000, 100000, 500)}</Field>
              <Field label={t.loanTerm}>{selectRow(months, (v) => setMonths(+v), TERMS.map((m) => [m, t.months(m)]))}</Field>
            </Row>
          </>
        )}

        {isProperty && (
          <>
            <Row>
              <Field label={t.propertyKind}>{selectRow(propKind, setPropKind, PROPERTY_KINDS.map((k) => [k, t.propertyKinds[k]]))}</Field>
              <Field label={t.propertyUse}>{selectRow(use, setUse, [['own', t.useOwn], ['rent', t.useRent]])}</Field>
            </Row>
            <Row>
              {hasPrice ? (
                <>
                  <Field label={kind === 'newBuild' ? t.buildCost : t.purchasePrice}>{euroInput(price, setPrice, 20000, 5000000, 1000)}</Field>
                  <Field label={t.equity}>{euroInput(equity, setEquity, 0, 5000000, 1000)}</Field>
                </>
              ) : (
                <Field label={kind === 'equityRelease' ? t.loanWish : t.remainingDebt}>{euroInput(loanWish, setLoanWish, 10000, 5000000, 1000)}</Field>
              )}
            </Row>
            <Row>
              <Field label={t.fixedRate}>{selectRow(fixedYears, (v) => setFixedYears(+v), FIXED_YEARS.map((y) => [y, t.years(y)]))}</Field>
              <Field label={t.repayment}>{selectRow(repayPct, (v) => setRepayPct(+v), REPAY.map((r) => [r, pct(t, r)]))}</Field>
            </Row>
          </>
        )}

        <Button type="submit">{t.compareLoans}</Button>
      </form>

      {query && (
        <>
          <PartnerLinks t={t} partner={TARIFCHECK.name} links={LOAN_PARTNER_LINKS} />
          <DemoNote t={t} />
          {query.price !== undefined && offers[0] && (
            <div style={{ ...subStyle, textAlign: 'center' }}>
              {t.loanNeeded}: <b style={{ color: '#dcefff' }}>{money(t, offers[0].loan)}</b>
              {offers[0].extras > 0 && <> · {t.buyingCosts}: {money(t, offers[0].extras)}</>}
            </div>
          )}
          {offers.map((o, i) => (
            <div key={o.id} style={{ ...card, display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center',
              ...(i === 0 ? { borderColor: 'rgba(96,208,160,0.45)' } : {}) }}>
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={titleStyle}>{o.bank}</div>
                {'rate' in o ? (
                  <>
                    <div style={subStyle}>
                      {t.nomRate} <b style={{ color: '#dcefff' }}>{pct(t, o.rate)}</b> · {t.effRate} {pct(t, o.eff)} · {t.years(o.fixedYears)}
                    </div>
                    <div style={subStyle}>{t.restDebt(o.fixedYears)}: {money(t, o.rest)}</div>
                    <div style={{ fontSize: 12, color: '#7fe0b4' }}>
                      {[o.specialRepayment && t.specialRepayment, o.rateChange && t.rateChange].filter(Boolean).map((x) => `✓ ${x}`).join('   ')}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={subStyle}>
                      {t.effRate} <b style={{ color: '#dcefff' }}>{pct(t, o.eff)}</b> · {t.nomRate} {pct(t, o.nominal)}
                    </div>
                    <div style={subStyle}>{t.totalCost}: {money(t, o.total)}</div>
                    <div style={{ fontSize: 12, color: '#7fe0b4' }}>
                      {[o.instantDecision && t.instantDecision, o.specialRepayment && t.specialRepayment].filter(Boolean).map((x) => `✓ ${x}`).join('   ')}
                    </div>
                  </>
                )}
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                <div>
                  <div style={priceStyle}>{money(t, o.monthly)}</div>
                  <div style={subStyle}>{t.monthly}{'rate' in o ? '' : ` · ${t.months(query.months)}`}</div>
                </div>
                <Button onClick={() => onBook({
                  kind: 'loan',
                  title: o.bank,
                  subtitle: 'rate' in o
                    ? `${t.loanKinds[query.kind]} · ${t.propertyKinds[query.propKind]} · ${t.years(o.fixedYears)}`
                    : `${t.loanKinds[query.kind]} · ${t.months(query.months)}`,
                  lines: 'rate' in o
                    ? [[t.loanNeeded, money(t, o.loan)], [t.nomRate, pct(t, o.rate)], [t.monthly, money(t, o.monthly)]]
                    : [[t.loanAmount, money(t, query.amount)], [t.effRate, pct(t, o.eff)], [t.monthly, money(t, o.monthly)]],
                  total: 'rate' in o ? o.loan : o.total,
                })}>{t.apply}</Button>
              </div>
            </div>
          ))}
          <div style={{ ...subStyle, textAlign: 'center' }}>{isProperty ? t.mortgageNote : t.loanNote}</div>
          {/* § 17 PAngV: naming a rate obliges us to show a representative example. */}
          {!isProperty && t.loanExample && (
            <div style={{ ...subStyle, fontSize: 12, lineHeight: 1.5, textAlign: 'center', opacity: 0.85 }}>
              {t.loanExample}
            </div>
          )}
        </>
      )}
    </div>
  );
}
