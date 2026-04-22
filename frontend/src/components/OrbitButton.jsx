import { useState } from 'react';

export default function OrbitButton({ onClick, label }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      style={{
        position: 'relative',
        width: 120,
        height: 120,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
      }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Outer ring */}
      <div style={{
        position: 'absolute',
        width: 110,
        height: 110,
        borderRadius: '50%',
        border: '1.5px solid rgba(100,180,255,0.30)',
        animation: 'orbitSpin 8s linear infinite',
        boxShadow: hovered ? '0 0 20px rgba(100,180,255,0.2)' : 'none',
        transition: 'box-shadow 0.3s',
      }} />
      {/* Middle ring */}
      <div style={{
        position: 'absolute',
        width: 88,
        height: 88,
        borderRadius: '50%',
        border: '1px solid rgba(100,180,255,0.18)',
        animation: 'orbitSpin 5s linear infinite reverse',
      }} />
      {/* Button core */}
      <button
        style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          border: '1.5px solid rgba(100,180,255,0.6)',
          background: hovered
            ? 'radial-gradient(circle, rgba(30,90,200,0.9) 0%, rgba(10,30,80,0.95) 100%)'
            : 'radial-gradient(circle, rgba(20,60,160,0.85) 0%, rgba(5,15,50,0.9) 100%)',
          color: '#a0d4ff',
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          cursor: 'pointer',
          outline: 'none',
          boxShadow: hovered
            ? '0 0 24px rgba(60,140,255,0.5), inset 0 0 12px rgba(60,140,255,0.15)'
            : '0 0 12px rgba(60,140,255,0.2)',
          transition: 'all 0.25s',
          fontFamily: 'inherit',
        }}
      >
        {label}
      </button>
      <style>{`
        @keyframes orbitSpin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
