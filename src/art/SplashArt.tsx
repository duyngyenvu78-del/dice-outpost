// Poster màn nạp: pháo đài mờ xa · vòng thiên văn · Pip trên bệ mây · 3 Xúc Xắc Ngà Đỏ nối dải sáng.
// `stage` là vùng trống phía trên logo: tâm điểm luôn nằm gọn trong đó.
import type { RefObject } from 'react';
import { poseAt } from '../render/chibi.ts';
import type { Ctx } from '../render/draw.ts';
import { drawPip } from '../render/pipArt.ts';
import { actor, diamond, glow, paintAstrolabe, paintCitadel, paintCloudBank, paintDie, paintRays, paintSpotRays, sparkle } from './sky.ts';
import { useCanvasScene } from './useCanvasScene.ts';

/** [lệch ngang, cao trên chân Pip] theo chiều cao Pip · cỡ · nghiêng · mặt. */
const DICE = [
  { x: -0.8, y: 0.84, size: 0.25, rot: -0.3, face: 5 },
  { x: 0.86, y: 0.52, size: 0.2, rot: 0.36, face: 3 },
  { x: 0.58, y: 1.13, size: 0.135, rot: 0.12, face: 6 },
] as const;

/** Dải sáng mảnh cong nối hai Xúc Xắc, có đốm kim cương chạy dọc. */
function ribbon(c: Ctx, a: { x: number; y: number }, b: { x: number; y: number }, bend: number, t: number): void {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 + bend;
  const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, 'rgb(143 245 226 / 0.9)');
  g.addColorStop(0.5, 'rgb(255 233 168 / 0.55)');
  g.addColorStop(1, 'rgb(143 245 226 / 0.9)');
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = g;
  for (const [width, alpha] of [[6, 0.16], [1.3, 0.9]] as const) {
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(mx, my, b.x, b.y);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#eafffb';
  for (const offset of [0.18, 0.5, 0.82]) {
    const k = (offset + t * 0.12) % 1;
    const r = 2 + Math.sin(k * Math.PI) * 2.5;
    diamond(c, (1 - k) ** 2 * a.x + 2 * (1 - k) * k * mx + k * k * b.x, (1 - k) ** 2 * a.y + 2 * (1 - k) * k * my + k * k * b.y, r * 0.7, r);
    c.fill();
  }
  c.restore();
}

export function SplashArt({ stage }: { stage: RefObject<HTMLDivElement | null> }) {
  const ref = useCanvasScene((c, w, h, t) => {
    const top = stage.current?.offsetTop ?? 0;
    const area = stage.current?.offsetHeight || h * 0.6;
    const cx = w / 2;
    const pipH = Math.min(area * 0.6, w * 0.48, 360);
    const ground = top + area * 0.5 + pipH * 0.5;
    // Vòng thiên văn không chạm mép trên.
    const ring = Math.min(w * 0.47, area * 0.49, pipH * 1.12, ground - pipH * 0.56 - 10);
    const float = Math.sin(t * 1.4) * 5;

    c.save();
    c.globalAlpha = 0.6;
    paintRays(c, w, h, t);
    c.restore();
    const far = Math.max(ring * 1.55, w * 0.34);
    const s = Math.max(0.5, Math.min(1.5, area / 380));
    paintCloudBank(c, cx, top + area * 0.78, w * 0.64, area * 0.13, '86 96 178', 0.6, t * 0.6);
    // Khung dọc không đủ chỗ hai bên: một pháo đài góc trên phải, một góc dưới trái.
    const narrow = far > w / 2 - 40;
    const towers = narrow
      ? [[w * 0.13, ground + pipH * 0.64, 0.6, 0.3], [w * 0.87, Math.max(70, ground - pipH * 1.62), 0.48, 0.42]] as const
      : [[cx - far, top + area * 0.6, s, 0.4], [cx + far, top + area * 0.38, s * 0.75, 0.55]] as const;
    paintAstrolabe(c, cx, ground - pipH * 0.56, ring, t * 2, 0.8);
    towers.forEach(([x, y, scale, haze], i) => paintCitadel(c, x, y + (i ? 1 : -1) * float * 0.5, scale, haze));
    paintSpotRays(c, cx, ground, pipH * 1.35, t);
    glow(c, cx, ground - pipH * 0.5, pipH * 0.95, '255 224 150', 0.42);

    // Bệ mây phát sáng.
    glow(c, cx, ground + pipH * 0.04, pipH * 0.8, '150 245 235', 0.42);
    c.save();
    c.strokeStyle = 'rgb(255 233 168 / 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(cx, ground, pipH * 0.44, pipH * 0.075, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
    actor(c, cx, ground + Math.sin(t * 2.6) * 3 - 3, pipH / 104, () => drawPip(c, 'pip_explorer', poseAt(t, 1)));
    paintCloudBank(c, cx, ground + pipH * 0.15, pipH * 0.95, pipH * 0.15, '196 226 250', 0.92, t);
    paintCloudBank(c, cx, ground + pipH * 0.25, pipH * 1.3, pipH * 0.14, '126 120 206', 0.8, -t);

    const dice = DICE.map((d, i) => ({ ...d, x: cx + d.x * pipH, y: ground - d.y * pipH + Math.sin(t * 1.8 + i * 2.1) * 7 }));
    ribbon(c, dice[0]!, dice[2]!, -pipH * 0.34, t);
    ribbon(c, dice[2]!, dice[1]!, -pipH * 0.06, t + 0.4);
    ribbon(c, dice[1]!, dice[0]!, pipH * 0.72, t + 0.7);
    dice.forEach((d, i) => {
      const size = Math.max(22, d.size * pipH);
      glow(c, d.x, d.y, size * 1.25, '34 211 238', 0.55);
      paintDie(c, d.x, d.y, size, 'dice_ivory', d.face, d.rot + Math.sin(t + i) * 0.1);
      sparkle(c, d.x + (d.x > cx ? 1 : -1) * size * 0.62, d.y - size * 0.56, 4 + Math.sin(t * 3 + i * 2) * 2.5);
    });
    paintCloudBank(c, cx, h * 1.0, w * 0.75, Math.min(h * 0.09, 90), '84 124 200', 0.75, t * 1.3);
  });

  return <canvas ref={ref} className="splash-art" aria-hidden />;
}
