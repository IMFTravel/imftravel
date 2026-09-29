import { useEffect, useMemo, useRef, useState } from 'react';
import { searchHotels, PROPERTY_TYPES } from '../../data/mock.js';
import { POPULAR_DESTINATIONS } from '../../data/destinations.js';
import { CHECK24, EXPEDIA, TRIPCOM } from '../../data/partners.js';
import {
  inputStyle, card, titleStyle, subStyle, priceStyle, message, Field, Row, Button, Chip, Stars, Rating,
  SourceGroups, PartnerLinks, PartnerOnlyNote, SHOW_SAMPLE_RESULTS, C24Rechner,
  money, localDate, daysBetween, fmtDate, Segmented,
} from '../ui.jsx';

export default function HotelsSection({ t, onBook, onSearched }) {
  const [city, setCity] = useState('');
  const [checkIn, setCheckIn] = useState(localDate(7));
  const [checkOut, setCheckOut] = useState(localDate(10));
  const [adults, setAdults] = useState(2);
  const [childAges, setChildAges] = useState([]);   // one age per child, 0–17
  const [petKind, setPetKind] = useState("none");
  const [petCount, setPetCount] = useState(1);
  const [types, setTypes] = useState([]);           // none ticked = all types
  const [problem, setProblem] = useState('');
  const [query, setQuery] = useState(null);         // the search that produced the results
  const [open, setOpen] = useState(null);           // property shown in detail

  const [sort, setSort] = useState('recommended');
  const [minStars, setMinStars] = useState(0);
  const [maxPrice, setMaxPrice] = useState(0);      // 0 = no limit
  const [onlyFreeCancel, setOnlyFreeCancel] = useState(false);
  const [onlyBreakfast, setOnlyBreakfast] = useState(false);

  const topRef = useRef(null);
  useEffect(() => { if (open) topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [open]);

  const toggleType = (type, on) => setTypes((ts) => (on ? [...ts, type] : ts.filter((x) => x !== type)));

  function submit(e) {
    e.preventDefault();
    setProblem('');
    if (!city.trim()) return setProblem(t.enterCity);
    if (checkOut <= checkIn) return setProblem(t.checkoutAfter);
    setOpen(null);
    setMaxPrice(0);
    const pets = petKind === "none" ? null : { kind: petKind, count: petCount };
    onSearched?.();
    setQuery({ city: city.trim(), checkIn, checkOut, adults, childAges, pets, guests: adults + childAges.length, types });
  }

  // Klick auf ein Ziel sucht sofort — ohne die Daten noch einmal einzutippen.
  function searchDestination(name) {
    setProblem('');
    setOpen(null);
    setMaxPrice(0);
    setCity(name);
    const pets = petKind === "none" ? null : { kind: petKind, count: petCount };
    onSearched?.();
    setQuery({ city: name, checkIn, checkOut, adults, childAges, pets, guests: adults + childAges.length, types });
  }

  function setIn(v) {
    setCheckIn(v);
    if (checkOut <= v) setCheckOut(localDate(1, v)); // keep at least one night
  }

  // Travelling with a pet: only places that allow pets.
  const all = useMemo(() => (query ? searchHotels(query).filter((h) => !query.pets || h.amenities.includes("pets")) : []), [query]);
  const priceCap = all.length ? Math.ceil(Math.max(...all.map((h) => h.from)) / 10) * 10 : 0;
  const shown = useMemo(() => {
    const list = all.filter((h) => h.stars >= minStars
      && (!maxPrice || h.from <= maxPrice)
      && (!onlyFreeCancel || h.freeCancel)
      && (!onlyBreakfast || h.breakfast));
    if (sort === 'price') list.sort((a, b) => a.from - b.from);
    else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
    else list.sort((a, b) => b.rating * 20 - b.from / 10 - (a.rating * 20 - a.from / 10));
    return list;
  }, [all, sort, minStars, maxPrice, onlyFreeCancel, onlyBreakfast]);

  if (open) {
    return <div ref={topRef} style={{ scrollMarginTop: 80 }}><HotelDetail hotel={open} query={query} t={t} onBack={() => setOpen(null)} onBook={onBook} /></div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={submit} onInput={() => problem && setProblem('')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label={t.hotelCity}>
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t.hotelPlaceholder} style={inputStyle} />
        </Field>
        <div>
          <div style={{ ...subStyle, marginBottom: 6 }}>{t.popularDestinations}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {POPULAR_DESTINATIONS.map(({ city: name }) => (
              <button key={name} type="button" onClick={() => searchDestination(name)} style={{
                padding: '6px 11px', borderRadius: 999, cursor: 'pointer', fontFamily: 'inherit', fontSize: 12.5,
                border: '1px solid rgba(120,170,255,0.28)', background: 'rgba(30,70,150,0.22)', color: '#cfe4ff',
              }}>{name}</button>
            ))}
          </div>
        </div>
        <Party t={t} adults={adults} setAdults={setAdults} childAges={childAges} setChildAges={setChildAges}
          petKind={petKind} setPetKind={setPetKind} petCount={petCount} setPetCount={setPetCount} />
        <Row>
          <Field label={t.hotelCheckIn}>
            <input type="date" required min={localDate(0)} value={checkIn} onChange={(e) => setIn(e.target.value)} style={inputStyle} />
          </Field>
          <Field label={t.hotelCheckOut}>
            <input type="date" required min={localDate(1, checkIn)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} style={inputStyle} />
          </Field>
        </Row>

        <div>
          <div style={{ fontSize: 11, color: 'rgba(160,210,255,0.65)', marginBottom: 6, letterSpacing: '0.05em' }}>{t.propertyTypes}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Chip checked={types.length === 0} onChange={() => setTypes([])}>{t.allTypes}</Chip>
            {PROPERTY_TYPES.map((type) => (
              <Chip key={type} checked={types.includes(type)} onChange={(on) => toggleType(type, on)}>{t.types[type]}</Chip>
            ))}
          </div>
        </div>

        {problem && <div role="alert" style={{ ...message, color: '#ffb070', padding: 0 }}>{problem}</div>}
        <Button type="submit">{t.searchButton}</Button>
      </form>

      {query && (
        <>
          {/* Echte Angebote zuerst — der Partnerblock steht vor unseren Beispieldaten. */}
          {/* Die Suche bleibt bei uns: eingebetteter Rechner statt Weiterleitung. */}
          <C24Rechner
            id="c24pp-package-iframe"
            src="https://files.check24.net/widgets/auto/1178140/c24pp-package-iframe/package-iframe.js"
            data={{ 'data-offer': 'allgemein', 'data-scrollto': 'begin', 'data-forward-url': 'no' }}
            title={t.poweredBy('CHECK24')}
          />
          {/* CHECK24 hat bei uns nur Pauschalreise; reine Hotelsuche deckt Expedia ab. */}
          <PartnerLinks t={t} partner={EXPEDIA.name} links={[{ key: 'hotel', url: EXPEDIA.hotel }]} />
          <PartnerLinks t={t} partner={TRIPCOM.name} links={[{ key: 'hotel', url: TRIPCOM.hotel }]} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ color: '#dcefff', fontWeight: 600 }}>
              {query.city} · {t.results(shown.length)}
              <span style={{ ...subStyle, marginLeft: 8 }}>
                {fmtDate(t, query.checkIn)} – {fmtDate(t, query.checkOut)} · {t.partyText(query)}
              </span>
            </div>
            <Segmented value={sort} onChange={setSort}
              options={[['recommended', t.sortRecommended], ['price', t.sortPriceAsc], ['rating', t.sortRating]]} />
          </div>

          <div style={{ ...card, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', padding: '10px 14px' }}>
            <span style={{ ...subStyle, marginBottom: 0 }}>{t.filters}:</span>
            <label style={{ ...subStyle, marginBottom: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              {t.minStars}
              <select value={minStars} onChange={(e) => setMinStars(+e.target.value)} style={{ ...inputStyle, width: 'auto', padding: '4px 8px' }}>
                <option value={0}>{t.anyStars}</option>
                {[2, 3, 4, 5].map((s) => <option key={s} value={s}>{s}★</option>)}
              </select>
            </label>
            <label style={{ ...subStyle, marginBottom: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              {t.maxPrice} <b style={{ color: '#dcefff' }}>{money(t, maxPrice || priceCap)}</b>
              <input type="range" min={30} max={priceCap || 30} step={10} value={maxPrice || priceCap}
                onChange={(e) => setMaxPrice(+e.target.value >= priceCap ? 0 : +e.target.value)} />
            </label>
            <Chip checked={onlyFreeCancel} onChange={setOnlyFreeCancel}>{t.freeCancel}</Chip>
            <Chip checked={onlyBreakfast} onChange={setOnlyBreakfast}>{t.breakfastIncl}</Chip>
          </div>

          {!SHOW_SAMPLE_RESULTS
            ? <PartnerOnlyNote t={t} />
            : shown.length === 0
              ? <div style={{ ...message, color: 'rgba(160,210,255,0.6)' }}>{t.noHotels}</div>
              : <SourceGroups items={shown} t={t}>
                  {(h) => <HotelCard key={h.id} h={h} t={t} onOpen={() => setOpen(h)} />}
                </SourceGroups>}
        </>
      )}
    </div>
  );
}

function HotelCard({ h, t, onOpen }) {
  return (
    <div style={{ ...card, display: 'flex', gap: 14, padding: 10, flexWrap: 'wrap' }}>
      <button type="button" onClick={onOpen} aria-label={h.name}
        style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', flex: '0 0 auto' }}>
        <img src={h.images[0]} alt="" loading="lazy"
          style={{ width: 190, height: 140, objectFit: 'cover', borderRadius: 9, display: 'block', background: 'rgba(255,255,255,0.06)' }} />
      </button>
      <div style={{ flex: '1 1 220px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <div style={{ fontSize: 11, color: '#8fc4ff', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t.typeOne[h.type]}</div>
        <div style={titleStyle}>{h.name} <Stars n={h.stars} /></div>
        <div style={subStyle}>{t.fromCenter(h.distanceKm)}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Rating value={h.rating} /> <span style={{ ...subStyle, marginBottom: 0 }}>{t.reviews(h.reviews)}</span>
        </div>
        <div style={{ ...subStyle, marginTop: 2 }}>{h.amenities.slice(0, 5).map((a) => t.amenities[a]).join(' · ')}</div>
        {h.freeCancel && <div style={{ fontSize: 12, color: '#7fe0b4' }}>✓ {t.freeCancel}</div>}
      </div>
      <div style={{ flex: '0 0 auto', marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ textAlign: 'right' }}>
          <div style={priceStyle}>{t.from} {money(t, h.from)} <span style={{ fontSize: 11, opacity: 0.7 }}>{t.perNightShort}</span></div>
          <div style={subStyle}>{money(t, h.fromTotal)} {t.totalFor(h.nights)}</div>
        </div>
        <Button onClick={onOpen}>{t.showRooms}</Button>
      </div>
    </div>
  );
}

function HotelDetail({ hotel: h, query, t, onBack, onBook }) {
  const nights = daysBetween(query.checkIn, query.checkOut);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Button kind="secondary" onClick={onBack} style={{ alignSelf: 'flex-start' }}>{t.backToResults}</Button>
      <DemoNote t={t} />
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
        <img src={h.images[0]} alt="" style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 12 }} />
        <img src={h.images[1]} alt="" style={{ width: '100%', height: 260, objectFit: 'cover', borderRadius: 12 }} />
      </div>
      <div>
        <div style={{ fontSize: 11, color: '#8fc4ff', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t.typeOne[h.type]}</div>
        <div style={{ ...titleStyle, fontSize: 20 }}>{h.name} <Stars n={h.stars} /></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Rating value={h.rating} />
          <span style={{ ...subStyle, marginBottom: 0 }}>{t.reviews(h.reviews)} · {t.fromCenter(h.distanceKm)}</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {h.amenities.map((a) => (
            <span key={a} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', color: '#bcdcff' }}>
              {t.amenities[a]}
            </span>
          ))}
        </div>
      </div>

      <div style={{ color: '#dcefff', fontWeight: 600, marginTop: 4 }}>
        {t.rooms} · {fmtDate(t, query.checkIn)} – {fmtDate(t, query.checkOut)} · {t.nights(nights)} · {t.partyText(query)}
      </div>
      {h.rooms.map((r) => (
        <div key={r.id} style={{ ...card, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <div style={titleStyle}>{t.roomNames[r.key]}</div>
            <div style={subStyle}>{t.upTo(r.capacity)} · {r.breakfast ? t.withBreakfast : t.noBreakfast}</div>
            <div style={{ fontSize: 12, color: r.freeCancel ? '#7fe0b4' : 'rgba(255,190,140,0.8)' }}>
              {r.freeCancel ? `✓ ${t.cancelFree}` : t.cancelNot}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={priceStyle}>{money(t, r.total)}</div>
            <div style={subStyle}>{money(t, r.perNight)} {t.perNightShort}</div>
          </div>
          <Button onClick={() => onBook({
            kind: 'hotel',
            image: h.images[0],
            title: h.name,
            subtitle: `${t.roomNames[r.key]} · ${r.breakfast ? t.withBreakfast : t.noBreakfast}`,
            lines: [
              [t.hotelCheckIn, fmtDate(t, query.checkIn)],
              [t.hotelCheckOut, fmtDate(t, query.checkOut)],
              [t.hotelAdults, t.partyText(query)],
              ['', r.freeCancel ? t.cancelFree : t.cancelNot],
            ],
            total: r.total,
          })}>{t.select}</Button>
        </div>
      ))}
    </div>
  );
}

// Adults, children with an age each, and pets — all picked from dropdowns.
function Party({ t, adults, setAdults, childAges, setChildAges, petKind, setPetKind, petCount, setPetCount }) {
  const sel = (value, onChange, options, width) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, ...(width ? { width } : {}) }}>
      {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
    </select>
  );
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const setChildren = (n) => setChildAges((ages) => (n > ages.length ? [...ages, ...Array(n - ages.length).fill(8)] : ages.slice(0, n)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Row>
        <Field label={t.adults}>{sel(adults, (v) => setAdults(+v), range(1, 9).map((n) => [n, n]))}</Field>
        <Field label={t.children}>{sel(childAges.length, (v) => setChildren(+v), range(0, 6).map((n) => [n, n]))}</Field>
        <Field label={t.pets}>{sel(petKind, setPetKind, Object.entries(t.petKinds))}</Field>
        {petKind !== 'none' && (
          <Field label={t.petCount} grow={0}>{sel(petCount, (v) => setPetCount(+v), range(1, 3).map((n) => [n, n]), 80)}</Field>
        )}
      </Row>
      {childAges.length > 0 && (
        <Row>
          {childAges.map((age, i) => (
            <Field key={i} label={t.childAge(i + 1)} grow={0} style={{ minWidth: 120 }}>
              {sel(age, (v) => setChildAges((ages) => ages.map((a, j) => (j === i ? +v : a))),
                range(0, 17).map((n) => [n, n === 0 ? t.ageUnder1 : t.ageYears(n)]))}
            </Field>
          ))}
        </Row>
      )}
    </div>
  );
}
