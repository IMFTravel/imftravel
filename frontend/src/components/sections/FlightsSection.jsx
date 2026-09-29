import { useEffect, useState } from "react";
import { useApi } from '../../hooks/useApi.js';
import AirportInput from '../AirportInput.jsx';
import SkeletonCard from '../SkeletonCard.jsx';
import {
  inputStyle, card, titleStyle, subStyle, priceStyle, message, Field, Row, Button, Chip,
  money, localDate, daysBetween, fmtDate, Segmented, PartnerLinks,
  PartnerOnlyNote, SHOW_SAMPLE_RESULTS,
} from '../ui.jsx';
import { EXPEDIA, FLIGHT_PARTNER_LINKS, TRIPCOM } from '../../data/partners.js';
import { POPULAR_DESTINATIONS } from '../../data/destinations.js';

// "PT11H5M" → "11 Std. 05 Min."
function formatDuration(iso, t) {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(iso || '');
  if (!m) return '';
  const h = +(m[1] || 0), min = +(m[2] || 0);
  return h ? `${h} ${t.hours} ${String(min).padStart(2, '0')} ${t.minutes}` : `${min} ${t.minutes}`;
}

function legInfo(it, t) {
  const segs = it?.segments || [];
  const first = segs[0], last = segs[segs.length - 1];
  if (!first) return null;
  const stops = segs.length - 1;
  return {
    first, last, segs,
    dayShift: daysBetween(first.departure.at.slice(0, 10), last.arrival.at.slice(0, 10)),
    stopsText: stops === 0 ? t.directFlight : `${t.stops(stops)} ${t.via} ${segs.slice(0, -1).map((s) => s.arrival.iataCode).join(', ')}`,
    duration: formatDuration(it.duration, t),
  };
}

// "LH 1234 · Lufthansa · Airbus A320", plus who really flies it when that differs.
function segmentLine(s, t) {
  const flight = [s.carrierCode, s.flightNumber].filter(Boolean).join(" ");
  const parts = [flight, s.carrierName, s.aircraft].filter(Boolean);
  if (s.operatingCode && s.operatingCode !== s.carrierCode && s.operatingName) {
    parts.push(t.operatedBy(s.operatingName));   // codeshare — EU 2111/2005 wants this said
  }
  return parts.join(" · ");
}

function FlightCard({ offer, t, party, live, onBook }) {
  const legs = (offer.itineraries || []).map((it) => legInfo(it, t)).filter(Boolean);
  if (!legs.length) return null;
  const total = +offer.price?.grandTotal || 0;
  const currency = offer.price?.currency || 'EUR';
  const route = legs.map((l) => l.first.departure.iataCode).concat(legs[legs.length - 1].last.arrival.iataCode).join(' → ');

  return (
    <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {legs.map((l, i) => (
          <div key={i}>
            <div style={titleStyle}>
              {/* Every leg carries its date: on a one-way search it is the only place the day shows. */}
              <span style={{ ...subStyle, marginRight: 6 }}>{fmtDate(t, l.first.departure.at)}</span>
              {l.first.departure.at.slice(11, 16)} {l.first.departure.iataCode}
              {' → '}
              {l.last.arrival.at.slice(11, 16)} {l.last.arrival.iataCode}
              {l.dayShift > 0 && <sup style={{ color: '#ffb070', fontSize: 10, marginLeft: 4 }}>{t.nextDay(l.dayShift)}</sup>}
            </div>
            <div style={subStyle}>{l.duration} · {l.stopsText}</div>
            {/* Which airline and which plane — visible before choosing, not only after. */}
            {l.segs.map((s, j) => (
              <div key={j} style={{ ...subStyle, color: "rgba(190,220,255,0.75)" }}>
                {l.segs.length > 1 && `${s.departure.iataCode} → ${s.arrival.iataCode} · `}{segmentLine(s, t)}
              </div>
            ))}
          </div>
        ))}
        {offer.airline && !legs.some((l) => l.segs.some((s) => s.carrierName === offer.airline)) && (
          <div style={subStyle}>{t.ticketedBy(offer.airline)}</div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 'auto' }}>
        <div style={priceStyle}>{money(t, total, currency)}</div>
        <Button onClick={() => onBook({
          kind: 'flight',
          offerId: offer.id,                      // booked straight at the airline via Duffel
          live,                                   // real ticket, real money — checkout asks twice
          paxIds: offer.passengers || [],
          travelers: [
            ...Array.from({ length: party.adults }, (_, i) => t.adultN(i + 1)),
            ...party.childAges.map((age, i) => t.childN(i + 1, age)),
          ],
          title: route,
          subtitle: offer.airline || '',
          lines: [
            ...legs.flatMap((l) => [['', `${fmtDate(t, l.first.departure.at)} ${l.first.departure.at.slice(11, 16)} ${l.first.departure.iataCode} → ${l.last.arrival.iataCode} · ${l.stopsText}`],
              ...l.segs.map((s) => ['', l.segs.length > 1 ? `${s.departure.iataCode} → ${s.arrival.iataCode} · ${segmentLine(s, t)}` : segmentLine(s, t)]),
            ]),
            [t.passengers, t.partyText(party)],
            ...(party.minor ? [['', t.unaccompanied]] : []),
            ...(party.assist ? [['', t.assistance]] : []),
          ],
          total, currency,
        })}>{t.select}</Button>
      </div>
    </div>
  );
}

