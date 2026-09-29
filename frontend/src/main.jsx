import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
// Fonts are served from our own site — loading them from Google leaks visitor IPs (DSGVO, LG München 2022).
import '@fontsource/commissioner/200.css';

// A crash shows a plain apology, never a stack trace; the detail goes to the console.
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return React.createElement('div', {
      style: { color: '#c8e8ff', padding: 32, textAlign: 'center', fontFamily: 'system-ui, sans-serif' },
    },
    React.createElement('p', null, 'Etwas ist schiefgelaufen. Bitte Seite neu laden.'),
    React.createElement('p', { style: { opacity: 0.6, fontSize: 13 } }, 'Something went wrong — please reload. · Что-то пошло не так — обновите страницу.'),
    React.createElement('button', {
      onClick: () => location.reload(),
      style: { marginTop: 12, padding: '8px 18px', borderRadius: 8, cursor: 'pointer' },
    }, '↻'));
  }
}

createRoot(document.getElementById('root')).render(
  React.createElement(ErrorBoundary, null,
    React.createElement(React.StrictMode, null,
      React.createElement(App)
    )
  )
);
