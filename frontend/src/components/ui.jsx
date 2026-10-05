// Shared look for every search section, so hotels, cars, loans… feel like one product.
import { useEffect, useRef } from 'react';

// NICHT EINSETZEN — am 05.10.2026 zu Ende geprüft und verworfen.
// Der Rechner läuft zwar auf unserer Seite, bringt aber das CHECK24-Layout mit:
// Strandbanner, weiße Flächen, Firmenblau. Die Styles im Partnerkonto
// (Style 10149 Pauschalreise, 10150 Mietwagen, Farben auf unsere Palette)
// greifen nur an Knöpfen, Kalender und Autocompleter — die Stil-Nummer steckt
// nachweislich in der Subdomain (p1178140s10149.urlaub.check24.net), das Layout
// bleibt trotzdem deren. Fremdes iframe, unser CSS kommt nicht hinein.
// Der Eigentümer will durchgehend unser Glas-Design, also: eigene Formulare,
// Weiterleitung erst am Schluss. Erst wieder anfassen, wenn CHECK24 ein
// wirklich freies Theme anbietet.
// CHECK24-Vergleichsrechner: die Suche läuft auf UNSERER Seite, nicht auf deren.
// Den Einbettungscode gibt CHECK24 selbst im Partnerkonto aus (Partner-ID 1178140),
// deshalb ist er erlaubt — anders als ein nachgebauter Preisvergleich.
// Der vorgeschriebene Hinweis dazu steht im Impressum.
// CHECK24 nennt 994 px Mindestbreite, darunter scrollt der Rahmen waagerecht.
export function C24Rechner({ id, src, data = {}, title }) {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    if (!el || el.dataset.c24loaded) return;
    el.dataset.c24loaded = '1';
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    el.after(s);
    return () => s.remove();
  }, [src]);
  return (
    <section style={{
      borderRadius: 14, overflow: 'hidden',
      border: '1px solid rgba(140,190,255,0.18)',
      background: 'rgba(11,21,36,0.55)',
      backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
    }}>
      <div style={{ overflowX: 'auto' }}>
        <div ref={host} id={id} style={{ width: '100%', minWidth: 994 }} {...data} />
      </div>
      <div style={{ ...subStyle, marginBottom: 0, fontSize: 11, padding: '7px 11px' }}>
        {title}
      </div>
    </section>
  );
}

export const inputStyle = {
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
  colorScheme: 'dark',
};

export const labelStyle = {
  display: 'block',
  fontSize: 11,
  color: 'rgba(160,210,255,0.65)',
  marginBottom: 4,
  letterSpacing: '0.05em',
};

// Cards float over the globe once the form steps aside, so they carry their own
// dark glass — the picture behind stays visible but never fights the text.
export const card = {
  background: 'rgba(8,18,44,0.62)',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  border: '1px solid rgba(120,190,255,0.18)',
  borderRadius: 12,
  padding: '14px 16px',
  boxSizing: 'border-box',
};
export const titleStyle = { color: '#dcefff', fontWeight: 600, fontSize: 15, marginBottom: 4 };
export const subStyle = { color: 'rgba(170,210,255,0.65)', fontSize: 12, marginBottom: 2 };
export const priceStyle = { color: '#60d0a0', fontWeight: 700, fontSize: 16, whiteSpace: 'nowrap' };
export const message = { fontSize: 13, textAlign: 'center', padding: '10px 14px', borderRadius: 10, background: 'rgba(8,18,44,0.5)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' };

