import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import AirportInput from './AirportInput.jsx';
import SkeletonCard from './SkeletonCard.jsx';

const TAB_KEYS = ['flights', 'hotels', 'cars'];

const panelStyle = {
  position: 'relative',
  zIndex: 10,
  width: '100%',
  maxWidth: 580,
  background: 'rgba(5,15,40,0.82)',
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  border: '1px solid rgba(100,180,255,0.18)',
  borderRadius: 18,
  padding: '24px 28px 28px',
  boxShadow: '0 8px 48px rgba(0,20,80,0.5)',
};

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid rgba(100,180,255,0.25)',
  background: 'rgba(255,255,255,0.06)',
  color: '#e0f0ff',
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

const labelStyle = {
  display: 'block',
  fontSize: 11,
  color: 'rgba(160,210,255,0.6)',
  marginBottom: 4,
  letterSpacing: '0.05em',
};

function Field({ label, children }) {
  return (
    <div style={{ flex: 1 }}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

function Row({ children }) {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      {children}
    </div>
  );
}

function today() {
  return new Date().toISOString().split('T')[0];
}
function daysLater(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

// ─── Result cards ────────────────────────────────────────────────────────────

function FlightCard({ offer, t }) {
  const seg = offer.itineraries?.[0]?.segments?.[0];
  const price = offer.price?.grandTotal;
  const currency = offer.price?.currency || 'EUR';
  const stops = (offer.itineraries?.[0]?.segments?.length ?? 1) - 1;

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={cardTitle}>
            {seg?.departure?.iataCode} → {seg?.arrival?.iataCode}
          </div>
          <div style={cardSub}>
            {seg?.departure?.at?.slice(11, 16)} – {seg?.arrival?.at?.slice(11, 16)}
            &nbsp;·&nbsp;
            {stops === 0 ? t.directFlight : `${stops} ${t.stops}`}
          </div>
          <div style={cardSub}>{offer.validatingAirlineCodes?.[0]}</div>
        </div>
        <div style={priceTag}>{t.from} {price} {currency}</div>
      </div>
    </div>
  );
}

function HotelCard({ offer, t }) {
  const hotel = offer.hotel;
  const room = offer.offers?.[0];
  const price = room?.price?.total;
  const currency = room?.price?.currency || 'EUR';

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={cardTitle}>{hotel?.name}</div>
          <div style={cardSub}>{hotel?.cityCode}</div>
          {hotel?.rating && (
            <div style={cardSub}>{'★'.repeat(Math.min(hotel.rating, 5))} {t.stars}</div>
          )}
        </div>
        {price && <div style={priceTag}>{t.from} {price} {currency}<span style={{ fontSize: 10, opacity: 0.7 }}> /{t.perNight}</span></div>}
      </div>
    </div>
  );
}

function CarCard({ offer, t }) {
  const price = offer.quotation?.monetaryAmount;
  const currency = offer.quotation?.currencyCode || 'EUR';
  const vehicle = offer.vehicle?.description;

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={cardTitle}>{vehicle || t.resultsCars}</div>
          <div style={cardSub}>{offer.serviceProvider?.name}</div>
        </div>
        {price && <div style={priceTag}>{t.from} {price} {currency}</div>}
      </div>
    </div>
  );
}

const cardStyle = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(100,180,255,0.15)',
  borderRadius: 12,
  padding: '14px 16px',
  transition: 'border-color 0.2s',
};
const cardTitle = { color: '#c8e8ff', fontWeight: 600, fontSize: 15, marginBottom: 4 };
const cardSub = { color: 'rgba(160,210,255,0.6)', fontSize: 12, marginBottom: 2 };
const priceTag = {
  color: '#60d0a0',
  fontWeight: 700,
  fontSize: 15,
  whiteSpace: 'nowrap',
  marginLeft: 12,
};

// ─── Main component ───────────────────────────────────────────────────────────

