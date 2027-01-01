// Bầu trời sao hữu cơ theo seed cố định: 2 dải tinh vân lệch tâm, 3 lớp sao, vài chòm sao nối nét. Không lát ô lặp.
// Vẽ đúng 1 lần mỗi khi khung đổi cỡ; vòng quỹ đạo xoay là SVG riêng nên không tốn khung hình.
import { useEffect, useRef } from 'react';
import { mulberry32 } from '../game/rng.ts';

const TAU = Math.PI * 2;
/** [số sao trên 100k px², bán kính nhỏ, bán kính lớn, độ mờ, màu] */
const LAYERS: [number, number, number, number, string][] = [
  [22, 0.4, 0.65, 0.42, '#9fc4ff'],
  [7, 0.65, 0.95, 0.65, '#d8f3ff'],
  [1.6, 0.95, 1.3, 0.9, '#ffe9b0'],
];
/** Tinh vân: [tâm x, tâm y, bán kính theo cạnh dài, rgb, độ đậm] */
const NEBULAE: [number, number, number, string, number][] = [
  [0.16, 0.22, 0.48, '52 92 220', 0.3],
  [0.34, 0.38, 0.34, '34 180 190', 0.17],
  [0.86, 0.76, 0.52, '112 70 190', 0.27],
  [0.68, 0.9, 0.34, '30 150 170', 0.17],
];
/** Chòm sao (toạ độ theo tỉ lệ khung). */
const CONSTELLATIONS: [number, number][][] = [
  [[0.05, 0.13], [0.1, 0.08], [0.16, 0.12], [0.19, 0.2], [0.26, 0.18]],
  [[0.76, 0.09], [0.82, 0.15], [0.9, 0.11], [0.94, 0.2]],
  [[0.07, 0.72], [0.13, 0.79], [0.11, 0.88], [0.2, 0.9]],
  [[0.8, 0.52], [0.87, 0.48], [0.92, 0.58], [0.84, 0.62], [0.8, 0.52]],
];

function paint(c: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  const random = mulberry32(seed);
  const side = Math.max(w, h);
  for (const [x, y, r, rgb, alpha] of NEBULAE) {
    const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * side);
    g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
    g.addColorStop(0.55, `rgb(${rgb} / ${alpha * 0.35})`);
    g.addColorStop(1, `rgb(${rgb} / 0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  for (const [density, small, large, alpha, color] of LAYERS) {
    c.fillStyle = color;
    const count = Math.round((w * h * density) / 100_000);
    for (let i = 0; i < count; i++) {
      const x = random() * w;
      const y = random() * h;
      const r = small + random() * (large - small);
      c.globalAlpha = alpha * (0.45 + random() * 0.55);
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (r > 1.15) {
        c.globalAlpha *= 0.35;
        c.fillRect(x - r * 3, y - 0.35, r * 6, 0.7);
        c.fillRect(x - 0.35, y - r * 3, 0.7, r * 6);
      }
    }
  }
  c.strokeStyle = '#8fc4ef';
  c.fillStyle = '#e8f6ff';
  c.lineWidth = 0.7;
  for (const stars of CONSTELLATIONS) {
    c.globalAlpha = 0.24;
    c.beginPath();
    stars.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
    c.stroke();
    c.globalAlpha = 0.7;
    for (const [x, y] of stars) {
      c.beginPath();
      c.arc(x * w, y * h, 0.9 + random() * 0.4, 0, TAU);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

export function StarSky({ seed = 7 }: { seed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const draw = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      const c = canvas.getContext('2d')!;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(c, w, h, seed);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [seed]);

  return (
    <div className="starsky" aria-hidden>
      <canvas ref={ref} />
      <svg viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice">
        <g className="orbit-spin" fill="none" stroke="#f4c753">
          <ellipse rx="92" ry="38" strokeWidth="0.18" />
          <ellipse rx="70" ry="54" strokeWidth="0.14" transform="rotate(34)" strokeDasharray="0.6 2.4" />
          <circle cx="92" r="0.9" fill="#f4c753" stroke="none" />
          <circle cx="-70" cy="0" r="0.6" fill="#8ff5e2" stroke="none" transform="rotate(34)" />
        </g>
      </svg>
    </div>
  );
}