export default function FlightsSection({ t, onBook, onRoute, onSearched }) {
  const [problem, setProblem] = useState('');
  // Each leg has its own route and date; "+" adds the next leg (multi-city trip).
  const [tripType, setTripType] = useState('round');   // round | oneway | multi
  const [returnDate, setReturnDate] = useState(localDate(14));
  const [legs, setLegs] = useState([{ id: 0, origin: null, dest: null, date: localDate(7) }]);
  const multi = tripType === 'multi';
  // Only the multi-city form shows several legs; the others use the first one.
  const shownLegs = multi ? legs : legs.slice(0, 1);
  const [adults, setAdults] = useState(1);
  const [childAges, setChildAges] = useState([]);
  const [minor, setMinor] = useState(false);     // unaccompanied-minor service
  const [assist, setAssist] = useState(false);   // wheelchair / special assistance
  const [party, setParty] = useState(null);

  const setLeg = (i, patch) => setLegs((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const addLeg = () => setLegs((ls) => {
    const last = ls[ls.length - 1];
    return [...ls, { id: Date.now(), origin: last.dest, dest: null, date: localDate(3, last.date) }];
  });
  const removeLeg = (i) => setLegs((ls) => ls.filter((_, j) => j !== i));
  const setChildren = (n) => setChildAges((a) => (n > a.length ? [...a, ...Array(n - a.length).fill(8)] : a.slice(0, n)));
  const { loading, error, data, meta, request } = useApi();

  // Every place picked goes straight to the globe: pins and the line between them.
  useEffect(() => {
    onRoute?.(shownLegs.flatMap((l) => [l.origin, l.dest]).filter(Boolean)
      .map((p) => ({ lat: p.lat, lon: p.lon })));
  }, [legs, tripType]);

  async function submit(e) {
    e?.preventDefault?.();
    setProblem('');
    for (let i = 0; i < shownLegs.length; i++) {
      const l = shownLegs[i];
      if (!l.origin) return setProblem(t.pickOrigin);
      if (!l.dest) return setProblem(t.pickDestination);
      if (l.origin.iataCode === l.dest.iataCode) return setProblem(t.samePlace);
      if (i > 0 && l.date < legs[i - 1].date) return setProblem(t.legDateOrder);
    }
    if (tripType === 'round' && returnDate < legs[0].date) return setProblem(t.returnBeforeDeparture);
    const p = { adults, childAges, minor, assist };
    setParty(p);
    onSearched?.();                                  // form steps aside, offers show over the globe
    await request('POST', '/api/search/flights', {
      slices: [
        ...shownLegs.map((l) => ({ origin: l.origin.iataCode, destination: l.dest.iataCode, departureDate: l.date })),
        ...(tripType === 'round'
          ? [{ origin: legs[0].dest.iataCode, destination: legs[0].origin.iataCode, departureDate: returnDate }]
          : []),
      ],
      adults, childAges,
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={submit} onInput={() => problem && setProblem('')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Segmented value={tripType} onChange={setTripType}
          options={[['round', t.tripTypes.round], ['oneway', t.tripTypes.oneway], ['multi', t.tripTypes.multi]]} />
        {shownLegs.map((leg, i) => (
          <div key={leg.id} style={multi && legs.length > 1 ? { ...card, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 } : { display: 'flex', flexDirection: 'column', gap: 10 }}>
            {multi && legs.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ ...subStyle, marginBottom: 0, fontWeight: 600 }}>{t.flightN(i + 1)}</span>
                {i > 0 && <button type="button" onClick={() => removeLeg(i)} aria-label={t.removeFlight}
                  style={{ background: 'none', border: 'none', color: '#ff9f8a', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>✕ {t.removeFlight}</button>}
              </div>
            )}
            <Row>
              <AirportInput value={leg.origin} onChange={(v) => setLeg(i, { origin: v })} label={t.flightOrigin} t={t} />
              <button
                type="button" title={t.swap} aria-label={t.swap}
                onClick={() => setLeg(i, { origin: leg.dest, dest: leg.origin })}
                style={{
                  alignSelf: 'flex-end', height: 40, width: 40, borderRadius: 8, cursor: 'pointer',
                  border: '1px solid rgba(100,180,255,0.25)', background: 'rgba(255,255,255,0.06)', color: '#a0d4ff', fontSize: 16,
                }}
              >⇄</button>
              <AirportInput value={leg.dest} onChange={(v) => setLeg(i, { dest: v })} label={t.flightDestination} t={t} />
              {i === 0 && (
                <div style={{ width: '100%' }}>
                  <div style={{ ...subStyle, marginBottom: 6 }}>{t.popularDestinations}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {POPULAR_DESTINATIONS.map(({ city, iata }) => (
                      <button key={iata} type="button" onClick={() => setLeg(0, { dest: { iataCode: iata, name: city, cityName: city, type: 'airport' } })} style={{
                        padding: '6px 11px', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 12.5,
                        border: '1px solid rgba(120,170,255,0.28)', background: 'rgba(30,70,150,0.22)', color: '#cfe4ff',
                      }}>{city} · {iata}</button>
                    ))}
                  </div>
                </div>
              )}
              <Field label={t.flightDate} grow={0} style={{ minWidth: 160 }}>
                <input type="date" required min={i === 0 ? localDate(0) : legs[i - 1].date} value={leg.date}
                  onChange={(e) => {
                    setLeg(i, { date: e.target.value });
                    if (i === 0 && returnDate < e.target.value) setReturnDate(localDate(7, e.target.value));
                  }} style={inputStyle} />
              </Field>
              {tripType === 'round' && i === 0 && (
                <Field label={t.returnDate} grow={0} style={{ minWidth: 160 }}>
                  <input type="date" required min={leg.date} value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)} style={inputStyle} />
                </Field>
              )}
            </Row>
          </div>
        ))}
        {multi && legs.length < 6 && (
          <Button kind="secondary" onClick={addLeg} style={{ alignSelf: 'flex-start' }}>＋ {t.addFlight}</Button>
        )}

        <Row>
          <Field label={t.adults}>
            <select value={adults} onChange={(e) => setAdults(+e.target.value)} style={inputStyle}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field label={t.children}>
            <select value={childAges.length} onChange={(e) => setChildren(+e.target.value)} style={inputStyle}>
              {[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
        </Row>
        {childAges.length > 0 && (
          <Row>
            {childAges.map((age, i) => (
              <Field key={i} label={t.childAge(i + 1)} grow={0} style={{ minWidth: 120 }}>
                <select value={age} onChange={(e) => setChildAges((a) => a.map((x, j) => (j === i ? +e.target.value : x)))} style={inputStyle}>
                  {Array.from({ length: 18 }, (_, n) => <option key={n} value={n}>{n === 0 ? t.ageUnder1 : t.ageYears(n)}</option>)}
                </select>
              </Field>
            ))}
          </Row>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Chip checked={minor} onChange={setMinor}>{t.unaccompanied}</Chip>
          <Chip checked={assist} onChange={setAssist}>{t.assistance}</Chip>
        </div>
        {problem && <div role="alert" style={{ ...message, color: '#ffb070', padding: 0 }}>{problem}</div>}
        <Button type="submit" disabled={loading}>{loading ? t.searching : t.searchButton}</Button>
      </form>

      {(loading || error || data) && (
        <div aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {loading && [0, 1, 2].map((i) => <SkeletonCard key={i} />)}
          {!loading && error && <div style={{ ...message, color: '#ff8080' }}>{t.errorGeneric}</div>}
          {!loading && !error && Array.isArray(data) && (
            data.length === 0
              ? <div style={{ ...message, color: 'rgba(160,210,255,0.6)' }}>{t.noResults}</div>
              : <>
                  <PartnerLinks t={t} partner={EXPEDIA.name} links={FLIGHT_PARTNER_LINKS} />
                  <PartnerLinks t={t} partner={TRIPCOM.name} links={[{ key: 'flug', url: TRIPCOM.flug }]} />
                  {/* Testpreise gehören nicht auf eine Seite, die live ist. */}
                  {meta?.test && !SHOW_SAMPLE_RESULTS
                    ? <PartnerOnlyNote t={t} />
                    : data.map((offer) => <FlightCard key={offer.id} offer={offer} t={t} party={party} live={meta?.test === false} onBook={(it) => onBook({ ...it, onRetry: submit })} />)}
                </>
          )}
        </div>
      )}
    </div>
  );
}
