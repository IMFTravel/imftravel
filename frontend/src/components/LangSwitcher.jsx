import { useEffect, useRef, useState } from 'react';
import { langs, FLAGS, LANG_CODES } from '../i18n/all.js';
// Flags are self-hosted SVGs (no external request, DSGVO) — emoji flags don't render on Windows.
import 'flag-icons/css/flag-icons.min.css';

const Flag = ({ code, size = 16 }) => (
  <span className={`fi fi-${FLAGS[code]}`} style={{ width: size * 1.33, height: size, borderRadius: 2, flex: '0 0 auto' }} />
);

export default function LangSwitcher({ lang, setLang }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div ref={box} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox" aria-expanded={open} aria-label={langs[lang].language || 'Language'}
        style={{
          display: 'flex', alignItems: 'center', gap: 7, padding: '5px 10px', borderRadius: 7,
          border: '1px solid rgba(100,180,255,0.3)', background: 'rgba(255,255,255,0.05)',
          color: '#a0d4ff', fontSize: 12, fontWeight: 600, letterSpacing: '0.06em',
          cursor: 'pointer', fontFamily: 'inherit',
        }}
      >
        <Flag code={lang} />
        {lang}
        <span style={{ fontSize: 9, opacity: 0.7 }}>▼</span>
      </button>

      {open && (
        <ul
          role="listbox" tabIndex={-1}
          style={{
            position: 'absolute', top: 'calc(100% + 6px)', insetInlineEnd: 0, zIndex: 20,
            margin: 0, padding: 4, listStyle: 'none',
            width: 200, maxHeight: 'min(60vh, 420px)', overflowY: 'auto',
            borderRadius: 10, border: '1px solid rgba(100,180,255,0.25)',
            background: 'rgba(8,16,34,0.96)', backdropFilter: 'blur(8px)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          }}
        >
          {LANG_CODES.map((c) => (
            <li key={c}>
              <button
                role="option" aria-selected={c === lang}
                onClick={() => { setLang(c); setOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 9, width: '100%',
                  padding: '7px 9px', borderRadius: 7, border: 'none', cursor: 'pointer',
                  background: c === lang ? 'rgba(30,80,180,0.55)' : 'transparent',
                  color: c === lang ? '#cbe7ff' : 'rgba(180,215,255,0.8)',
                  fontSize: 13, fontFamily: 'inherit', textAlign: 'left',
                }}
                onMouseEnter={(e) => { if (c !== lang) e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                onMouseLeave={(e) => { if (c !== lang) e.currentTarget.style.background = 'transparent'; }}
              >
                <Flag code={c} size={15} />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {langs[c].langName || c}
                </span>
                <span style={{ fontSize: 10, opacity: 0.55, letterSpacing: '0.06em' }}>{c}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
