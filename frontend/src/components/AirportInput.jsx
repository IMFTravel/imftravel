import { useState, useRef, useEffect } from 'react';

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

export default function AirportInput({ value, onChange, placeholder, label }) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef(null);
  const wrapRef = useRef(null);

  function handleChange(e) {
    const v = e.target.value.toUpperCase();
    onChange(v);
    clearTimeout(debounceRef.current);
    if (v.length < 2) { setSuggestions([]); setOpen(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/search/airports?keyword=${encodeURIComponent(v)}`);
        const json = await resp.json();
        setSuggestions(json.data || []);
        setOpen(true);
      } catch { setSuggestions([]); }
    }, 300);
  }

  function pick(item) {
    onChange(item.iataCode);
    setSuggestions([]);
    setOpen(false);
  }

  useEffect(() => {
    function handleClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={wrapRef} style={{ position: 'relative', flex: 1 }}>
      <label style={{ display: 'block', fontSize: 11, color: 'rgba(160,210,255,0.6)', marginBottom: 4, letterSpacing: '0.05em' }}>
        {label}
      </label>
      <input
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        style={inputStyle}
        autoComplete="off"
      />
      {open && suggestions.length > 0 && (
        <ul style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          zIndex: 100,
          margin: '4px 0 0',
          padding: 0,
          listStyle: 'none',
          background: 'rgba(8,20,50,0.97)',
          border: '1px solid rgba(100,180,255,0.25)',
          borderRadius: 8,
          maxHeight: 200,
          overflowY: 'auto',
        }}>
          {suggestions.map((s) => (
            <li
              key={s.iataCode}
              onMouseDown={() => pick(s)}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                color: '#c8e8ff',
                fontSize: 13,
                borderBottom: '1px solid rgba(100,180,255,0.1)',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(30,80,180,0.4)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <span style={{ fontWeight: 700, color: '#60b0ff' }}>{s.iataCode}</span>
              {' — '}{s.name}{s.cityName ? `, ${s.cityName}` : ''}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
