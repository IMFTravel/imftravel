import { useEffect, useRef, useState } from 'react';
import FlightsSection from './sections/FlightsSection.jsx';
import HotelsSection from './sections/HotelsSection.jsx';
import CarsSection from './sections/CarsSection.jsx';
import LoansSection from './sections/LoansSection.jsx';
import InsuranceSection from './sections/InsuranceSection.jsx';
import VipSection from './sections/VipSection.jsx';
import Checkout from './Checkout.jsx';

const SECTIONS = [
  ['flights', 'tabFlights', FlightsSection],
  ['hotels', 'tabHotels', HotelsSection],
  ['cars', 'tabCars', CarsSection],
  ['loans', 'tabLoans', LoansSection],
  ['insurance', 'tabInsurance', InsuranceSection],
  ['vip', 'tabVip', VipSection],
];

// The panel is glass: the globe stays visible through it, only the fields and
// result cards carry a background of their own.
const panelStyle = {
  position: 'relative',
  zIndex: 10,
  width: '100%',
  maxWidth: 860,
  boxSizing: 'border-box',
  background: 'rgba(6,16,42,0.30)',
  backdropFilter: 'blur(10px) saturate(130%)',
  WebkitBackdropFilter: 'blur(10px) saturate(130%)',
  border: '1px solid rgba(120,190,255,0.16)',
  borderRadius: 18,
  padding: '20px clamp(14px, 4vw, 28px) 26px',
  boxShadow: '0 8px 40px rgba(0,10,40,0.35)',
};

// After a search the form steps aside: the globe with the route stays in view
// and only the offers are left on top of it.
const resultsStyle = {
  position: 'relative',
  zIndex: 10,
  width: '100%',
  maxWidth: 860,
  boxSizing: 'border-box',
  // Offers start below the globe: you see the route first, then scroll into the list.
  padding: 'clamp(180px, 40vh, 380px) clamp(4px, 2vw, 12px) 8px',
};

// Searches live only in this page's memory, in the visitor's own browser tab:
// nothing is written to the device or sent to our server, so no other visitor —
// and no one using this computer later — can see what was searched.
export default function SearchPanel({ t, onClose, onRoute }) {
  const [tab, setTab] = useState('flights');
  const [booking, setBooking] = useState(null); // offer being checked out
  const [round, setRound] = useState(0);        // bump to start every section fresh after a booking
  const [done, setDone] = useState(false);      // a search has run: show its results, not the form
  const panelRef = useRef(null);
  // Opening or leaving the checkout from deep in a result list: bring the panel top into view.
  useEffect(() => { if (booking) panelRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [booking]);
  const bare = done && !booking;                // glass box gone, offers float over the globe

  return (
    <div ref={panelRef} className={bare ? 'imf-results' : undefined} style={{ ...(bare ? resultsStyle : panelStyle), scrollMarginTop: 60 }}>
      {/* One rule instead of a flag in each of the six sections: every search form
          is a <form>, and once a search has run the form gives way to its results. */}
      {bare && <style>{'.imf-results form { display: none !important }'}</style>}
      {bare && (
        <button
          type="button"
          onClick={() => setDone(false)}
          style={{
            margin: '0 auto 12px', display: 'block', padding: '7px 16px', borderRadius: 999,
            border: '1px solid rgba(120,190,255,0.35)', background: 'rgba(8,20,48,0.6)',
            backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
            color: '#bcdcff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
          }}
        >✎ {t.editSearch}</button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={t.close}
        title={t.close}
        style={{
          position: "absolute", top: 12, right: 12, zIndex: 2, width: 32, height: 32, borderRadius: "50%",
          border: "1px solid rgba(100,180,255,0.3)", background: "rgba(255,255,255,0.06)", color: "#cfe4ff",
          fontSize: 16, lineHeight: 1, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >✕</button>
      {booking ? (
        <Checkout
          item={booking}
          t={t}
          onBack={() => setBooking(null)}
          onDone={() => { setBooking(null); setDone(false); setRound((r) => r + 1); }}
        />
      ) : bare ? null : (
        <div role="tablist" style={{ display: "flex", gap: 4, marginBottom: 20, marginRight: 40, overflowX: "auto", paddingBottom: 2 }}>
          {SECTIONS.map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => { setTab(k); setDone(false); }}
              style={{
                flex: '1 0 auto',
                padding: '8px 14px',
                borderRadius: 8,
                border: tab === k ? '1px solid rgba(100,180,255,0.5)' : '1px solid transparent',
                background: tab === k ? 'rgba(30,80,180,0.5)' : 'rgba(255,255,255,0.04)',
                color: k === 'vip' ? '#f3d58b' : tab === k ? '#a0d4ff' : 'rgba(160,200,255,0.6)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
              }}
            >
              {t[label]}
            </button>
          ))}
        </div>
      )}

      {/* Sections stay mounted so each keeps its own search while you switch tabs. */}
      {SECTIONS.map(([k, , Section]) => (
        <div key={`${k}-${round}`} role="tabpanel" hidden={booking !== null || tab !== k}>
          <Section t={t} onBook={setBooking} onRoute={onRoute} onSearched={() => setDone(true)} />
        </div>
      ))}
    </div>
  );
}