export function Field({ label, children, grow = 1, style }) {
  return (
    <label style={{ flex: grow || '0 0 auto', minWidth: 0, ...style }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </label>
  );
}

export function Row({ children, style }) {
  return <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', ...style }}>{children}</div>;
}

export function Button({ children, kind = 'primary', style, ...rest }) {
  const primary = kind === 'primary';
  return (
    <button
      type="button"
      {...rest}
      style={{
        padding: primary ? '12px 18px' : '8px 14px',
        borderRadius: 10,
        border: `1px solid ${primary ? 'rgba(100,180,255,0.45)' : 'rgba(100,180,255,0.25)'}`,
        background: primary
          ? 'linear-gradient(135deg, rgba(30,90,200,0.9) 0%, rgba(15,50,140,0.95) 100%)'
          : 'rgba(255,255,255,0.05)',
        color: primary ? '#e2f0ff' : '#a8d0ff',
        fontSize: primary ? 14 : 13,
        fontWeight: 700,
        letterSpacing: '0.03em',
        cursor: rest.disabled ? 'wait' : 'pointer',
        fontFamily: 'inherit',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

// A checkbox that looks like a pill — used for property types, car classes, insurances.
export function Chip({ checked, onChange, children }) {
  return (
    <label style={{
      display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 6, cursor: 'pointer', userSelect: 'none',
      padding: '7px 12px', borderRadius: 999, fontSize: 13,
      border: `1px solid ${checked ? 'rgba(96,208,160,0.6)' : 'rgba(100,180,255,0.22)'}`,
      background: checked ? 'rgba(40,140,110,0.25)' : 'rgba(255,255,255,0.04)',
      color: checked ? '#bff5de' : 'rgba(190,220,255,0.8)',
    }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        style={{ accentColor: '#3fbf8f', margin: 0 }} />
      {children}
    </label>
  );
}

// Offers of different suppliers never stand next to each other: every channel gets
// its own block with its own heading. Several partner contracts require it —
// Booking §10, Agoda 4.3.2 and Trip.com 3.2.4 forbid showing their content mixed
// with a competitor's. The order of blocks follows the sorting: the block holding
// the best offer comes first.
export function SourceGroups({ items, t, children }) {
  const groups = [];
  for (const item of items) {
    const key = item.source || 'direct';
    let group = groups.find((g) => g.key === key);
    if (!group) groups.push((group = { key, items: [] }));
    group.items.push(item);
  }
  return groups.map((g) => (
    <section key={g.key} style={{
      display: 'flex', flexDirection: 'column', gap: 10,
      padding: '12px 12px 14px', borderRadius: 14,
      border: '1px solid rgba(120,190,255,0.14)', background: 'rgba(8,18,44,0.35)',
      backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
    }}>
      <header style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ color: '#dcefff', fontWeight: 700, fontSize: 14 }}>{t.sources[g.key] || g.key}</span>
        <span style={{ ...subStyle, marginBottom: 0 }}>{t.offersFrom(g.items.length)}</span>
      </header>
      {g.items.map(children)}
    </section>
  ));
}

// A real partner comparison, in its own block like every other supplier.
// Marked as advertising (German law wants paid links labelled) and sent off with
// rel="sponsored", as search engines and the partner's own terms expect.
export function PartnerLinks({ t, partner, links }) {
  return (
    <section style={{
      display: 'flex', flexDirection: 'column', gap: 10,
      padding: '12px 14px 14px', borderRadius: 14,
      border: '1px solid rgba(243,213,139,0.25)', background: 'rgba(40,32,10,0.35)',
      backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
    }}>
      <header style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <span style={{ color: '#f3d58b', fontWeight: 700, fontSize: 14 }}>{t.partnerBlock(partner)}</span>
        <span style={{ ...subStyle, marginBottom: 0 }}>{t.adLabel}</span>
      </header>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {links.map(({ key, url }) => (
          <a
            key={key} href={url} target="_blank" rel="sponsored noopener noreferrer"
            style={{
              padding: '9px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600, textDecoration: 'none',
              border: '1px solid rgba(243,213,139,0.4)', background: 'rgba(243,213,139,0.10)', color: '#f6e6bd',
            }}
          >{t.partnerLinks?.[key] || key} ↗</a>
        ))}
      </div>
      <div style={{ ...subStyle, marginBottom: 0 }}>{t.partnerNote(partner)}</div>
    </section>
  );
}

export function Stars({ n }) {
  return n ? <span style={{ color: '#ffc861', letterSpacing: 1 }} aria-label={`${n}★`}>{'★'.repeat(n)}</span> : null;
}

export function Rating({ value }) {
  return (
    <span style={{
      display: 'inline-block', minWidth: 30, textAlign: 'center', padding: '3px 6px', borderRadius: 6,
      background: value >= 9 ? '#1f8a5b' : value >= 8 ? '#2465b8' : '#4a5a78', color: '#fff',
      fontWeight: 700, fontSize: 12,
    }}>{value.toFixed(1)}</span>
  );
}

// Everything on these screens is sample data until the partner APIs are connected.
// Solange ein Bereich keine echten Preise hat, zeigen wir dort auch keine.
// Erfundene Angebote auf einer Seite, die Geld verdient, sind das Schlimmste,
// was ein Prüfer finden kann — lieber ehrlich zum Partner schicken.
export const SHOW_SAMPLE_RESULTS = false;

export function PartnerOnlyNote({ t }) {
  return (
    <div style={{
      fontSize: 13, color: '#cfe4ff', background: 'rgba(80,140,220,0.10)',
      border: '1px solid rgba(120,180,255,0.25)', borderRadius: 10,
      padding: '10px 12px', textAlign: 'center', lineHeight: 1.5,
    }}>{t.partnerOnly}</div>
  );
}

export function DemoNote({ t }) {
  return (
    <div style={{
      fontSize: 12, color: '#ffc98a', background: 'rgba(255,170,70,0.08)',
      border: '1px solid rgba(255,170,70,0.25)', borderRadius: 8, padding: '6px 10px', textAlign: 'center',
    }}>{t.demoData}</div>
  );
}

export const money = (t, amount, currency = 'EUR') =>
  new Intl.NumberFormat(t.locale, { style: 'currency', currency, maximumFractionDigits: amount >= 1000 ? 0 : 2 }).format(amount);

// Local calendar date — toISOString() is UTC and is a day behind in Germany after midnight.
export function localDate(offsetDays = 0, from) {
  const d = from ? new Date(`${from}T12:00`) : new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
export const clampPeople = (v, max = 9) => Math.min(max, Math.max(1, parseInt(v, 10) || 1));
export const fmtDate = (t, iso) => new Date(`${iso.slice(0, 10)}T12:00`).toLocaleDateString(t.locale);

export function Segmented({ value, options, onChange }) {
  return (
    <div style={{ display: 'inline-flex', gap: 4, padding: 3, borderRadius: 9, background: 'rgba(255,255,255,0.05)' }}>
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} style={{
          padding: '6px 10px', borderRadius: 7, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12,
          background: value === v ? 'rgba(30,80,180,0.6)' : 'transparent',
          color: value === v ? '#dcefff' : 'rgba(170,210,255,0.7)', fontWeight: 600,
        }}>{label}</button>
      ))}
    </div>
  );
}
