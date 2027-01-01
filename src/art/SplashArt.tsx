// Poster màn nạp: trời hoàng hôn · pháo đài nổi 2 lớp · mây viền sáng · Xúc Xắc Ngà Đỏ giữa vòng thiên văn.
// `stage` là vùng trống phía trên logo: tâm điểm luôn nằm gọn trong đó.
import { useRef, type RefObject } from 'react';
import { mulberry32 } from '../game/rng.ts';
import type { Ctx } from '../render/draw.ts';
import { paintHeroDie } from './heroDie.ts';
import { diamond, glow, paintCloudBank, sparkle } from './sky.ts';
import { useCanvasScene } from './useCanvasScene.ts';

const TAU = Math.PI * 2;

interface Layout { w: number; h: number; top: number; area: number; cx: number; cy: number; hero: number; ring: number }

function paintHeaven(c: Ctx, { w, h }: Layout): void {
  const sky = c.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of [[0, '#0d1440'], [0.24, '#1c2f73'], [0.46, '#1f6d8e'], [0.62, '#52aeac'], [0.74, '#f2c193'], [0.8, '#d98f92'], [0.9, '#554785'], [1, '#1b1f4e']] as const) {
    sky.addColorStop(at, color);
  }
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const side = Math.max(w, h);
  // Tinh vân sapphire · ngọc lam · tím.
  for (const [x, y, r, rgb, alpha] of [[0.12, 0.18, 0.4, '58 104 235', 0.42], [0.86, 0.12, 0.36, '134 84 214', 0.4], [0.72, 0.36, 0.28, '38 196 190', 0.22], [0.24, 0.42, 0.26, '44 180 200', 0.2]] as const) {
    glow(c, x * w, y * h, r * side, rgb, alpha);
  }
  // Sao 3 cỡ, rải theo seed, thưa dần về chân trời.
  const random = mulberry32(23);
  for (const [density, radius, alpha] of [[24, 0.55, 0.5], [7, 0.95, 0.75], [1.5, 1.5, 0.95]] as const) {
    const count = Math.round((w * h * density) / 100_000);
    for (let i = 0; i < count; i++) {
      const x = random() * w;
      const y = random() ** 1.5 * h * 0.62;
      c.globalAlpha = alpha * (0.4 + random() * 0.6);
      c.fillStyle = i % 5 === 0 ? '#ffe9b0' : '#dff2ff';
      c.beginPath();
      c.arc(x, y, radius * (0.75 + random() * 0.5), 0, TAU);
      c.fill();
      if (radius > 1.2 && i % 2 === 0) sparkle(c, x, y, 3 + random() * 3, '#eaf8ff');
    }
  }
  c.globalAlpha = 1;
  glow(c, w * 0.5, h * 0.76, side * 0.46, '255 214 150', 0.6);
}

/** God-rays: chùm ấm từ góc trên trái, chùm lạnh từ góc trên phải. */
function paintGodRays(c: Ctx, { w, h }: Layout, t: number): void {
  const len = Math.hypot(w, h);
  c.save();
  c.globalCompositeOperation = 'screen';
  for (const [ox, base, rgb] of [[w * 0.08, 0.5, '255 220 160'], [w * 0.92, Math.PI - 0.5, '150 220 255']] as const) {
    for (let i = 0; i < 4; i++) {
      const a = base + (i - 1.5) * 0.23;
      const spread = 0.028 + (i % 2) * 0.026;
      const g = c.createLinearGradient(ox, -40, ox + Math.cos(a) * len * 0.8, Math.sin(a) * len * 0.8);
      g.addColorStop(0, `rgb(${rgb} / ${0.14 + Math.sin(t * 0.5 + i * 1.7) * 0.04})`);
      g.addColorStop(1, `rgb(${rgb} / 0)`);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(ox, -40);
      c.lineTo(ox + Math.cos(a - spread) * len, Math.sin(a - spread) * len);
      c.lineTo(ox + Math.cos(a + spread) * len, Math.sin(a + spread) * len);
      c.fill();
    }
  }
  c.restore();
}

