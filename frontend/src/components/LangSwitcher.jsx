const LANGS = ['DE', 'EN', 'RU'];

export default function LangSwitcher({ lang, setLang }) {
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      {LANGS.map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          style={{
            padding: '4px 10px',
            borderRadius: 6,
            border: lang === l ? '1px solid rgba(100,180,255,0.7)' : '1px solid rgba(100,180,255,0.2)',
            background: lang === l ? 'rgba(30,80,180,0.6)' : 'rgba(255,255,255,0.04)',
            color: lang === l ? '#a0d4ff' : 'rgba(160,200,255,0.5)',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: '0.06em',
            cursor: 'pointer',
            transition: 'all 0.2s',
            fontFamily: 'inherit',
          }}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
