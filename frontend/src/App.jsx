import { useState, useEffect } from 'react';
import EarthCanvas from './components/EarthCanvas.jsx';
import LangSwitcher from './components/LangSwitcher.jsx';
import SearchPanel from './components/SearchPanel.jsx';
import Legal from './components/Legal.jsx';
import { langs, detectLang } from './i18n/all.js';

export default function App() {
  // The visitor's own language when we speak it, German otherwise.
  const [lang, setLang] = useState(detectLang);
  const [showPanel, setShowPanel] = useState(false);
  const [opened, setOpened] = useState(false); // keep the search once opened, so "back" loses nothing
  const [route, setRoute] = useState([]);      // places picked in the search, drawn on the globe
  const [legal, setLegal] = useState(null);    // 'imprint' | 'privacy' — required on every page (§ 5 DDG)
  const openPanel = () => { setOpened(true); setShowPanel(true); };
  const t = langs[lang];

  useEffect(() => {
    document.documentElement.lang = lang.toLowerCase();
    document.documentElement.dir = t.dir || 'ltr';   // Arabic reads right to left
    document.title = t.pageTitle;
  }, [lang, t]);

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      overflow: 'hidden',
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    }}>
      {/* Background */}
      <EarthCanvas
        label={showPanel ? null : t.globeLabel}
        onStart={showPanel ? null : openPanel}
        route={route}
      />

      {/* Top bar */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 24px',
        // content scrolls underneath — fade it out behind logo and language switch
        background: 'linear-gradient(rgba(2,6,18,0.92), rgba(2,6,18,0.6) 70%, rgba(2,6,18,0))',
        pointerEvents: 'none',
      }}>
        <div style={{ color: '#60b0ff', fontFamily: '"Commissioner", "Segoe UI", system-ui, sans-serif', fontWeight: 200, fontSize: 22, letterSpacing: '0.06em' }}>
          {t.appTitle}
        </div>
        <div style={{ pointerEvents: 'auto' }}><LangSwitcher lang={lang} setLang={setLang} /></div>
      </div>

      {/* Center content */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        padding: '60px 16px 24px',
        overflowY: 'auto',
        // the globe underneath takes the clicks until the panel is open
        pointerEvents: showPanel ? 'auto' : 'none',
      }}>
        {opened && (
          <div style={{
            width: "100%",
            margin: "auto 0", // centred when short, scrolls from the top when long
            display: showPanel ? "flex" : "none",
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            paddingBottom: 96,        // clear of the Impressum pill at the bottom
          }}>
            <button
              onClick={() => setShowPanel(false)}
              style={{
                background: 'none',
                border: 'none',
                color: 'rgba(160,210,255,0.5)',
                cursor: 'pointer',
                fontSize: 12,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                fontFamily: 'inherit',
                padding: '4px 8px',
              }}
            >
              ← {t.back}
            </button>
            <SearchPanel t={t} onClose={() => setShowPanel(false)} onRoute={setRoute} />
          </div>
        )}
      </div>

      {/* Imprint and privacy notice must be reachable from anywhere on the site. */}
      <div style={{
        // Clear of the macOS dock, which otherwise eats clicks at the very bottom.
        position: 'absolute', bottom: 44, left: 0, right: 0, zIndex: 25,
        display: 'flex', justifyContent: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 4,
          padding: '2px 8px', borderRadius: 999,
          border: '1px solid rgba(120,190,255,0.22)', background: 'rgba(6,16,42,0.55)',
          backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
        }}>
          {[['imprint', t.imprint], ['privacy', t.privacy], ['terms', t.terms]].map(([key, label], i) => (
            <span key={key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {i > 0 && <span style={{ color: 'rgba(150,195,255,0.4)' }}>·</span>}
              {/* Comfortable hit target — the text alone was 15 px high. */}
              <button onClick={() => setLegal(key)} style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: '10px 12px',
                color: 'rgba(190,220,255,0.9)', fontSize: 13, fontFamily: 'inherit',
                textDecoration: 'underline', textUnderlineOffset: 3,
              }}>{label}</button>
            </span>
          ))}
        </div>
      </div>
      {legal && <Legal page={legal} lang={lang} t={t} onClose={() => setLegal(null)} />}
    </div>
  );
}