/** Pháo đài nổi. `far` = lớp xa: một màu sương, cửa sổ mờ; lớp gần có đá hai sắc và đèn vàng ấm. */
function paintKeep(c: Ctx, x: number, y: number, s: number, far: boolean): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.globalAlpha = far ? 0.55 : 1;
  const tone = (a: string, b: string, y0: number, y1: number) => {
    const g = c.createLinearGradient(-50, y0, 50, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  const stone = far ? '#5f77ad' : tone('#e9cfae', '#6b5a8c', -90, 10);
  const roof = far ? '#46609c' : tone('#6fe6da', '#195b78', -130, -50);
  // Đảo đá đáy.
  c.fillStyle = far ? '#48598f' : tone('#6d5a88', '#2a2455', 0, 60);
  c.beginPath();
  c.moveTo(-66, 0);
  for (const [px, py] of [[-46, 30], [-30, 22], [-8, 62], [8, 34], [26, 44], [44, 18], [66, 0]] as const) c.lineTo(px, py);
  c.fill();
  for (const [tx, tw, th] of [[-42, 22, 56], [36, 20, 46], [-6, 32, 88], [54, 12, 28]] as const) {
    c.fillStyle = stone;
    c.fillRect(tx - tw / 2, -th, tw, th + 2);
    c.fillStyle = roof;
    c.beginPath();
    c.moveTo(tx - tw * 0.68, -th);
    c.quadraticCurveTo(tx - tw * 0.2, -th - tw * 0.5, tx, -th - tw * 1.5);
    c.quadraticCurveTo(tx + tw * 0.2, -th - tw * 0.5, tx + tw * 0.68, -th);
    c.fill();
    if (!far) {
      c.fillStyle = '#f4c753';
      c.fillRect(tx - tw * 0.62, -th - 1.5, tw * 1.24, 3);
      diamond(c, tx, -th - tw * 1.55, 2.2, 4);
      c.fill();
    }
    for (let wy = -th + 10; wy < -14; wy += 19) {
      for (const dx of tw > 28 ? [-7, 7] : [0]) {
        if (!far) glow(c, tx + dx, wy + 4, 11, '255 190 90', 0.75);
        c.fillStyle = far ? '#ffdf9e' : '#ffe9a6';
        c.beginPath();
        c.moveTo(tx + dx - 2.4, wy + 9);
        c.lineTo(tx + dx - 2.4, wy + 2.4);
        c.arc(tx + dx, wy + 2.4, 2.4, Math.PI, 0);
        c.lineTo(tx + dx + 2.4, wy + 9);
        c.fill();
      }
    }
  }
  c.fillStyle = stone;
  c.fillRect(-64, -14, 128, 16);
  c.fillStyle = far ? '#7f93c4' : '#f4c753';
  c.fillRect(-66, -16, 132, 2.5);
  if (!far) for (const lx of [-54, -24, 20, 52]) glow(c, lx, -6, 13, '255 196 90', 0.95);
  c.restore();
}

/** Cụm mây mềm có viền sáng: lớp viền lệch lên trên, lớp thân phủ đè. */
function cloudLayer(c: Ctx, x: number, y: number, half: number, r: number, body: string, rim: string, alpha: number, t: number): void {
  paintCloudBank(c, x, y - r * 0.22, half, r, rim, alpha * 0.85, t);
  paintCloudBank(c, x, y + r * 0.12, half, r, body, alpha, t);
}

/** Vòng rune / đồng hồ thiên văn mảnh, màu vàng sâm-panh. */
function paintRuneRing(c: Ctx, x: number, y: number, r: number, t: number): void {
  c.save();
  c.translate(x, y);
  c.shadowColor = 'rgb(255 220 140 / 0.9)';
  c.shadowBlur = 12;
  c.strokeStyle = '#f7dfa0';
  c.fillStyle = '#ffeab0';
  const circle = (radius: number, width: number, alpha: number) => {
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, radius, 0, TAU);
    c.stroke();
  };
  circle(r, 1.8, 0.9);
  circle(r * 0.91, 0.8, 0.6);
  circle(r * 0.7, 1, 0.45);
  c.save();
  c.rotate(t * 0.06);
  c.globalAlpha = 0.75;
  for (let i = 0; i < 60; i++) {
    c.lineWidth = i % 5 === 0 ? 1.8 : 0.8;
    c.beginPath();
    c.moveTo(0, -r * 0.91);
    c.lineTo(0, -r * (i % 5 === 0 ? 0.99 : 0.955));
    c.stroke();
    c.rotate(TAU / 60);
  }
  for (let i = 0; i < 8; i++) {
    c.save();
    c.rotate((i * TAU) / 8);
    diamond(c, 0, -r * 0.805, r * 0.022, r * 0.042);
    c.fill();
    c.restore();
  }
  c.restore();
  for (const [speed, tilt, angle] of [[0.35, 0.36, -0.42], [-0.26, 0.3, 0.5]] as const) {
    c.save();
    c.rotate(angle);
    c.globalAlpha = 0.65;
    c.lineWidth = 1.1;
    c.beginPath();
    c.ellipse(0, 0, r * 1.06, r * 1.06 * tilt, 0, 0, TAU);
    c.stroke();
    const a = t * speed + angle * 5;
    c.globalAlpha = 1;
    diamond(c, Math.cos(a) * r * 1.06, Math.sin(a) * r * 1.06 * tilt, 4, 6);
    c.fill();
    c.restore();
  }
  c.restore();
}

