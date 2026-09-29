import { useEffect, useState } from 'react';
import { DuffelPayments } from '@duffel/components';
import { inputStyle, card, titleStyle, subStyle, priceStyle, message, Field, Row, Button, Chip, DemoNote, money } from './ui.jsx';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

// One checkout for every section, in three steps: details → payment → confirmation.
// In the live version the payment step is the provider's own payment API (Booking
// Demand API orders, Duffel Payments…) or our Stripe where the provider has none —
// the guest never leaves our page. In this preview nothing is charged and no card
// data can be typed in: the card form shows a fixed test card.
export default function Checkout({ item, t, onBack, onDone }) {
  const isLoan = item.kind === 'loan';
  const isVip = item.kind === 'vip';
  const isRequest = isLoan || !!item.request;           // requests have no payment step
  const travelers = item.travelers || [];            // flights: one name per passenger
  const [step, setStep] = useState('details');         // details | payment | paying | done
  const [form, setForm] = useState({ first: '', last: '', email: '', phone: '', notes: '' });
  const [names, setNames] = useState(travelers.map(() => ({ first: '', last: '', born: '', gender: 'm' })));
  // A flight offer is booked for real at the airline: Duffel needs each traveller's
  // date of birth and gender, and a phone number in +49… form.
  const booksFlight = !!item.offerId;
  const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const [method, setMethod] = useState('card');
  const [terms, setTerms] = useState(false);
  const [problem, setProblem] = useState('');
  const [ref, setRef] = useState(null);
  const [confirmed, setConfirmed] = useState(false);   // live mode: explicit second step
  const [intent, setIntent] = useState(null);
  const [expired, setExpired] = useState(false);  // the fare is gone: searching again is the only way on          // Duffel payment intent: id + client token

  // Open a payment for exactly this fare as soon as a flight reaches the payment step.
  useEffect(() => {
    if (!booksFlight || step !== 'payment' || intent) return;
    let alive = true;
    fetch(`${API_BASE}/api/search/payment-intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: String(item.total), currency: item.currency || 'EUR' }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => alive && j?.data?.clientToken && setIntent(j.data))
      .catch(() => {});                                 // no card form: fall back to the test flow
    return () => { alive = false; };
  }, [booksFlight, step, intent, item.total, item.currency]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function toPayment(e) {
    e.preventDefault();
    if (!e.currentTarget.checkValidity() || !terms) return setProblem(t.required);
    if (isRequest) return finish();
    setProblem('');
    setStep('payment');
  }

  function finish(bookingRef) {
    setRef(bookingRef || `IMF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
    setStep('done');
  }

  // Duffel's form charged the card. Now book: the server confirms that payment and
  // buys the ticket from it, so money in and ticket out happen in one step.
  async function afterCardPaid() {
    setStep('paying');
    try {
      await sendOrder(intent.id);
    } catch (err) {
      setStep('payment');
      const gone = err.message === 'offer_expired';
      setExpired(gone);
      setProblem(gone ? t.offerExpired : t.orderFailed);
    }
  }

  async function sendOrder(paymentIntentId) {
    const resp = await fetch(`${API_BASE}/api/search/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        offerId: item.offerId,
        paymentIntentId,
        lang: t.locale,          // the confirmation mail goes out in the language they booked in
        email: form.email,
        phone: form.phone.replace(/[\s()-]/g, ''),
        passengers: (item.paxIds || []).map((p, i) => ({
          id: p.id,
          givenName: names[i]?.first || form.first,
          familyName: names[i]?.last || form.last,
          bornOn: names[i]?.born,
          gender: names[i]?.gender || 'm',
        })),
      }),
    });
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(json.error || 'order_failed');
    finish(json.data?.bookingReference);
  }

  async function pay() {
    setProblem('');
    // Live mode issues a real ticket and charges real money: never on one click.
    if (item.live && !confirmed) return setProblem(t.confirmLive);
    if (!booksFlight) {                                // demo sections: no provider to call yet
      setStep('paying');
      return void setTimeout(() => finish(), 1400);
    }
    if (method === 'card' && intent) {                 // the card form has its own button
      return setProblem(t.cardPayFirst);
    }
    setStep('paying');                                 // test flow: book against our Duffel balance
    try {
      await sendOrder(null);
    } catch (err) {
      setStep('payment');
      const gone = err.message === 'offer_expired';
      setExpired(gone);
      setProblem(gone ? t.offerExpired : t.orderFailed);
    }
  }

  const steps = isRequest ? ['details', 'done'] : ['details', 'payment', 'done'];
  const current = step === 'paying' ? 'payment' : step;

  const Stepper = (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginRight: 40 }}>
      {steps.map((s, i) => {
        const reached = steps.indexOf(current) >= i;
        return (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700,
              background: reached ? 'rgba(40,140,110,0.5)' : 'rgba(255,255,255,0.06)',
              color: reached ? '#dffbee' : 'rgba(170,210,255,0.6)',
              border: `1px solid ${reached ? 'rgba(96,208,160,0.7)' : 'rgba(100,180,255,0.2)'}`,
            }}>{i + 1}</span>
            <span style={{ fontSize: 13, color: reached ? '#dcefff' : 'rgba(170,210,255,0.6)', fontWeight: s === current ? 700 : 500 }}>
              {t.checkoutSteps[s]}
            </span>
            {i < steps.length - 1 && <span style={{ color: 'rgba(170,210,255,0.35)', margin: '0 4px' }}>—</span>}
          </div>
        );
      })}
    </div>
  );

  if (step === 'done') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', textAlign: 'center', padding: '4px 0 12px' }}>
        <div style={{ alignSelf: 'stretch' }}>{Stepper}</div>
        <div style={{ fontSize: 44, color: '#7fe0b4' }}>✓</div>
        <div style={{ ...titleStyle, fontSize: 20 }}>{isVip ? t.vip.doneTitle : isLoan ? t.doneTitle : t.paidTitle}</div>
        <div style={subStyle}>
          {isVip ? t.vip.doneText(ref)
            : isLoan ? t.doneLoan(ref)
            : booksFlight ? t.flightBooked(ref, item.subtitle || '')
            : t.paidText(ref, money(t, item.total, item.currency), t.payMethods[method])}
        </div>
        <Summary item={item} t={t} extra={names.filter((n) => n.first || n.last).map((n) => `${n.first} ${n.last}`.trim())} />
        <Button onClick={onDone}>{t.newSearch}</Button>
      </div>
    );
  }

  if (step === 'payment' || step === 'paying') {
    const paying = step === 'paying';
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {Stepper}
        <Button kind="secondary" onClick={() => setStep('details')} disabled={paying} style={{ alignSelf: 'flex-start' }}>{t.backToDetails}</Button>
        {!booksFlight && <DemoNote t={t} />}
        <Summary item={item} t={t} />

        <div style={{ color: '#dcefff', fontWeight: 600 }}>{t.payment}</div>
        <div role="radiogroup" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(t.payMethods).map(([k, label]) => (
            <label key={k} style={{
              padding: '10px 14px', borderRadius: 10, cursor: 'pointer', fontSize: 13, fontWeight: 600,
              border: `1px solid ${method === k ? 'rgba(96,208,160,0.6)' : 'rgba(100,180,255,0.22)'}`,
              background: method === k ? 'rgba(40,140,110,0.22)' : 'rgba(255,255,255,0.04)',
              color: method === k ? '#bff5de' : '#bcdcff',
            }}>
              <input type="radio" name="pay" value={k} checked={method === k} onChange={() => setMethod(k)}
                disabled={paying} style={{ marginRight: 6, accentColor: '#3fbf8f' }} />
              {label}
            </label>
          ))}
        </div>

        {method === 'card' && intent ? (
          // Duffel's own card form: the card number goes straight to Duffel, never
          // through our server, and the airline is paid from that card.
          <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <DuffelPayments
              paymentIntentClientToken={intent.clientToken}
              onSuccessfulPayment={afterCardPaid}
              onFailedPayment={() => { setStep('payment'); setProblem(t.cardFailed); }}
            />
            <div style={{ ...subStyle, marginBottom: 0 }}>{item.live ? t.cardNote : t.testCardNote}</div>
          </div>
        ) : method === 'card' ? (
          <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Field label={t.cardNumber}><input readOnly value="4242 4242 4242 4242" style={{ ...inputStyle, opacity: 0.75 }} /></Field>
            <Row>
              <Field label={t.cardExpiry}><input readOnly value="12 / 30" style={{ ...inputStyle, opacity: 0.75 }} /></Field>
              <Field label={t.cardCvc}><input readOnly value="•••" style={{ ...inputStyle, opacity: 0.75 }} /></Field>
            </Row>
            <div style={{ ...subStyle, marginBottom: 0 }}>{t.testCardNote}</div>
          </div>
        ) : (
          <div style={{ ...card, ...subStyle, marginBottom: 0 }}>{t.walletNote(t.payMethods[method])}</div>
        )}
        <div style={subStyle}>🔒 {t.payNote}</div>
        {item.live && (
          <div style={{ ...card, borderColor: 'rgba(255,170,70,0.5)', background: 'rgba(60,35,5,0.5)' }}>
            <div style={{ color: '#ffc98a', fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{t.liveTitle}</div>
            <div style={{ ...subStyle, marginBottom: 10 }}>{t.liveNote}</div>
            <Chip checked={confirmed} onChange={setConfirmed}>{t.liveConfirm}</Chip>
          </div>
        )}
        {problem && <div role="alert" style={{ ...message, color: '#ffb070' }}>{problem}</div>}
        {/* A dead fare has two ways out: look again for the same trip, or start over. */}
        {expired && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button onClick={() => { onBack(); item.onRetry?.(); }}>{t.retrySearch}</Button>
            <Button kind="secondary" onClick={onDone}>{t.newSearch}</Button>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={subStyle}>{t.total}</div>
            <div style={{ ...priceStyle, fontSize: 22 }}>{money(t, item.total, item.currency)}</div>
          </div>
          <Button onClick={pay} disabled={paying || expired}>
            {paying ? t.paying : t.payNow(money(t, item.total, item.currency))}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={toPayment} noValidate onInput={() => problem && setProblem('')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {Stepper}
      <Button kind="secondary" onClick={onBack} style={{ alignSelf: 'flex-start' }}>{t.backToOffer}</Button>
      {!booksFlight && <DemoNote t={t} />}

      <div style={{ color: '#dcefff', fontWeight: 600 }}>{t.yourChoice}</div>
      <Summary item={item} t={t} />

      {travelers.length > 0 && (
        <>
          <div style={{ color: '#dcefff', fontWeight: 600 }}>{t.passengerNames}</div>
          <div style={{ ...subStyle, marginTop: -8 }}>{t.passengerNamesHint}</div>
          {travelers.map((label, i) => (
            <Row key={i}>
              <Field label={`${label} · ${t.firstName} *`}>
                <input required value={names[i].first} style={inputStyle}
                  onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? { ...n, first: e.target.value } : n)))} />
              </Field>
              <Field label={`${t.lastName} *`}>
                <input required value={names[i].last} style={inputStyle}
                  onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? { ...n, last: e.target.value } : n)))} />
              </Field>
              {/* The airline needs these two to issue the ticket. */}
              {booksFlight && (
                <>
                  <Field label={`${t.bornOn} *`} grow={0} style={{ minWidth: 150 }}>
                    <input required type="date" max={localToday} value={names[i].born} style={inputStyle}
                      onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? { ...n, born: e.target.value } : n)))} />
                  </Field>
                  <Field label={`${t.gender} *`} grow={0} style={{ minWidth: 120 }}>
                    <select value={names[i].gender} style={inputStyle}
                      onChange={(e) => setNames((ns) => ns.map((n, j) => (j === i ? { ...n, gender: e.target.value } : n)))}>
                      <option value="m">{t.genders.m}</option>
                      <option value="f">{t.genders.f}</option>
                    </select>
                  </Field>
                </>
              )}
            </Row>
          ))}
        </>
      )}

      <div style={{ color: '#dcefff', fontWeight: 600 }}>{t.contact}</div>
      <Row>
        <Field label={`${t.firstName} *`}><input required autoComplete="given-name" value={form.first} onChange={set('first')} style={inputStyle} /></Field>
        <Field label={`${t.lastName} *`}><input required autoComplete="family-name" value={form.last} onChange={set('last')} style={inputStyle} /></Field>
      </Row>
      <Row>
        <Field label={`${t.email} *`}><input required type="email" autoComplete="email" value={form.email} onChange={set('email')} style={inputStyle} /></Field>
        <Field label={`${t.phone} *`}>
          <input required type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} style={inputStyle}
            pattern={booksFlight ? '\\+[0-9 \\(\\)\\-]{7,20}' : undefined}
            placeholder={booksFlight ? '+49 711 1234567' : undefined} />
        </Field>
      </Row>
      <Field label={t.notes}>
        <textarea rows={2} value={form.notes} onChange={set('notes')} style={{ ...inputStyle, resize: 'vertical' }} />
      </Field>

      <Chip checked={terms} onChange={setTerms}>{t.acceptTerms} *</Chip>
      {problem && <div role="alert" style={{ ...message, color: '#ffb070', padding: 0 }}>{problem}</div>}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={subStyle}>{isVip ? t.vip.priceHint : t.total}</div>
          <div style={{ ...priceStyle, fontSize: 22 }}>{item.priceNote || money(t, item.total, item.currency)}</div>
        </div>
        <Button type="submit">{isRequest ? t.applyDemo : t.toPayment}</Button>
      </div>
    </form>
  );
}

function Summary({ item, t, extra = [] }) {
  return (
    <div style={{ ...card, display: 'flex', gap: 12, alignItems: 'center', width: '100%', textAlign: 'left' }}>
      {item.image && <img src={item.image} alt="" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 8 }} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={titleStyle}>{item.title}</div>
        {item.subtitle && <div style={subStyle}>{item.subtitle}</div>}
        {item.lines.map(([k, v], i) => (
          <div key={i} style={subStyle}>{k ? `${k}: ` : ''}{v}</div>
        ))}
        {extra.length > 0 && <div style={subStyle}>{t.passengerNames}: {extra.join(', ')}</div>}
      </div>
      <div style={priceStyle}>{item.priceNote || money(t, item.total, item.currency)}</div>
    </div>
  );
}
