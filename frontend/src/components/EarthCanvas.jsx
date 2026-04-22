import { useEffect, useRef } from 'react';

const STARS = 320;
const GLOBE_RADIUS = 180;

function randomStars(count) {
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.4 + 0.3,
    opacity: Math.random() * 0.7 + 0.3,
  }));
}

const stars = randomStars(STARS);

export default function EarthCanvas() {
  const canvasRef = useRef(null);
  const angleRef = useRef(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Stars
      stars.forEach((s) => {
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${s.opacity})`;
        ctx.fill();
      });

      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.38;
      const angle = angleRef.current;

      // Glow
      const glow = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R * 1.2);
      glow.addColorStop(0, 'rgba(80,160,255,0.18)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Ocean
      const ocean = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.05, cx, cy, R);
      ocean.addColorStop(0, '#1a6bcc');
      ocean.addColorStop(0.5, '#0d3d7a');
      ocean.addColorStop(1, '#071e3d');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = ocean;
      ctx.fill();

      // Landmasses (simplified continents as ellipses)
      const lands = [
        { dx: 0.18, dy: -0.12, rx: 0.22, ry: 0.28 },   // Europe/Africa
        { dx: -0.32, dy: -0.05, rx: 0.28, ry: 0.32 },   // Americas
        { dx: 0.42, dy: 0.02, rx: 0.20, ry: 0.25 },     // Asia
        { dx: 0.38, dy: 0.38, rx: 0.14, ry: 0.12 },     // Australia
        { dx: 0.05, dy: 0.46, rx: 0.30, ry: 0.10 },     // Antarctica
      ];

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      lands.forEach((l) => {
        const lx = cx + Math.cos(angle + l.dx * Math.PI * 2) * R * 0.6;
        const ly = cy + l.dy * R;
        ctx.beginPath();
        ctx.ellipse(lx, ly, l.rx * R, l.ry * R, angle * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34,120,60,0.72)';
        ctx.fill();
      });

      // Latitude lines
      ctx.strokeStyle = 'rgba(100,180,255,0.12)';
      ctx.lineWidth = 0.8;
      for (let lat = -60; lat <= 60; lat += 30) {
        const ry2 = Math.cos((lat * Math.PI) / 180) * R;
        const yOff = Math.sin((lat * Math.PI) / 180) * R;
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOff, ry2, ry2 * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Longitude lines
      for (let i = 0; i < 6; i++) {
        const a = angle + (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(Math.cos(a)) * R, R, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // Specular highlight
      const shine = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.38, 0, cx - R * 0.35, cy - R * 0.38, R * 0.65);
      shine.addColorStop(0, 'rgba(255,255,255,0.22)');
      shine.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = shine;
      ctx.fill();

      // Rim
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(100,180,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      angleRef.current += 0.0025;
      rafRef.current = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        background: 'radial-gradient(ellipse at 50% 40%, #0a1628 0%, #020810 100%)',
      }}
    />
  );
}