export default function SearchPanel({ t }) {
  const [tab, setTab] = useState('flights');

  // Flights state
  const [fOrigin, setFOrigin] = useState('');
  const [fDest, setFDest] = useState('');
  const [fDate, setFDate] = useState(daysLater(7));
  const [fAdults, setFAdults] = useState(1);

  // Hotels state
  const [hCity, setHCity] = useState('');
  const [hIn, setHIn] = useState(daysLater(7));
  const [hOut, setHOut] = useState(daysLater(10));
  const [hAdults, setHAdults] = useState(1);

  // Cars state
  const [cPickup, setCPickup] = useState('');
  const [cPickupTime, setCPickupTime] = useState(`${daysLater(7)}T10:00:00`);
  const [cReturnTime, setCReturnTime] = useState(`${daysLater(10)}T10:00:00`);

  const { loading, error, data, request } = useApi();

  async function handleSearch() {
    if (tab === 'flights') {
      await request('POST', '/api/search/flights', {
        origin: fOrigin, destination: fDest, departureDate: fDate, adults: fAdults,
      });
    } else if (tab === 'hotels') {
      await request('POST', '/api/search/hotels', {
        cityCode: hCity, checkInDate: hIn, checkOutDate: hOut, adults: hAdults,
      });
    } else {
      await request('POST', '/api/search/cars', {
        pickupLocationCode: cPickup, pickupDateTime: cPickupTime, returnDateTime: cReturnTime,
      });
    }
  }

  const tabLabels = { flights: t.tabFlights, hotels: t.tabHotels, cars: t.tabCars };

  return (
    <div style={panelStyle}>
      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 8,
              border: tab === k ? '1px solid rgba(100,180,255,0.5)' : '1px solid transparent',
              background: tab === k ? 'rgba(30,80,180,0.5)' : 'rgba(255,255,255,0.04)',
              color: tab === k ? '#a0d4ff' : 'rgba(160,200,255,0.45)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontFamily: 'inherit',
            }}
          >
            {tabLabels[k]}
          </button>
        ))}
      </div>

      {/* Form */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {tab === 'flights' && (
          <>
            <Row>
              <AirportInput value={fOrigin} onChange={setFOrigin} label={t.flightOrigin} placeholder="BER" />
              <AirportInput value={fDest} onChange={setFDest} label={t.flightDestination} placeholder="JFK" />
            </Row>
            <Row>
              <Field label={t.flightDate}>
                <input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} style={inputStyle} />
              </Field>
              <Field label={t.flightAdults}>
                <input type="number" min={1} max={9} value={fAdults} onChange={(e) => setFAdults(+e.target.value)} style={{ ...inputStyle, width: 70 }} />
              </Field>
            </Row>
          </>
        )}

        {tab === 'hotels' && (
          <>
            <Row>
              <AirportInput value={hCity} onChange={setHCity} label={t.hotelCity} placeholder="BER" />
              <Field label={t.hotelAdults}>
                <input type="number" min={1} max={9} value={hAdults} onChange={(e) => setHAdults(+e.target.value)} style={{ ...inputStyle, width: 70 }} />
              </Field>
            </Row>
            <Row>
              <Field label={t.hotelCheckIn}>
                <input type="date" value={hIn} onChange={(e) => setHIn(e.target.value)} style={inputStyle} />
              </Field>
              <Field label={t.hotelCheckOut}>
                <input type="date" value={hOut} onChange={(e) => setHOut(e.target.value)} style={inputStyle} />
              </Field>
            </Row>
          </>
        )}

        {tab === 'cars' && (
          <>
            <AirportInput value={cPickup} onChange={setCPickup} label={t.carPickup} placeholder="BER" />
            <Row>
              <Field label={t.carPickupTime}>
                <input type="datetime-local" value={cPickupTime} onChange={(e) => setCPickupTime(e.target.value)} style={inputStyle} />
              </Field>
              <Field label={t.carReturnTime}>
                <input type="datetime-local" value={cReturnTime} onChange={(e) => setCReturnTime(e.target.value)} style={inputStyle} />
              </Field>
            </Row>
          </>
        )}

        <button
          onClick={handleSearch}
          disabled={loading}
          style={{
            marginTop: 4,
            padding: '12px 0',
            borderRadius: 10,
            border: '1px solid rgba(100,180,255,0.4)',
            background: loading
              ? 'rgba(20,50,120,0.5)'
              : 'linear-gradient(135deg, rgba(30,90,200,0.85) 0%, rgba(15,50,140,0.9) 100%)',
            color: '#a0d4ff',
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: '0.06em',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
            fontFamily: 'inherit',
          }}
        >
          {loading ? t.searching : t.searchButton}
        </button>
      </div>

      {/* Results */}
      {(loading || error || data) && (
        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {loading && [0, 1, 2].map((i) => <SkeletonCard key={i} />)}

          {!loading && error && (
            <div style={{ color: '#ff8080', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
              {t.errorGeneric}
            </div>
          )}

          {!loading && !error && data && (
            Array.isArray(data) && data.length === 0
              ? <div style={{ color: 'rgba(160,210,255,0.5)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>{t.noResults}</div>
              : (Array.isArray(data) ? data : []).slice(0, 10).map((item, i) => (
                  tab === 'flights'
                    ? <FlightCard key={i} offer={item} t={t} />
                    : tab === 'hotels'
                    ? <HotelCard key={i} offer={item} t={t} />
                    : <CarCard key={i} offer={item} t={t} />
                ))
          )}
        </div>
      )}
    </div>
  );
}
