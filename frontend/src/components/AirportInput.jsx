import { useState, useRef, useEffect, useId } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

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

const labelOf = (p) => `${p.type === 'city' ? p.name : p.cityName || p.name} (${p.iataCode})`;

// `value` is the picked place ({ iataCode, ... }) or null. What the user types is
// kept separately, so "Berlin" is never sent to the flight search as a code.
export default function AirportInput({ value, onChange, label, t }) {
  const [text, setText] = useState(value ? labelOf(value) : '');
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | loading | done
  const [active, setActive] = useState(-1);
  const debounceRef = useRef(null);
  const reqRef = useRef(0);
  const wrapRef = useRef(null);
  const selfEdit = useRef(false); // the user is typing: keep their text
  const id = useId();

  // Parent swapped or reset the value — show it. Our own onChange(null) while
  // typing must not wipe what was just typed.
  useEffect(() => {
    if (selfEdit.current && !value) { selfEdit.current = false; return; }
    setText(value ? labelOf(value) : "");
  }, [value?.iataCode]);

  function handleChange(e) {
    const v = e.target.value;
    setText(v);
    if (value) { selfEdit.current = true; onChange(null); }
    setItems([]);
    clearTimeout(debounceRef.current);
    if (v.trim().length < 2) { reqRef.current++; setStatus('idle'); setOpen(v.length > 0); return; }
    setOpen(true);
    setStatus('loading');
    debounceRef.current = setTimeout(async () => {
      const mine = ++reqRef.current;
      try {
        const resp = await fetch(`${API_BASE}/api/search/airports?keyword=${encodeURIComponent(v.trim())}`);
        const json = await resp.json();
        if (mine !== reqRef.current) return; // a newer keystroke already asked
        setItems(resp.ok ? json.data || [] : []);
      } catch {
        if (mine === reqRef.current) setItems([]);
      }
      if (mine === reqRef.current) { setStatus('done'); setActive(0); }
    }, 250);
  }

  function pick(p) {
    onChange(p);
    setText(labelOf(p));
    setItems([]);
    setOpen(false);
    setStatus('idle');
  }

  function onKeyDown(e) {
    if (!open || status !== "done" || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + items.length) % items.length); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(items[active]); }
    else if (e.key === 'Escape') setOpen(false);
  }

  useEffect(() => {
    function handleClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const hint = text.trim().length < 2 ? t.typeToSearch
    : status === 'loading' ? t.loadingPlaces
    : status === 'done' && !items.length ? t.noMatches : null;

  return (
    <div ref={wrapRef} style={{ position: 'relative', flex: 1, minWidth: 180 }}>
      <label htmlFor={id} style={{ display: 'block', fontSize: 11, color: 'rgba(160,210,255,0.6)', marginBottom: 4, letterSpacing: '0.05em' }}>
        {label}
      </label>
      <input
        id={id}
        value={text}
        onChange={handleChange}
        onKeyDown={onKeyDown}
        onFocus={(e) => { if (!value && text) setOpen(true); else if (value) e.target.select(); }}
        placeholder={t.placePlaceholder}
        style={value ? { ...inputStyle, border: '1px solid rgba(96,208,160,0.55)' } : inputStyle}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 && items[active] ? `${id}-o${active}` : undefined}
      />
      {open && (hint || items.length > 0) && (
        <ul id={`${id}-list`} role="listbox" style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
          margin: '4px 0 0', padding: 0, listStyle: 'none',
          background: 'rgba(8,20,50,0.97)', border: '1px solid rgba(100,180,255,0.25)',
          borderRadius: 8, maxHeight: 260, overflowY: 'auto',
        }}>
          {hint && <li style={{ padding: '8px 12px', color: 'rgba(160,210,255,0.5)', fontSize: 13 }}>{hint}</li>}
          {!hint && items.map((p, i) => (
            <li
              key={`${p.type}-${p.iataCode}-${i}`}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }}
              onMouseEnter={() => setActive(i)}
              style={{
                padding: p.type === 'city' ? '8px 12px' : '7px 12px 7px 26px',
                cursor: 'pointer',
                color: '#c8e8ff',
                fontSize: 13,
                borderBottom: '1px solid rgba(100,180,255,0.1)',
                background: i === active ? 'rgba(30,80,180,0.45)' : 'transparent',
              }}
            >
              <span style={{ fontWeight: 700, color: '#60b0ff', marginRight: 8 }}>{p.iataCode}</span>
              {p.type === 'city'
                ? <><b>{p.name}</b> <span style={{ opacity: 0.55 }}>· {t.city}</span></>
                : p.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
