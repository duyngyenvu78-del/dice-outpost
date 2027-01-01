// Bộ nét "Chibi Toy Figurine": viền mềm, đổ bóng 3 lớp (gradient ấm-mát · bóng cốt lõi · rim light),
// mắt bóng 2 đốm sáng. Mọi nhân vật (Pip, đơn vị, Thần Thoại, quái) vẽ bằng các helper này.
// Không gian vẽ: tâm (0,0), mặt đất y = 34, khung ±56.
import type { Ctx } from './draw.ts';

/** Viền ấm (da, gỗ, vải) và viền mát (đá, kim loại, băng). Không dùng đen thuần. */
export const LINE = '#2c221d';
export const LINE_COOL = '#262438';
export const GROUND = 34;
const OUTLINE = 2.7;

// ---------------------------------------------------------------- Tư thế động

export interface Pose {
  /** -1..1: đuôi, áo choàng, cánh, vũ khí đung đưa. */
  sway: number;
  /** -1..1: nhịp thở (squash-stretch). */
  breath: number;
  blink: boolean;
  /** 0 mở .. 1 nhắm: mí khép dần (nhân vật "sống" ở Bìa / Sảnh). */
  lid?: number;
  /** Hướng liếc của đồng tử, mỗi trục -1..1. */
  look?: readonly [number, number];
  /** -1..1: bước chân. */
  step: number;
  /** Giây, cho chi tiết xoay (vòng cổ ngữ, kim đồng hồ). */
  time: number;
}

export const REST: Pose = { sway: 0, breath: 0, blink: false, step: 0, time: 0 };

/** Tư thế tại giây `t`; `seed` lệch pha để cả đội không thở / chớp mắt cùng lúc. */
export function poseAt(t: number, seed = 0): Pose {
  const s = Math.abs(seed * 12.9898) % 10;
  const period = 2.8 + (s % 1.7);
  return {
    sway: Math.sin(t * 2.1 + s),
    breath: Math.sin(t * 2.7 + s * 1.3),
    blink: (t + s * 1.1) % period < 0.13,
    step: Math.sin(t * 7 + s),
    time: t,
  };
}

// ---------------------------------------------------------------- Màu

export function mix(a: string, b: string, k: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((x >> shift) & 255) * (1 - k) + ((y >> shift) & 255) * k);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}
export const lighten = (c: string, k = 0.3): string => mix(c, '#fff3d4', k);
export const darken = (c: string, k = 0.3): string => mix(c, '#2a1f5c', k);

// ---------------------------------------------------------------- Đổ bóng

export type Box = [x: number, y: number, w: number, h: number];

export interface FormOpt {
  /** Độ dày viền; 0 = không viền. */
  line?: number;
  ink?: string;
  /** Bỏ bóng cốt lõi và rim light (chi tiết nhỏ, vật phát sáng). */
  flat?: boolean;
}

function crescent(c: Ctx, path: Path2D, dx: number, dy: number, color: string): void {
  const hole = new Path2D();
  hole.rect(-200, -200, 400, 400);
  hole.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  c.fillStyle = color;
  c.fill(hole, 'evenodd');
}

/** Gradient 3 nấc ấm → gốc → mát, kèm bóng cốt lõi phía dưới-phải. */
export function drawCelShade(c: Ctx, path: Path2D, [x, y, w, h]: Box, color: string, flat = false): void {
  const g = c.createLinearGradient(x + w * 0.2, y, x + w * 0.8, y + h);
  g.addColorStop(0, lighten(color, 0.34));
  g.addColorStop(0.5, color);
  g.addColorStop(1, darken(color, 0.26));
  c.fillStyle = g;
  c.fill(path);
  if (flat || Math.min(w, h) < 9) return;
  c.save();
  c.clip(path);
  crescent(c, path, -Math.min(6, w * 0.13), -Math.min(6, h * 0.15), 'rgba(48,26,84,0.24)');
  c.restore();
}

/** Viền sáng mảnh góc trên-trái. */
export function drawRimLight(c: Ctx, path: Path2D, [, , w, h]: Box): void {
  if (Math.min(w, h) < 9) return;
  c.save();
  c.clip(path);
  crescent(c, path, Math.min(2.8, w * 0.1), Math.min(3, h * 0.1), 'rgba(255,252,232,0.55)');
  c.restore();
}

