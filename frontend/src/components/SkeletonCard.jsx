export default function SkeletonCard() {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(100,180,255,0.1)',
      borderRadius: 12,
      padding: '16px 18px',
      animation: 'skeletonPulse 1.4s ease-in-out infinite',
    }}>
      <div style={{ height: 14, width: '60%', borderRadius: 6, background: 'rgba(100,180,255,0.12)', marginBottom: 10 }} />
      <div style={{ height: 11, width: '40%', borderRadius: 6, background: 'rgba(100,180,255,0.08)', marginBottom: 8 }} />
      <div style={{ height: 11, width: '50%', borderRadius: 6, background: 'rgba(100,180,255,0.08)' }} />
      <style>{`
        @keyframes skeletonPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }
      `}</style>
    </div>
  );
}
