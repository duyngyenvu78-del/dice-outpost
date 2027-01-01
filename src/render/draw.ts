// Nét vẽ dùng chung: hình khối bo dày, viền tối đậm, đổ sáng từ góc trên-trái.
import { INK, shade } from './palette.ts';

export type Ctx = CanvasRenderingContext2D;

export function paint(c: Ctx, color: string, line = 3.6): void {
  const g = c.createLinearGradient(-28, -34, 26, 36);
  g.addColorStop(0, shade(color, 0.38));
  g.addColorStop(0.48, color);
  g.addColorStop(1, shade(color, -0.3));
  c.fillStyle = g;
  c.fill();
  if (line > 0) {
    c.lineWidth = line;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.stroke();
  }
}

export function ball(c: Ctx, x: number, y: number, r: number, color: string, line?: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  paint(c, color, line);
}

export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, line?: number, rot = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  paint(c, color, line);
}

export function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string, line?: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(c, color, line);
}

/** Đa giác theo danh sách [x0, y0, x1, y1, ...]. */
export function poly(c: Ctx, points: number[], color: string, line?: number): void {
  c.beginPath();
  c.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.closePath();
  paint(c, color, line);
}

/** Thanh có viền (cán giáo, dùi trống, ống...). */
export function rod(c: Ctx, x1: number, y1: number, x2: number, y2: number, width: number, color: string): void {
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = INK;
  c.lineWidth = width + 5;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function stroke(c: Ctx, color: string, width: number, build: () => void): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  build();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

/** Đốm bóng specular. */
export function gloss(c: Ctx, x: number, y: number, rx: number, ry: number, alpha = 0.7): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, -0.7, 0, Math.PI * 2);
  c.fillStyle = `rgba(255,255,255,${alpha})`;
  c.fill();
}

export function glow(c: Ctx, x: number, y: number, r: number, color: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

export function eyes(c: Ctx, x: number, y: number, gap: number, r = 2.8, color = INK): void {
  for (const dx of [-gap, gap]) {
    c.beginPath();
    c.arc(x + dx, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.beginPath();
    c.arc(x + dx - r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2);
    c.fillStyle = '#fff';
    c.fill();
  }
}

export function star(c: Ctx, x: number, y: number, outer: number, inner: number, points: number, color: string, line = 2.4, rot = -Math.PI / 2): void {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    c[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
  paint(c, color, line);
}
