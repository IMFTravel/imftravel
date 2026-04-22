import { useState } from 'react';
import EarthCanvas from './components/EarthCanvas.jsx';
import OrbitButton from './components/OrbitButton.jsx';
import LangSwitcher from './components/LangSwitcher.jsx';
import SearchPanel from './components/SearchPanel.jsx';
import { translations } from './i18n/translations.js';

export default function App() {
  const [lang, setLang] = useState('EN');
  const [showPanel, setShowPanel] = useState(false);
  const t = translations[lang];

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      overflow: 'hidden',
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    }}>
      {/* Background */}
      <EarthCanvas />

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
      }}>
        <div style={{ color: '#60b0ff', fontWeight: 800, fontSize: 18, letterSpacing: '0.08em' }}>
          {t.appTitle}
        </div>
        <LangSwitcher lang={lang} setLang={setLang} />
      </div>

      {/* Center content */}
      <div style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 0,
        padding: '60px 16px 24px',
        overflowY: showPanel ? 'auto' : 'hidden',
      }}>
        {!showPanel ? (
          <>
            <div style={{
              color: 'rgba(160,210,255,0.85)',
              fontSize: 15,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              marginBottom: 32,
            }}>
              {t.appSubtitle}
            </div>
            <OrbitButton
              label={t.searchButton}
              onClick={() => setShowPanel(true)}
            />
          </>
        ) : (
          <div style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            paddingBottom: 32,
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
              ← {t.appTitle}
            </button>
            <SearchPanel t={t} />
          </div>
        )}
      </div>
    </div>
  );
}
