import { useMemo, useState } from 'react';
import { searchCars, searchMotorbikes, CAR_CLASSES, MOTO_CLASSES } from '../../data/mock.js';
import { CHECK24 } from '../../data/partners.js';
import {
  inputStyle, card, titleStyle, subStyle, priceStyle, message, Field, Row, Button, Chip, Rating,
  SourceGroups, PartnerLinks, PartnerOnlyNote, SHOW_SAMPLE_RESULTS, C24Rechner,
  money, localDate, fmtDate, Segmented,
} from '../ui.jsx';

export default function CarsSection({ t, onBook, onSearched }) {
  const [vehicle, setVehicle] = useState('car');
  const [place, setPlace] = useState('');
  const [same, setSame] = useState(true);
  const [returnPlace, setReturnPlace] = useState('');
  const [from, setFrom] = useState(`${localDate(7)}T10:00`);
  const [to, setTo] = useState(`${localDate(10)}T10:00`);
  const [age, setAge] = useState(true);
  const [classes, setClasses] = useState([]);
  const [problem, setProblem] = useState('');
  const [query, setQuery] = useState(null);
  const [sort, setSort] = useState('price');
  const [onlyAuto, setOnlyAuto] = useState(false);

  const moto = vehicle === 'moto';
  const classList = moto ? MOTO_CLASSES : CAR_CLASSES;
  const className = (c) => (moto ? t.motoClassNames[c] : t.classes[c]);

  function switchVehicle(v) {
    setVehicle(v);
    setClasses([]);
    setQuery(null);
  }

  function submit(e) {
    e.preventDefault();
    setProblem('');
    if (!place.trim()) return setProblem(t.enterPlace);
    if (!same && !returnPlace.trim()) return setProblem(t.enterReturnPlace);
    if (to <= from) return setProblem(t.returnAfterPickup);
    onSearched?.();
    setQuery({ vehicle, place: place.trim(), returnPlace: same ? place.trim() : returnPlace.trim(), from, to, classes });
  }

  const shown = useMemo(() => {
    if (!query) return [];
    const list = (query.vehicle === 'moto' ? searchMotorbikes(query) : searchCars(query)).filter((c) => c.moto || !onlyAuto || c.automatic);
    return sort === 'rating' ? list.sort((a, b) => b.rating - a.rating) : list.sort((a, b) => a.total - b.total);
  }, [query, sort, onlyAuto]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={submit} onInput={() => problem && setProblem('')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Segmented value={vehicle} onChange={switchVehicle} options={[['car', t.vehicles.car], ['moto', t.vehicles.moto]]} />

        <Row>
          <Field label={t.pickupPlace}>
            <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder={t.pickupPlaceholder} style={inputStyle} />
          </Field>
          {/* Always visible: while "same place" is ticked it mirrors the pick-up;
              clicking into it to type another place unticks the box. */}
          <Field label={t.returnPlace}>
            <input
              value={same ? place : returnPlace}
              onChange={(e) => setReturnPlace(e.target.value)}
              onFocus={() => { if (same) { setSame(false); setReturnPlace(''); } }}
              placeholder={t.pickupPlaceholder}
              style={same ? { ...inputStyle, opacity: 0.55 } : inputStyle}
            />
          </Field>
        </Row>
        <Chip checked={same} onChange={setSame}>{t.sameReturn}</Chip>

        <Row>
          <Field label={t.pickupAt}>
            <input type="datetime-local" required min={`${localDate(0)}T00:00`} value={from} onChange={(e) => setFrom(e.target.value)} style={inputStyle} />
          </Field>
          <Field label={t.returnAt}>
            <input type="datetime-local" required min={from} value={to} onChange={(e) => setTo(e.target.value)} style={inputStyle} />
          </Field>
        </Row>

        <div>
          <div style={{ fontSize: 11, color: 'rgba(160,210,255,0.65)', marginBottom: 6, letterSpacing: '0.05em' }}>{moto ? t.motoClasses : t.carClasses}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Chip checked={classes.length === 0} onChange={() => setClasses([])}>{t.allTypes}</Chip>
            {classList.map((c) => (
              <Chip key={c} checked={classes.includes(c)}
                onChange={(on) => setClasses((cs) => (on ? [...cs, c] : cs.filter((x) => x !== c)))}>{className(c)}</Chip>
            ))}
          </div>
        </div>
        <Chip checked={age} onChange={setAge}>{t.driverAge}</Chip>
        {problem && <div role="alert" style={{ ...message, color: '#ffb070', padding: 0 }}>{problem}</div>}
        <Button type="submit">{t.searchButton}</Button>
      </form>

      {query && (
        <>
          {/* Echtes Angebot zuerst: CHECK24 zahlt 7 % vom Verkauf, Expedia zahlte
              bis zu 4 % und erst nach der Reise. */}
          <C24Rechner
            id="c24pp-rentalcar-iframe"
            src="https://files.check24.net/widgets/auto/1178140/c24pp-rentalcar-iframe/rentalcar-iframe.js"
            data={{ 'data-scrollto': 'begin' }}
            title={t.poweredBy('CHECK24')}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ color: '#dcefff', fontWeight: 600 }}>
              {query.place}{query.returnPlace.toLowerCase() !== query.place.toLowerCase() ? ` → ${query.returnPlace}` : ''}
              <span style={{ ...subStyle, marginLeft: 8 }}>{fmtDate(t, query.from)} – {fmtDate(t, query.to)}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {query.vehicle === 'car' && <Chip checked={onlyAuto} onChange={setOnlyAuto}>{t.automatic}</Chip>}
              <Segmented value={sort} onChange={setSort} options={[['price', t.sortPriceAsc], ['rating', t.sortRating]]} />
            </div>
          </div>
          {!SHOW_SAMPLE_RESULTS && <PartnerOnlyNote t={t} />}
          {SHOW_SAMPLE_RESULTS && shown.length === 0 && <div style={{ ...message, color: 'rgba(160,210,255,0.6)' }}>{t.noResults}</div>}
          {SHOW_SAMPLE_RESULTS && <SourceGroups items={shown} t={t}>
          {(c) => (
            <div key={c.id} style={{ ...card, display: 'flex', gap: 14, padding: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <img src={c.image} alt="" loading="lazy" style={{ width: 170, height: 110, objectFit: 'cover', borderRadius: 9 }} />
              <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                <div style={{ fontSize: 11, color: '#8fc4ff', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {c.moto ? t.motoClassNames[c.cls] : t.classes[c.cls]}
                </div>
                <div style={titleStyle}>{c.model} <span style={{ ...subStyle, fontWeight: 400 }}>{t.orSimilar}</span></div>
                <div style={subStyle}>
                  {c.moto
                    ? [t.licence(c.licence), c.helmet && t.helmet, c.unlimitedKm && t.unlimitedKm].filter(Boolean).join(' · ')
                    : `${t.seats(c.seats)} · ${t.doors(c.doors)} · ${c.automatic ? t.automatic : t.manual}${c.unlimitedKm ? ` · ${t.unlimitedKm}` : ''}`}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Rating value={c.rating} /> <span style={{ ...subStyle, marginBottom: 0 }}>{c.supplier}</span>
                </div>
                {c.freeCancel && <div style={{ fontSize: 12, color: '#7fe0b4' }}>✓ {t.freeCancel}</div>}
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                <div>
                  <div style={priceStyle}>{money(t, c.total)}</div>
                  <div style={subStyle}>{money(t, c.perDay)} {t.perDay} · {t.totalDays(c.days)}</div>
                  {c.oneWay > 0 && <div style={subStyle}>{t.oneWayFee} ({money(t, c.oneWay)})</div>}
                </div>
                <Button onClick={() => onBook({
                  kind: 'car',
                  image: c.image,
                  title: `${c.model} ${t.orSimilar}`,
                  subtitle: `${className(c.cls)} · ${c.supplier}`,
                  lines: [
                    [t.pickupPlace, `${query.place} · ${fmtDate(t, query.from)} ${query.from.slice(11, 16)}`],
                    [t.returnPlace, `${query.returnPlace} · ${fmtDate(t, query.to)} ${query.to.slice(11, 16)}`],
                    ['', c.freeCancel ? t.cancelFree : t.cancelNot],
                  ],
                  total: c.total,
                })}>{t.select}</Button>
              </div>
            </div>
          )}
          </SourceGroups>}
        </>
      )}
    </div>
  );
}