/** Một khối hoàn chỉnh: cel shade + rim light + viền. */
export function form(c: Ctx, path: Path2D, box: Box, color: string, opt: FormOpt = {}): void {
  drawCelShade(c, path, box, color, opt.flat);
  if (!opt.flat) drawRimLight(c, path, box);
  const line = opt.line ?? OUTLINE;
  if (line > 0) {
    c.lineWidth = line;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = opt.ink ?? LINE;
    c.stroke(path);
  }
}

// ---------------------------------------------------------------- Hình cơ bản

export function orb(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, opt?: FormOpt, rot = 0): void {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  const ex = Math.hypot(rx * Math.cos(rot), ry * Math.sin(rot));
  const ey = Math.hypot(rx * Math.sin(rot), ry * Math.cos(rot));
  form(c, p, [x - ex, y - ey, ex * 2, ey * 2], color, opt);
}

export function pill(c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string, opt?: FormOpt): void {
  const p = new Path2D();
  p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  form(c, p, [x, y, w, h], color, opt);
}

function boxOf(pts: readonly number[]): Box {
  const xs = pts.filter((_, i) => i % 2 === 0);
  const ys = pts.filter((_, i) => i % 2 === 1);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
}

export function roundedPolyPath(pts: readonly number[], r: number): Path2D {
  const p = new Path2D();
  const n = pts.length / 2;
  const at = (i: number): [number, number] => [pts[((i + n) % n) * 2]!, pts[((i + n) % n) * 2 + 1]!];
  const [ax, ay] = at(-1);
  const [bx, by] = at(0);
  p.moveTo((ax + bx) / 2, (ay + by) / 2);
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i);
    const [nx, ny] = at(i + 1);
    p.arcTo(x, y, (x + nx) / 2, (y + ny) / 2, r);
    p.lineTo((x + nx) / 2, (y + ny) / 2);
  }
  p.closePath();
  return p;
}

/** Đa giác bo góc theo [x0, y0, x1, y1, ...]. */
export function drawRoundedPoly(c: Ctx, pts: readonly number[], r: number, color: string, opt?: FormOpt): void {
  form(c, roundedPolyPath(pts, r), boxOf(pts), color, opt);
}

/** Đường cong tự do viết bằng path SVG; `box` để tính hướng sáng. */
export function curve(c: Ctx, d: string, box: Box, color: string, opt?: FormOpt): void {
  form(c, new Path2D(d), box, color, opt);
}

/** Thanh tròn đầu có viền (cán, ống, chân). */
export function limb(c: Ctx, x1: number, y1: number, x2: number, y2: number, width: number, color: string, ink = LINE): void {
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = ink;
  c.lineWidth = width + OUTLINE * 1.8;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  c.strokeStyle = 'rgba(255,250,225,0.45)';
  c.lineWidth = width * 0.26;
  c.beginPath();
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ox = ((y2 - y1) / len) * width * 0.22;
  const oy = (-(x2 - x1) / len) * width * 0.22;
  const side = ox + oy > 0 ? -1 : 1;
  c.moveTo(x1 + ox * side, y1 + oy * side);
  c.lineTo(x2 + ox * side, y2 + oy * side);
  c.stroke();
}

/** Nét chi tiết mảnh (1-1.4) hoặc dải màu. */
export function ink(c: Ctx, d: string, color = LINE, width = 1.3): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(new Path2D(d));
}