/** Tia lấp lánh kim cương: quầng + sao 4 cánh. */
function twinkle(c: Ctx, x: number, y: number, r: number): void {
  glow(c, x, y, r * 2.2, '190 245 255', 0.55);
  sparkle(c, x, y, r, '#fffdf0');
}

/** Phần đứng yên (trời, sao, pháo đài xa) vẽ 1 lần vào canvas phụ. */
function paintBackdrop(c: Ctx, layout: Layout): void {
  const { w, h, top, area, cx, ring } = layout;
  paintHeaven(c, layout);
  const narrow = w < 700;
  const s = Math.max(0.45, Math.min(1.25, area / 440));
  const off = Math.max(ring * 1.25, w * 0.24);
  const far = narrow
    ? [[w * 0.16, top + area * 0.17, 0.42], [w * 0.85, top + area * 0.27, 0.34]] as const
    : [[cx - off, top + area * 0.34, s * 0.62], [cx + off * 1.08, top + area * 0.22, s * 0.52], [cx - off * 1.75, top + area * 0.72, s * 0.42]] as const;
  for (const [x, y, scale] of far) paintKeep(c, x, y, scale, true);
  cloudLayer(c, cx, h * 0.71, w * 0.62, h * 0.07, '122 128 200', '190 226 250', 0.48, 0);
}

