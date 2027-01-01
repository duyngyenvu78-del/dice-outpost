// Nét vẽ "Celestial Citadel" dùng chung cho Bìa và Đảo Nổi ở Sảnh: trời, thiên văn đồng, mây, pháo đài, đá cẩm thạch.
import type { Ctx } from '../render/draw.ts';
import { GROUND } from '../render/chibi.ts';
import { paintShapes, dieShapes } from '../render/skins.ts';

const TAU = Math.PI * 2;
const GOLD = '#f4c753';

function gradient(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function glow(c: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0, r));
  g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
  g.addColorStop(1, `rgb(${rgb} / 0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Chàm bình minh → xanh ngọc ấm → chân trời đào–vàng. */
export function paintSky(c: Ctx, w: number, h: number, horizon: number): void {
  const k = Math.min(0.92, Math.max(0.3, horizon / h));
  c.fillStyle = gradient(c, 0, 0, 0, h, [
    [0, '#0b152a'], [k * 0.34, '#1a2f63'], [k * 0.66, '#1d7088'], [k * 0.86, '#7cc9bd'], [k, '#ffd9a0'], [Math.min(1, k + 0.07), '#e89a86'], [1, '#17264a'],
  ]);
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.5, horizon, Math.max(w, h) * 0.55, '255 214 150', 0.55);
  // Sao thưa trên cao.
  c.fillStyle = '#ffe9b0';
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.25 + ((i * 37) % 10) / 18;
    c.beginPath();
    const u = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const v = Math.abs(Math.sin(i * 78.233) * 24634.6345) % 1;
    c.arc(u * w, v * h * 0.3, 0.6 + (i % 3) * 0.35, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Tia nắng chéo phập phồng rất nhẹ. */
export function paintRays(c: Ctx, w: number, h: number, t: number): void {
  c.save();
  c.globalCompositeOperation = 'screen';
  c.translate(w * 0.16, -h * 0.08);
  for (let i = 0; i < 5; i++) {
    const a = 0.34 + i * 0.23;
    const spread = 0.035 + (i % 2) * 0.025;
    const len = Math.hypot(w, h);
    c.fillStyle = gradient(c, 0, 0, Math.cos(a) * len, Math.sin(a) * len, [
      [0, `rgb(255 236 180 / ${0.2 + Math.sin(t * 0.5 + i) * 0.05})`], [0.85, 'rgb(255 236 180 / 0)'],
    ]);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(Math.cos(a - spread) * len, Math.sin(a - spread) * len);
    c.lineTo(Math.cos(a + spread) * len, Math.sin(a + spread) * len);
    c.fill();
  }
  c.restore();
}

/** Vòng đồng hồ thiên văn bằng đồng, xoay rất chậm. */
export function paintAstrolabe(c: Ctx, x: number, y: number, r: number, t: number, alpha = 0.6): void {
  c.save();
  c.translate(x, y);
  glow(c, 0, 0, r * 1.15, '120 220 220', 0.16);
  c.globalAlpha = alpha;
  c.strokeStyle = gradient(c, -r, -r, r, r, [[0, '#fff0bd'], [0.45, '#d9a441'], [1, '#8a6428']]);
  c.fillStyle = c.strokeStyle;
  const circle = (radius: number, width: number) => {
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, radius, 0, TAU);
    c.stroke();
  };
  circle(r, r * 0.028);
  circle(r * 0.9, r * 0.008);
  circle(r * 0.66, r * 0.016);
  c.save();
  c.rotate(t * 0.03);
  for (let i = 0; i < 72; i++) {
    c.lineWidth = i % 6 === 0 ? r * 0.014 : r * 0.006;
    c.beginPath();
    c.moveTo(0, -r * 0.9);
    c.lineTo(0, -r * (i % 6 === 0 ? 0.98 : 0.945));
    c.stroke();
    c.rotate(TAU / 72);
  }
  for (let i = 0; i < 12; i++) {
    c.save();
    c.rotate((i * TAU) / 12);
    c.translate(0, -r * 0.78);
    diamond(c, 0, 0, r * 0.028, r * 0.046);
    c.fill();
    c.restore();
  }
  c.restore();
  // Hai vòng quỹ đạo nghiêng, quay ngược nhau.
  for (const [speed, tilt] of [[0.05, 0.34], [-0.036, 0.58]] as const) {
    c.save();
    c.rotate(t * speed);
    c.lineWidth = r * 0.012;
    c.beginPath();
    c.ellipse(0, 0, r * 0.82, r * 0.82 * tilt, 0, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(r * 0.82, 0, r * 0.035, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();
}

export function diamond(c: Ctx, x: number, y: number, rx: number, ry: number): void {
  c.beginPath();
  c.moveTo(x, y - ry);
  c.lineTo(x + rx, y);
  c.lineTo(x, y + ry);
  c.lineTo(x - rx, y);
  c.closePath();
}

export function paintCloud(c: Ctx, x: number, y: number, s: number, color: string, alpha: number): void {
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  for (const [dx, dy, r] of [[-46, 6, 18], [-22, -4, 26], [8, -12, 32], [38, -2, 24], [58, 8, 16]] as const) {
    c.moveTo(x + dx * s + r * s, y + dy * s);
    c.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
  }
  c.rect(x - 60 * s, y + 2 * s, 120 * s, 20 * s);
  c.fill();
  c.restore();
}

/** Mây trôi ngang vô tận. */
export function driftClouds(c: Ctx, w: number, y: number, t: number, speed: number, s: number, color: string, alpha: number): void {
  const span = w + 260 * s;
  for (let i = 0; i < 3; i++) {
    const x = ((i * span) / 3 + t * speed + i * 40) % span - 130 * s;
    paintCloud(c, x, y + ((i * 29) % 30) - 15, s * (0.8 + (i % 2) * 0.35), color, alpha);
  }
}

/** Một cụm pháo đài nổi mờ xa: tháp sa thạch, vòm ngọc lam, đèn lồng. `haze` càng lớn càng xa. */
export function paintCitadel(c: Ctx, x: number, y: number, s: number, haze: number): void {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.globalAlpha = 1 - haze;
  const stone = gradient(c, -60, -90, 60, 20, [[0, '#f1d6a6'], [1, '#8b7598']]);
  const dome = gradient(c, -30, -110, 30, -60, [[0, '#6ef0e0'], [1, '#14707c']]);
  const tower = (tx: number, tw: number, th: number) => {
    c.fillStyle = stone;
    c.fillRect(tx - tw / 2, -th, tw, th);
    c.fillStyle = dome;
    c.beginPath();
    c.moveTo(tx - tw * 0.68, -th);
    c.bezierCurveTo(tx - tw * 0.7, -th - tw * 0.9, tx - tw * 0.1, -th - tw * 0.8, tx, -th - tw * 1.35);
    c.bezierCurveTo(tx + tw * 0.1, -th - tw * 0.8, tx + tw * 0.7, -th - tw * 0.9, tx + tw * 0.68, -th);
    c.fill();
    c.fillStyle = GOLD;
    c.fillRect(tx - tw * 0.6, -th - 2, tw * 1.2, 3);
    c.fillStyle = '#ffdb8a';
    for (let wy = -th + 10; wy < -14; wy += 18) c.fillRect(tx - 2, wy, 4, 7);
  };
  tower(-42, 20, 52);
  tower(0, 30, 82);
  tower(40, 18, 40);
  c.fillStyle = stone;
  c.fillRect(-60, -18, 120, 18);
  c.fillStyle = '#5a4a72';
  c.beginPath();
  c.moveTo(-64, 0);
  c.lineTo(-34, 34);
  c.lineTo(-8, 22);
  c.lineTo(6, 52);
  c.lineTo(30, 20);
  c.lineTo(64, 0);
  c.fill();
  for (const lx of [-56, -20, 22, 56]) glow(c, lx, -16, 12, '255 196 90', 0.9);
  c.restore();
}

/** Cầu treo nối hai pháo đài. */
export function paintBridge(c: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  c.save();
  c.strokeStyle = 'rgb(241 214 166 / 0.45)';
  c.lineWidth = 2;
  const mx = (x0 + x1) / 2;
  const my = Math.max(y0, y1) + 22;
  for (const lift of [0, -9]) {
    c.beginPath();
    c.moveTo(x0, y0 + lift);
    c.quadraticCurveTo(mx, my + lift, x1, y1 + lift);
    c.stroke();
  }
  for (let i = 1; i < 10; i++) {
    const k = i / 10;
    const px = (1 - k) ** 2 * x0 + 2 * (1 - k) * k * mx + k * k * x1;
    const py = (1 - k) ** 2 * y0 + 2 * (1 - k) * k * my + k * k * y1;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px, py - 9);
    c.stroke();
  }
  c.restore();
}

/** Màu tầng đá: thành bên (4 điểm trái → phải) và mặt trên (trên → dưới). */
const IVORY = { side: ['#b9ac92', '#f8f4eb', '#e8e0cf', '#9c8f7a'], top: ['#fffdf6', '#ddd2bb'] } as const;
/** Cẩm thạch ngà phản chiếu trời: ánh xanh bên trái, ánh vàng bên phải. */
export const SKY_MARBLE = { side: ['#566a92', '#c3d6d6', '#d9cfae', '#77709a'], top: ['#cfe0e4', '#a9bccb'] } as const;

/** Tầng đá cẩm thạch: mặt bầu dục, thành viền vàng, đỉnh tại (x, y). Trả về y đáy. */
export function paintTier(c: Ctx, x: number, y: number, rx: number, depth: number, stone: typeof IVORY | typeof SKY_MARBLE = IVORY): number {
  const ry = rx * 0.17;
  c.save();
  c.fillStyle = gradient(c, x - rx, y, x + rx, y, [[0, stone.side[0]], [0.3, stone.side[1]], [0.62, stone.side[2]], [1, stone.side[3]]]);
  c.beginPath();
  c.moveTo(x - rx, y);
  c.lineTo(x - rx, y + depth);
  c.ellipse(x, y + depth, rx, ry, 0, Math.PI, 0, true);
  c.lineTo(x + rx, y);
  c.fill();
  c.strokeStyle = '#b8872a';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, y + depth, rx, ry, 0, Math.PI, 0, true);
  c.stroke();
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = gradient(c, x, y - ry, x, y + ry, [[0, stone.top[0]], [1, stone.top[1]]]);
  c.fill();
  c.strokeStyle = GOLD;
  c.stroke();
  c.beginPath();
  c.ellipse(x, y, rx * 0.86, ry * 0.82, 0, 0, TAU);
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = GOLD;
  for (const k of [-0.6, 0, 0.6]) {
    diamond(c, x + rx * k, y + depth / 2 + ry * Math.sqrt(1 - k * k), depth * 0.16, depth * 0.24);
    c.fill();
  }
  c.restore();
  return y + depth;
}

/** Đáy đảo đá lởm chởm + tinh thể ngọc lam. */
export function paintIsleRock(c: Ctx, x: number, y: number, rx: number, depth: number): void {
  c.save();
  c.fillStyle = gradient(c, x, y, x, y + depth, [[0, '#8d7d9c'], [0.55, '#4a4271'], [1, '#221f45']]);
  c.beginPath();
  c.moveTo(x - rx * 0.96, y);
  for (const [kx, ky] of [[-0.74, 0.42], [-0.52, 0.34], [-0.3, 0.78], [-0.08, 0.6], [0.04, 1], [0.24, 0.55], [0.46, 0.72], [0.66, 0.3], [0.96, 0]] as const) {
    c.lineTo(x + rx * kx, y + depth * ky);
  }
  c.fill();
  for (const [kx, ky, s] of [[-0.4, 0.5, 1], [0.12, 0.72, 1.25], [0.52, 0.4, 0.8]] as const) {
    const cx = x + rx * kx;
    const cy = y + depth * ky;
    glow(c, cx, cy, depth * 0.34 * s, '34 211 238', 0.55);
    c.fillStyle = gradient(c, cx, cy - depth * 0.2, cx, cy + depth * 0.2, [[0, '#d6fbff'], [1, '#1596b8']]);
    diamond(c, cx, cy, depth * 0.08 * s, depth * 0.2 * s);
    c.fill();
  }
  c.restore();
}

/** Bóng mềm dưới chân nhân vật. */
export function paintShadow(c: Ctx, x: number, y: number, rx: number): void {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.18);
  glow(c, 0, 0, rx, '20 30 70', 0.62);
  c.restore();
}

/** Vẽ một nhân vật có mặt đất y = 34 sao cho chân đặt tại (x, ground). */
export function actor(c: Ctx, x: number, ground: number, scale: number, draw: () => void): void {
  c.save();
  c.translate(x, ground);
  c.scale(scale, scale);
  c.translate(0, -GROUND);
  draw();
  c.restore();
}

/** Xúc xắc theo skin, tâm tại (x, y), cạnh ≈ `size`. */
export function paintDie(c: Ctx, x: number, y: number, size: number, skin: string, face: number, rot: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(size / 90, size / 90);
  c.translate(-51, -54);
  paintShapes(c, dieShapes(skin, face).slice(1));
  c.restore();
}

export function sparkle(c: Ctx, x: number, y: number, r: number, color = '#fff6c8'): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}

/** Dải mây phồng xanh–tím: nhiều cụm to nhỏ lệch nhau chồng dày, loãng dần về hai đầu nên không lộ cạnh hay nhịp lặp. */
export function paintCloudBank(c: Ctx, cx: number, y: number, half: number, r: number, rgb: string, alpha: number, t: number): void {
  const count = Math.max(8, Math.round((half * 2) / (r * 0.5)));
  const noise = (i: number, k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  for (let i = 0; i <= count; i++) {
    const k = ((i + noise(i, 1) - 0.5) / count) * 2 - 1;
    const x = cx + k * half + Math.sin(t * 0.25 + i * 1.7) * 6;
    const size = Math.max(0, r * (0.55 + noise(i, 2) * 0.75));
    const top = y + (noise(i, 3) - 0.5) * r * 0.55;
    const g = c.createRadialGradient(x, top - size * 0.3, 0, x, top, size);
    const a = alpha * Math.max(0, 1 - k * k * 0.8) * 0.75;
    g.addColorStop(0, `rgb(${rgb} / ${a})`);
    g.addColorStop(0.45, `rgb(${rgb} / ${a * 0.7})`);
    g.addColorStop(1, `rgb(${rgb} / 0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, top, size, 0, TAU);
    c.fill();
  }
}

