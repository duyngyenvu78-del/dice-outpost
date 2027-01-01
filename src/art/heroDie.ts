// Xúc Xắc đồ chơi 3D cỡ lớn cho màn nạp: khối bo tròn, viền vát 3 lớp, chấm lõm, viền sáng ấm.
// Dùng đúng màu và hoạ tiết của skin (cùng hệ đỉnh với dieShapes) nên skin nào cũng khớp.
import type { Ctx } from '../render/draw.ts';
import { INK } from '../render/palette.ts';
import { dieStyle, paintShapes } from '../render/skins.ts';

type Point = readonly [number, number];
const HULL: readonly Point[] = [[12, 28], [50, 8], [90, 26], [90, 70], [53, 94], [12, 72]];
const CENTER: Point = [51, 51];
/** [gốc, trục u, trục v, đỉnh mặt, số chấm] */
const FACES = {
  top: { o: [12, 28], u: [38, -20], v: [41, 20], quad: [[12, 28], [50, 8], [91, 26], [53, 48]] },
  front: { o: [12, 28], u: [41, 20], v: [0, 46], quad: [[12, 28], [53, 48], [53, 95], [12, 72]] },
  side: { o: [53, 48], u: [37, -22], v: [0, 46], quad: [[53, 48], [91, 26], [91, 71], [53, 95]] },
} as const;
const PIPS: Record<'top' | 'front' | 'side', readonly Point[]> = {
  top: [[0.5, 0.5]],
  front: [[0.25, 0.23], [0.75, 0.23], [0.5, 0.5], [0.25, 0.77], [0.75, 0.77]],
  side: [[0.27, 0.23], [0.5, 0.5], [0.73, 0.77]],
};

function hull(c: Ctx, inset = 1): void {
  const p = HULL.map(([x, y]): Point => [CENTER[0] + (x - CENTER[0]) * inset, CENTER[1] + (y - CENTER[1]) * inset]);
  const last = p[p.length - 1]!;
  c.beginPath();
  c.moveTo((last[0] + p[0]![0]) / 2, (last[1] + p[0]![1]) / 2);
  p.forEach((point, i) => {
    const next = p[(i + 1) % p.length]!;
    c.arcTo(point[0], point[1], next[0], next[1], 10);
  });
  c.closePath();
}

function line(c: Ctx, points: readonly Point[], color: string, width: number, alpha = 1): void {
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
  c.globalAlpha = 1;
}

function disc(c: Ctx, x: number, y: number, r: number, color: string | CanvasGradient): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** Chấm lõm: hốc tối phía trên, lòng màu, mép dưới bắt sáng. */
function pip(c: Ctx, x: number, y: number, r: number, color: string): void {
  disc(c, x, y, r * 1.14, 'rgb(60 14 20 / 0.28)');
  disc(c, x, y, r, color);
  const g = c.createLinearGradient(0, y - r, 0, y + r);
  g.addColorStop(0, 'rgb(20 0 8 / 0.55)');
  g.addColorStop(0.55, 'rgb(20 0 8 / 0)');
  g.addColorStop(1, 'rgb(255 255 255 / 0.28)');
  disc(c, x, y, r, g);
  c.strokeStyle = 'rgb(255 255 255 / 0.85)';
  c.lineWidth = r * 0.17;
  c.beginPath();
  c.arc(x, y, r * 1.08, 0.18 * Math.PI, 0.82 * Math.PI);
  c.stroke();
  disc(c, x - r * 0.3, y + r * 0.22, r * 0.2, 'rgb(255 255 255 / 0.7)');
}

/** Vẽ Xúc Xắc tâm tại (x, y), bề ngang ≈ `size` px. */
export function paintHeroDie(c: Ctx, x: number, y: number, size: number, skin: string, rot: number): void {
  const k = dieStyle(skin);
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(size / 80, size / 80);
  c.translate(-CENTER[0], -CENTER[1]);
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Quầng viền sáng vàng ấm quanh khối.
  c.save();
  c.shadowColor = 'rgb(255 208 112 / 0.95)';
  c.shadowBlur = size * 0.16 * c.getTransform().a * (80 / size);
  hull(c);
  c.fillStyle = k.side[1];
  c.fill();
  c.restore();

  c.save();
  hull(c);
  c.clip();
  for (const name of ['top', 'front', 'side'] as const) {
    const face = FACES[name];
    const ys = face.quad.map((p) => p[1]);
    const g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
    g.addColorStop(0, k[name][0]);
    g.addColorStop(1, k[name][1]);
    c.fillStyle = g;
    c.beginPath();
    face.quad.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath();
    c.fill();
  }
  if (k.under) paintShapes(c, k.under);
  // Cạnh vát trong 3 lớp.
  for (const edge of [[[12, 28], [53, 48], [91, 26]], [[53, 48], [53, 95]]] as const) {
    line(c, edge, k.side[0], 7, 0.35);
    line(c, edge, k.top[0], 4, 0.85);
    line(c, edge, '#fff', 1.1, 0.8);
  }
  // Viền bo ngoài: lớp sâu, lớp sáng, sợi kem.
  hull(c);
  c.strokeStyle = k.side[1];
  c.lineWidth = 8.5;
  c.stroke();
  c.strokeStyle = k.side[0];
  c.lineWidth = 4.6;
  c.stroke();
  hull(c, 0.935);
  c.strokeStyle = 'rgb(255 248 226 / 0.6)';
  c.lineWidth = 1.2;
  c.stroke();

  for (const name of ['top', 'front', 'side'] as const) {
    const { o, u, v } = FACES[name];
    c.save();
    c.transform(u[0], u[1], v[0], v[1], o[0], o[1]);
    const color = name === 'top' ? k.pipTop : name === 'front' ? k.pip : k.pipSide;
    for (const [pu, pv] of PIPS[name]) pip(c, pu, pv, name === 'top' ? 0.14 : 0.1, color);
    c.restore();
  }

  // Bóng nhựa: mảng sáng góc trên trái.
  const gloss = c.createRadialGradient(22, 30, 0, 22, 30, 42);
  gloss.addColorStop(0, 'rgb(255 255 255 / 0.42)');
  gloss.addColorStop(1, 'rgb(255 255 255 / 0)');
  c.fillStyle = gloss;
  c.fillRect(0, 0, 100, 100);
  line(c, [[18, 37], [18, 55]], '#fff', 2.6, 0.85);
  line(c, [[27, 22], [43, 13.5]], '#fff', 2.6, 0.9);
  c.restore();

  if (k.over) paintShapes(c, k.over);
  hull(c);
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.stroke();
  line(c, [[88.5, 33], [88.5, 68], [58, 89]], '#ffdf9a', 1.8, 0.95);
  c.restore();
}