export function SplashArt({ stage, dice }: { stage: RefObject<HTMLDivElement | null>; dice: string }) {
  const cache = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const ref = useCanvasScene((c, w, h, t) => {
    const top = stage.current?.offsetTop ?? 0;
    const area = stage.current?.offsetHeight || h * 0.6;
    const wide = w >= 700;
    const hero = Math.round(wide ? Math.max(128, Math.min(160, area * 0.32)) : Math.max(104, Math.min(120, area * 0.28)));
    const cx = w / 2;
    const ring = Math.min(w * 0.44, area * 0.46, hero * 1.72);
    const cy = top + Math.max(area * (area > 700 ? 0.56 : 0.5), ring + 8);
    const layout: Layout = { w, h, top, area, cx, cy, hero, ring };

    const ratio = c.getTransform().a;
    const key = `${w}:${h}:${top}:${area}:${ratio}`;
    if (cache.current?.key !== key) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      const back = canvas.getContext('2d')!;
      back.scale(ratio, ratio);
      paintBackdrop(back, layout);
      cache.current = { key, canvas };
    }
    c.drawImage(cache.current.canvas, 0, 0, w, h);
    paintGodRays(c, layout, t);

    // Pháo đài gần, cửa sổ sáng đèn.
    const s = Math.max(0.5, Math.min(1.35, area / 400));
    const off = Math.min(w * 0.38, Math.max(ring * 1.75, w * 0.31));
    const near = wide
      ? [[cx - off, top + area * 0.76, s], [cx + off, top + area * 0.64, s * 0.86]] as const
      : [[w * 0.11, top + area * 0.87, 0.6], [w * 0.9, top + area * 0.79, 0.52]] as const;
    near.forEach(([x, y, scale], i) => paintKeep(c, x, y + Math.sin(t * 0.8 + i * 3) * 4, scale, false));
    cloudLayer(c, cx, h * 0.795, w * 0.64, h * 0.06, '150 118 184', '255 214 160', 0.72, t * 0.8);

    glow(c, cx, cy, ring * 1.25, '255 222 150', 0.4);
    paintRuneRing(c, cx, cy, ring, t);

    // Bệ sáng đỡ Xúc Xắc, nối xuống biển mây.
    const base = cy + hero * 0.8;
    glow(c, cx, base, hero * 1.15, '150 250 238', 0.6);
    cloudLayer(c, cx, base + hero * 0.2, hero * 1.35, hero * 0.2, '132 150 214', '255 226 170', 0.9, -t);
    c.save();
    c.shadowColor = 'rgb(140 255 235 / 0.95)';
    c.shadowBlur = 14;
    for (const [rx, width, color] of [[0.78, 2.4, '#ffe6a4'], [0.6, 1.2, '#a9fff0']] as const) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.ellipse(cx, base, hero * rx, hero * rx * 0.17, 0, 0, TAU);
      c.stroke();
    }
    c.restore();

    const float = Math.sin(t * 1.6) * 6;
    c.save();
    c.translate(cx, base);
    c.scale(1, 0.2);
    glow(c, 0, 0, hero * (0.62 - float * 0.004), '20 16 60', 0.75);
    c.restore();

    // Hai viên vệ tinh: viên xa nhỏ, nhoè, tối hơn; viên gần sáng rõ.
    const spread = Math.min(ring * 0.94, w / 2 - hero * 0.24);
    c.save();
    c.filter = 'blur(1.4px) brightness(0.86) saturate(0.85)';
    paintHeroDie(c, cx + spread * 0.82, cy - ring * 0.6 + Math.sin(t * 1.3 + 2) * 6, hero * 0.26, dice, 0.42 + Math.sin(t * 0.7) * 0.12);
    c.restore();
    paintHeroDie(c, cx - spread * 0.92, cy + ring * 0.24 + Math.sin(t * 1.7 + 4) * 7, hero * 0.36, dice, -0.34 + Math.sin(t * 0.9) * 0.1);

    paintHeroDie(c, cx, cy + float, hero, dice, -0.05 + Math.sin(t * 1.1) * 0.06);

    for (const [kx, ky, r, phase] of [[-0.56, -0.54, 11, 0], [0.62, -0.08, 8, 2.1], [0.4, 0.46, 6, 4.2], [-0.2, -0.82, 6, 1.2], [-0.72, -0.08, 5, 3.3], [0.86, 0.36, 5, 5.1]] as const) {
      twinkle(c, cx + kx * ring, cy + ky * ring, r * (0.75 + Math.sin(t * 2.4 + phase) * 0.25));
    }

    // Biển mây tiền cảnh.
    cloudLayer(c, cx, h * 0.985, w * 0.72, Math.min(h * 0.085, 92), '52 56 122', '196 160 214', 0.9, t * 1.3);
  }, 0);

  return <canvas ref={ref} className="splash-art" aria-hidden />;
}
