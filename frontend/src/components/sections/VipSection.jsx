import { useState } from 'react';
import { VIP_SERVICES, VIP_OFFERS } from '../../data/mock.js';
import AirportInput from '../AirportInput.jsx';
import {
  inputStyle, card, titleStyle, subStyle, priceStyle, message, Field, Row, Button, Chip, DemoNote, money, localDate, fmtDate, Segmented,
} from '../ui.jsx';

const GOLD = '#f3d58b';
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// VIP works on request: the guest describes the wish, a personal advisor answers
// with a tailored offer. Each tile opens its own short request form plus sample
// offers laid out the way specialist services show them.
export default function VipSection({ t, onBook }) {
  const [service, setService] = useState(null);
  const v = t.vip;

  if (!service) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center' }}>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.06em', color: GOLD }}>{t.vipTitle}</div>
        <div style={subStyle}>{v.intro}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {VIP_SERVICES.map((s) => (
            <button key={s} type="button" onClick={() => setService(s)} style={{
              ...card, cursor: 'pointer', borderColor: 'rgba(243,213,139,0.3)', color: '#f6e6bd',
              fontWeight: 600, fontSize: 15, padding: 0, overflow: 'hidden', fontFamily: 'inherit', textAlign: 'center',
            }}>
              <img src={VIP_OFFERS[s][0].image} alt="" style={{ width: '100%', height: 90, objectFit: 'cover', display: 'block', opacity: 0.85 }} />
              <div style={{ padding: '12px 10px 14px' }}>
                {v.services[s]}
                <div style={{ ...subStyle, marginTop: 6, color: 'rgba(243,213,139,0.7)' }}>{v.open} →</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <VipService key={service} service={service} t={t} onBack={() => setService(null)} onBook={onBook} />;
}

function VipService({ service, t, onBack, onBook }) {
  const v = t.vip;
  const [f, setF] = useState({
    from: null, to: null, date: localDate(14), back: '', pax: 4,
    region: 'riviera', weeks: 1, place: '', checkOut: localDate(21), features: [],
    dropoff: '', mode: 'transfer', hours: 4, time: '10:00', topic: 'dining', notes: '',
  });
  const [problem, setProblem] = useState('');
  const set = (k) => (val) => setF((s) => ({ ...s, [k]: val }));
  const sel = (k, options) => (
    <select value={f[k]} onChange={(e) => set(k)(typeof f[k] === 'number' ? +e.target.value : e.target.value)} style={inputStyle}>
      {options.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
    </select>
  );
  const date = (k, min = localDate(0)) => (
    <input type="date" min={min} value={f[k]} onChange={(e) => set(k)(e.target.value)} style={inputStyle} />
  );

  // What the advisor needs to know, as summary lines for the request.
  function requestLines() {
    switch (service) {
      case 'jet': return [
        [v.route, `${f.from?.iataCode} → ${f.to?.iataCode}`],
        [v.date, `${fmtDate(t, f.date)}${f.back ? ` · ${v.returnFlight} ${fmtDate(t, f.back)}` : ''}`],
        [v.passengers, String(f.pax)],
      ];
      case 'yacht': return [[v.region, v.regions[f.region]], [v.start, fmtDate(t, f.date)], [v.duration, v.weeks(f.weeks)], [v.guests, String(f.pax)]];
      case 'villa': return [[v.destination, f.place], [v.stay, `${fmtDate(t, f.date)} – ${fmtDate(t, f.checkOut)}`], [v.guests, String(f.pax)],
        ...(f.features.length ? [[v.wishes, f.features.map((x) => v.features[x]).join(', ')]] : [])];
      case 'concierge': return [[v.city, f.place], [v.date, fmtDate(t, f.date)], [v.topic, v.topics[f.topic]]];
      default: return [[v.pickup, f.place], f.mode === 'transfer' ? [v.dropoff, f.dropoff] : [v.duration, v.hoursN(f.hours)],
        [v.date, `${fmtDate(t, f.date)} ${f.time}`]];
    }
  }

  function missing() {
    if (service === 'jet') return !f.from || !f.to ? v.needRoute : '';
    if (service === 'yacht') return '';
    if (!f.place.trim()) return v.needPlace;
    if (service === 'chauffeur' && f.mode === 'transfer' && !f.dropoff.trim()) return v.needDropoff;
    return '';
  }

  function request(offer) {
    const m = missing();
    if (m) { setProblem(m); return; }
    onBook({
      kind: 'vip', request: true,
      image: offer.image,
      title: offer.model || v.concierge[offer.cls],
      subtitle: v.services[service],
      lines: requestLines(),
      total: offer.price,
      priceNote: offer.price ? `${v.from} ${money(t, offer.price)} ${v.units[offer.unit]}` : v.onRequest,
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onInput={() => problem && setProblem('')}>
      <Button kind="secondary" onClick={onBack} style={{ alignSelf: 'flex-start' }}>← {t.vipTitle}</Button>
      <div style={{ fontSize: 20, fontWeight: 700, color: GOLD }}>{v.services[service]}</div>
      <div style={{ ...subStyle, marginTop: -8 }}>{v.blurb[service]}</div>

      {service === 'jet' && (
        <>
          <Row>
            <AirportInput value={f.from} onChange={set('from')} label={t.flightOrigin} t={t} />
            <AirportInput value={f.to} onChange={set('to')} label={t.flightDestination} t={t} />
          </Row>
          <Row>
            <Field label={v.date}>{date('date')}</Field>
            <Field label={`${v.returnFlight} (${v.optional})`}>{date('back', f.date)}</Field>
            <Field label={v.passengers} grow={0} style={{ minWidth: 110 }}>{sel('pax', range(1, 16).map((n) => [n, n]))}</Field>
          </Row>
        </>
      )}

      {service === 'yacht' && (
        <Row>
          <Field label={v.region}>{sel('region', Object.entries(v.regions))}</Field>
          <Field label={v.start}>{date('date')}</Field>
          <Field label={v.duration} grow={0} style={{ minWidth: 130 }}>{sel('weeks', range(1, 4).map((n) => [n, v.weeks(n)]))}</Field>
          <Field label={v.guests} grow={0} style={{ minWidth: 90 }}>{sel('pax', range(1, 12).map((n) => [n, n]))}</Field>
        </Row>
      )}

      {service === 'villa' && (
        <>
          <Row>
            <Field label={v.destination}>
              <input value={f.place} onChange={(e) => set('place')(e.target.value)} placeholder={v.villaPlaceholder} style={inputStyle} />
            </Field>
            <Field label={v.guests} grow={0} style={{ minWidth: 90 }}>{sel('pax', range(1, 20).map((n) => [n, n]))}</Field>
          </Row>
          <Row>
            <Field label={t.hotelCheckIn}>{date('date')}</Field>
            <Field label={t.hotelCheckOut}>{date('checkOut', localDate(1, f.date))}</Field>
          </Row>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {Object.keys(v.features).map((k) => (
              <Chip key={k} checked={f.features.includes(k)}
                onChange={(on) => set('features')(on ? [...f.features, k] : f.features.filter((x) => x !== k))}>{v.features[k]}</Chip>
            ))}
          </div>
        </>
      )}

      {service === 'concierge' && (
        <Row>
          <Field label={v.city}>
            <input value={f.place} onChange={(e) => set('place')(e.target.value)} placeholder={v.cityPlaceholder} style={inputStyle} />
          </Field>
          <Field label={v.date}>{date('date')}</Field>
          <Field label={v.topic}>{sel('topic', Object.entries(v.topics))}</Field>
        </Row>
      )}

      {service === 'chauffeur' && (
        <>
          <Segmented value={f.mode} onChange={set('mode')} options={[['transfer', v.transfer], ['hourly', v.hourly]]} />
          <Row>
            <Field label={v.pickup}>
              <input value={f.place} onChange={(e) => set('place')(e.target.value)} placeholder={v.addressPlaceholder} style={inputStyle} />
            </Field>
            {f.mode === 'transfer' ? (
              <Field label={v.dropoff}>
                <input value={f.dropoff} onChange={(e) => set('dropoff')(e.target.value)} placeholder={v.addressPlaceholder} style={inputStyle} />
              </Field>
            ) : (
              <Field label={v.duration} grow={0} style={{ minWidth: 130 }}>{sel('hours', range(2, 12).map((n) => [n, v.hoursN(n)]))}</Field>
            )}
          </Row>
          <Row>
            <Field label={v.date}>{date('date')}</Field>
            <Field label={v.time} grow={0} style={{ minWidth: 120 }}>
              <input type="time" value={f.time} onChange={(e) => set('time')(e.target.value)} style={inputStyle} />
            </Field>
          </Row>
        </>
      )}

      {problem && <div role="alert" style={{ ...message, color: '#ffb070', padding: 0 }}>{problem}</div>}

      <DemoNote t={t} />
      <div style={{ color: '#dcefff', fontWeight: 600 }}>{v.examples}</div>
      {VIP_OFFERS[service].map((o) => (
        <div key={o.id} style={{ ...card, display: 'flex', gap: 14, padding: 10, flexWrap: 'wrap', alignItems: 'center', borderColor: 'rgba(243,213,139,0.22)' }}>
          <img src={o.image} alt="" loading="lazy" style={{ width: 170, height: 110, objectFit: 'cover', borderRadius: 9 }} />
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <div style={{ fontSize: 11, color: GOLD, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{v.classes[o.cls]}</div>
            <div style={titleStyle}>{o.model || v.concierge[o.cls]}</div>
            <div style={subStyle}>{detailsOf(o, v)}</div>
          </div>
          <div style={{ marginLeft: 'auto', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            <div>
              <div style={{ ...priceStyle, color: GOLD }}>{o.price ? `${v.from} ${money(t, o.price)}` : v.onRequest}</div>
              {o.price > 0 && <div style={subStyle}>{v.units[o.unit]}</div>}
            </div>
            <Button onClick={() => request(o)}>{v.request}</Button>
          </div>
        </div>
      ))}
      <div style={{ ...subStyle, textAlign: 'center' }}>{v.note}</div>
    </div>
  );
}

function detailsOf(o, v) {
  if (o.rangeKm) return `${v.seats(o.seats)} · ${v.rangeKm(o.rangeKm)}`;
  if (o.cabins) return `${v.guestsN(o.guests)} · ${v.cabins(o.cabins)} · ${v.crew(o.crew)}`;
  if (o.bedrooms) return `${v.bedrooms(o.bedrooms)} · ${v.guestsN(o.guests)}${o.staff !== 'none' ? ` · ${v.staff[o.staff]}` : ''}`;
  if (o.seats) return v.seats(o.seats);
  return v.conciergeText[o.cls];
}