export function dot(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

export function halo(c: Ctx, x: number, y: number, r: number, color: string, alpha = 0.75): void {
  const a = Math.round(alpha * 255).toString(16).padStart(2, '0');
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `${color}${a}`);
  g.addColorStop(1, `${color}00`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

export function starPath(x: number, y: number, outer: number, inner: number, points: number, rot = -Math.PI / 2): Path2D {
  const p = new Path2D();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rot + (i * Math.PI) / points;
    p[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  p.closePath();
  return p;
}

export function starShape(c: Ctx, x: number, y: number, outer: number, inner: number, points: number, color: string, opt?: FormOpt, rot?: number): void {
  form(c, starPath(x, y, outer, inner, points, rot), [x - outer, y - outer, outer * 2, outer * 2], color, { line: 1.8, ...opt });
}

/** Lấp lánh 4 cánh. */
export function twinkle(c: Ctx, x: number, y: number, r: number, color = '#ffffff'): void {
  c.fillStyle = color;
  c.fill(new Path2D(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`));
}

export function drawContactShadow(c: Ctx, rx = 27, x = 0, y = GROUND + 2): void {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(38,24,48,0.46)');
  g.addColorStop(0.65, 'rgba(38,24,48,0.3)');
  g.addColorStop(1, 'rgba(38,24,48,0)');
  c.save();
  c.translate(x, y);
  c.scale(1, 0.27);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, rx, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// ---------------------------------------------------------------- Khuôn mặt

export type Mood = 'bright' | 'cool' | 'fierce' | 'joy' | 'sleepy';

export interface EyeOpt {
  iris?: string;
  mood?: Mood;
  blink?: boolean;
  /** Màu tròng trắng; quái dùng vàng / xanh phát sáng. */
  sclera?: string;
  ink?: string;
  /** Màu mí mắt khi nhíu (trùng màu da / lông). */
  lid?: string;
  /** 0..1: mí đang khép (ép mắt theo chiều dọc, lộ da phía sau nên không cần trùng màu). */
  shut?: number;
  look?: readonly [number, number];
}

/** Mắt to bóng: tròng màu, con ngươi, 2 đốm catchlight; chớp mắt và lông mày theo tâm trạng. */
export function drawGlossyEyes(c: Ctx, x: number, y: number, gap: number, r: number, opt: EyeOpt = {}): void {
  const { iris = '#7a4a22', mood = 'bright', blink = false, sclera = '#fffdf7', ink: line = LINE, lid, shut = 0, look = [0, 0] } = opt;
  for (const side of [-1, 1]) {
    const ex = x + side * gap;
    if (blink || shut > 0.8 || mood === 'joy') {
      const up = mood === 'joy' && !blink && shut <= 0.8 ? -1 : 1;
      ink(c, `M${ex - r} ${y}Q${ex} ${y + up * r * 0.9} ${ex + r} ${y}`, line, 1.9);
    } else {
      c.save();
      c.translate(0, y);
      c.scale(1, 1 - shut);
      c.translate(0, -y);
      const white = new Path2D();
      white.ellipse(ex, y, r, r * 1.14, 0, 0, Math.PI * 2);
      c.fillStyle = sclera;
      c.fill(white);
      c.save();
      c.clip(white);
      const ir = r * 0.82;
      // Đồng tử liếc trong tròng trắng (đã clip nên không bao giờ lòi ra ngoài mắt).
      const ix = ex - side * r * 0.08 + look[0] * r * 0.28;
      const iy = y + r * 0.14 + look[1] * r * 0.18;
      const g = c.createLinearGradient(0, iy - ir, 0, iy + ir);
      g.addColorStop(0, darken(iris, 0.6));
      g.addColorStop(0.55, iris);
      g.addColorStop(1, lighten(iris, 0.5));
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(ix, iy, ir, ir * 1.14, 0, 0, Math.PI * 2);
      c.fill();
      dot(c, ix, iy, ir * 0.48, '#1d1426');
      if (mood === 'cool' || mood === 'sleepy') {
        const cut = mood === 'sleepy' ? 0.05 : 0.38;
        c.fillStyle = lid ?? '#c98f68';
        c.fillRect(ex - r - 1, y - r * 1.3, r * 2 + 2, r * (1.3 - cut));
        ink(c, `M${ex - r - 1} ${y - r * cut}L${ex + r + 1} ${y - r * cut}`, line, 1.6);
      }
      c.restore();
      c.strokeStyle = line;
      c.lineWidth = 1.4;
      c.stroke(white);
      // Mí trên đậm và 2 đốm sáng.
      if (mood !== 'cool') ink(c, `M${ex - r} ${y - r * 0.35}Q${ex} ${y - r * 1.55} ${ex + r} ${y - r * 0.35}`, line, 2);
      dot(c, ex - r * 0.32 + look[0] * r * 0.1, y - r * (mood === 'cool' ? 0.02 : 0.32), r * 0.34, '#fff');
      dot(c, ex + r * 0.34 + look[0] * r * 0.1, y + r * 0.52, r * 0.17, '#fff');
      c.restore();
    }
    if (mood === 'fierce' || mood === 'cool') {
      const tilt = mood === 'fierce' ? r * 0.75 : r * 0.28;
      ink(c, `M${ex + side * r * 1.2} ${y - r * 1.75 - tilt * 0.35}L${ex - side * r * 0.75} ${y - r * 1.75 + tilt * 0.75}`, line, 2.4);
    }
  }
}

export function blush(c: Ctx, x: number, y: number, gap: number, r = 3.6): void {
  c.fillStyle = 'rgba(255,92,120,0.42)';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + side * gap, y, r, r * 0.6, 0, 0, Math.PI * 2);
    c.fill();
  }
}

export type Mouth = 'smile' | 'grin' | 'smirk' | 'flat' | 'o' | 'fang';

export function mouth(c: Ctx, x: number, y: number, kind: Mouth, color = LINE): void {
  if (kind === 'grin' || kind === 'fang') {
    const p = new Path2D(`M${x - 6} ${y - 1}Q${x} ${y + 1} ${x + 6} ${y - 1}Q${x + 4} ${y + 6} ${x} ${y + 6}Q${x - 4} ${y + 6} ${x - 6} ${y - 1}z`);
    c.fillStyle = '#7c2436';
    c.fill(p);
    c.save();
    c.clip(p);
    dot(c, x, y + 6.5, 3.6, '#ff7d8c');
    c.fillStyle = '#fff';
    if (kind === 'grin') c.fillRect(x - 6, y - 2, 12, 3);
    c.restore();
    c.strokeStyle = color;
    c.lineWidth = 1.3;
    c.stroke(p);
    if (kind === 'fang') for (const side of [-1, 1]) drawRoundedPoly(c, [x + side * 5, y, x + side * 2, y + 0.5, x + side * 3.4, y + 4.5], 0.5, '#fff8ea', { line: 0.9, flat: true });
  } else if (kind === 'o') {
    orb(c, x, y + 1.5, 2.4, 2.8, '#7c2436', { line: 1.2, flat: true });
  } else {
    const d = kind === 'smile' ? `M${x - 3.5} ${y}Q${x} ${y + 3.5} ${x + 3.5} ${y}` : kind === 'smirk' ? `M${x - 3.5} ${y + 1.5}Q${x + 1} ${y + 3} ${x + 4.5} ${y - 1.2}` : `M${x - 3.2} ${y + 1.5}L${x + 3.2} ${y + 1.5}`;
    ink(c, d, color, 1.6);
  }
}

// ---------------------------------------------------------------- Khuôn thân chibi

export interface ChibiBase {
  pose: Pose;
  /** Da / lông mặt. */
  skin: string;
  /** Áo. */
  suit: string;
  boots?: string;
  /** Vẽ thân nhưng chưa vẽ đầu (đầu do nhân vật tự vẽ). */
  headless?: boolean;
  /** Tai, sừng, tóc sau đầu. */
  behindHead?: (headY: number) => void;
  iris?: string;
  mood?: Mood;
  mouth?: Mouth;
  cheeks?: boolean;
}

export const HEAD_R = 21;

/** Chân mũm mĩm, thân hạt đậu, tay tròn và đầu to (~60% chiều cao). Trả về tâm đầu. */
export function drawChibiBase(c: Ctx, o: ChibiBase): number {
  const { pose, skin, suit, boots = '#74452a' } = o;
  const headY = -11 - pose.breath * 1.1;
  for (const side of [-1, 1]) {
    const lift = Math.max(0, pose.step * side) * 2.5;
    orb(c, side * 9.5, 31.5 - lift, 8.5, 5.6, boots);
  }
  curve(c, 'M-15 29Q-18 10 -9 5Q0 1 9 5Q18 10 15 29Q0 35 -15 29Z', [-18, 2, 36, 32], suit);
  for (const side of [-1, 1]) orb(c, side * (17 + pose.breath * 0.4), 17 - pose.sway * side, 5.6, 6.6, skin, undefined, side * 0.5);
  o.behindHead?.(headY);
  if (o.headless) return headY;
  orb(c, 0, headY, HEAD_R + 2, HEAD_R, skin);
  face(c, headY, o);
  return headY;
}

export function face(c: Ctx, headY: number, o: Pick<ChibiBase, 'pose' | 'iris' | 'mood' | 'mouth' | 'cheeks' | 'skin'>): void {
  drawGlossyEyes(c, 0, headY + 2.5, 9.2, 6, { iris: o.iris, mood: o.mood, blink: o.pose.blink, shut: o.pose.lid, look: o.pose.look, lid: darken(o.skin, 0.12) });
  if (o.cheeks !== false) blush(c, 0, headY + 11, 15);
  mouth(c, 0, headY + 11.5, o.mouth ?? 'smile');
}