/** Quầng đèn sân khấu: tia ấm xòe lên từ sau bệ. */
export function paintSpotRays(c: Ctx, x: number, y: number, len: number, t: number): void {
  c.save();
  c.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.27 + Math.sin(t * 0.3 + i) * 0.025;
    const spread = i % 2 ? 0.045 : 0.075;
    const g = c.createRadialGradient(x, y, 0, x, y, Math.max(0, len));
    g.addColorStop(0, `rgb(255 214 140 / ${0.24 + Math.sin(t * 0.7 + i * 2) * 0.05})`);
    g.addColorStop(1, 'rgb(255 214 140 / 0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, len, a - spread, a + spread);
    c.fill();
  }
  c.restore();
}

/** Dải sáng ngọc lam mảnh nối Xúc Xắc về bệ. */
export function paintTether(c: Ctx, x0: number, y0: number, x1: number, y1: number, t: number): void {
  const mx = x0 + (x1 - x0) * 0.1;
  const my = y0 + (y1 - y0) * 0.75;
  c.save();
  c.lineCap = 'round';
  for (const [width, alpha] of [[9, 0.14], [3.5, 0.3], [1.2, 0.85]] as const) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgb(150 255 240 / ${alpha})`);
    g.addColorStop(1, 'rgb(34 211 238 / 0)');
    c.strokeStyle = g;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo(mx, my, x1, y1);
    c.stroke();
  }
  const k = (t * 0.45) % 1;
  sparkle(c, (1 - k) ** 2 * x0 + 2 * (1 - k) * k * mx + k * k * x1, (1 - k) ** 2 * y0 + 2 * (1 - k) * k * my + k * k * y1, 4 * (1 - k) + 1, '#d9fffa');
  c.restore();
}
