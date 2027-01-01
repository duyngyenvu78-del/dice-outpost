// Poster Key-Art của Bìa, 4 lớp: trời + thiên văn · pháo đài nổi · đội hình tam giác (Pip + 2 Thần Thoại) · 3 Xúc Xắc.
// `stage` là vùng trống giữa logo và cụm nút: nhân vật chỉ đứng trong đó nên chữ không bao giờ đè mặt.
import { useState, type RefObject } from 'react';
import type { Ctx } from '../render/draw.ts';
import { drawPip } from '../render/pipArt.ts';
import { drawUnit } from '../render/unitArt.ts';
import { t as translate } from '../i18n/index.ts';
import { Liveliness } from './liveliness.ts';
import {
  actor, driftClouds, glow, paintAstrolabe, paintBridge, paintCitadel, paintDie, paintIsleRock, paintRays, paintShadow, paintSky, paintTier, sparkle,
} from './sky.ts';
import { useCanvasScene } from './useCanvasScene.ts';

/** Áo choàng đỏ hoàng gia lót vàng, bay nhẹ sau lưng Pip (toạ độ nhân vật). */
function cape(c: Ctx, sway: number): void {
  const s = sway * 5;
  c.beginPath();
  c.moveTo(-16, -4);
  c.bezierCurveTo(-36, 6, -40 - s, 24, -52 - s * 1.6, 34);
  c.quadraticCurveTo(-26, 27 + s * 0.4, 0, 36);
  c.quadraticCurveTo(26, 27 - s * 0.4, 52 - s * 1.6, 34);
  c.bezierCurveTo(40 - s, 24, 36, 6, 16, -4);
  c.closePath();
  const g = c.createLinearGradient(0, -4, 0, 36);
  g.addColorStop(0, '#ff6b7d');
  g.addColorStop(1, '#8e1f45');
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = '#f4c753';
  c.lineWidth = 2.2;
  c.stroke();
}

/** Trượng đồng hồ đầu ngọc lam ở cánh phải. */
function staff(c: Ctx, t: number): void {
  c.save();
  c.translate(38, 12);
  c.rotate(0.2 + Math.sin(t * 1.7) * 0.03);
  c.lineCap = 'round';
  for (const [color, width] of [['#3a2a1c', 6], ['#f4c753', 3]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(0, 22);
    c.lineTo(0, -48);
    c.stroke();
  }
  glow(c, 0, -58, 22, '34 211 238', 0.85);
  c.strokeStyle = '#f4c753';
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(0, -58, 10, 0.25 * Math.PI, 0.75 * Math.PI, true);
  c.stroke();
  c.fillStyle = '#c8fbff';
  c.beginPath();
  c.moveTo(0, -70);
  c.lineTo(7, -58);
  c.lineTo(0, -48);
  c.lineTo(-7, -58);
  c.closePath();
  c.fill();
  sparkle(c, 9, -68, 4 + Math.sin(t * 4) * 1.5, '#ffffff');
  c.restore();
}

export function EntryGateArt({ stage, label }: { stage: RefObject<HTMLDivElement | null>; label: string }) {
  // Thứ tự: Pháp sư Băng · Cú Thám Hiểm · Phù thủy Mặt Trời.
  const [cast] = useState(() => [new Liveliness(2), new Liveliness(1), new Liveliness(3)] as const);
  const [hits] = useState(() => [null, null, null] as (HTMLButtonElement | null)[]);
  const ref = useCanvasScene((c, w, h, t, calm) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    const own = ref.current!.getBoundingClientRect();
    const top = box.top - own.top;
    const sw = box.width;
    const sh = box.height;
    const cx = w / 2;
    const ground = top + sh * 0.8;
    const pipH = Math.min(sh * 0.58, sw * 0.46, 330);
    const mythH = Math.min(pipH * 0.8, sw * 0.32);
    const dx = Math.min(sw * 0.32, pipH * 1.3);
    /** Vùng chạm phủ lên nhân vật có chân tại (x, y), cao `tall`. */
    const place = (i: number, x: number, y: number, tall: number) => {
      const el = hits[i];
      if (el) Object.assign(el.style, { left: `${x - tall * 0.34}px`, top: `${y - tall * 0.95}px`, width: `${tall * 0.68}px`, height: `${tall * 0.95}px` });
    };
    const wide = w > h;

    // Lớp 1: trời, thiên văn, tia nắng, mây xa.
    paintSky(c, w, h, ground);
    paintAstrolabe(c, cx, top + sh * 0.42, Math.min(Math.max(w * 0.34, sh * 0.5), sh * 0.66), t, 0.55);
    paintRays(c, w, h, t);
    driftClouds(c, w, top + sh * 0.3, t, 5, 0.9, '#bfe3ee', 0.2);

    // Lớp 2: pháo đài nổi, xa mờ trước, gần rõ sau.
    const float = Math.sin(t * 0.6) * 3;
    const cs = Math.max(0.6, Math.min(1.5, sh / 360));
    if (wide) {
      paintCitadel(c, w * 0.09, ground - sh * 0.22 + float, cs * 1.25, 0.18);
      paintCitadel(c, w * 0.23, ground - sh * 0.42 - float, cs * 0.75, 0.48);
      paintCitadel(c, w * 0.91, ground - sh * 0.18 - float, cs * 1.35, 0.14);
      paintCitadel(c, w * 0.76, ground - sh * 0.46 + float, cs * 0.7, 0.5);
      paintBridge(c, w * 0.12, ground - sh * 0.23 + float, w * 0.22, ground - sh * 0.43 - float);
      paintBridge(c, w * 0.78, ground - sh * 0.47 + float, w * 0.89, ground - sh * 0.19 - float);
    } else {
      paintCitadel(c, w * 0.08, ground - sh * 0.46 + float, cs * 0.72, 0.38);
      paintCitadel(c, w * 0.93, ground - sh * 0.54 - float, cs * 0.6, 0.48);
    }
    driftClouds(c, w, ground + sh * 0.02, t, 9, 1.25, '#ffe6cf', 0.5);

    // Lớp 3: bệ cẩm thạch 3 tầng và đội hình tam giác.
    const rx = Math.min(sw * 0.4, pipH * 1.05);
    const depth = Math.max(9, pipH * 0.085);
    paintIsleRock(c, cx, ground + depth * 3, rx * 1.08, Math.max(40, h - ground) * 0.6);
    for (const side of [-1, 1] as const) {
      const id = side < 0 ? 'myth_glacier_king' : 'myth_solar_alchemist';
      const x = cx + side * dx;
      const y = ground - pipH * 0.2 + Math.sin(t * 1.2 + side) * 4;
      glow(c, x, y - mythH * 0.5, mythH * 0.8, side < 0 ? '120 220 255' : '255 196 70', 0.62);
      paintIsleRock(c, x, y + 8, mythH * 0.42, mythH * 0.34);
      paintTier(c, x, y, mythH * 0.46, depth * 0.7);
      const who = side < 0 ? 0 : 2;
      const life = cast[who];
      const pose = life.pose(t, { x: own.left + x, y: own.top + y - mythH * 0.55 }, calm);
      const lift = life.hop(calm) * mythH * 0.2 + (pose.breath + 1) * mythH * 0.014;
      paintShadow(c, x, y, mythH * 0.52 * (1 - lift / mythH));
      actor(c, x, y + 2 - lift, mythH / 100, () => drawUnit(c, id, pose, false));
      life.sparkles(c, x, y - mythH * 0.6, mythH * 0.6);
      place(who, x, y, mythH);
      if (side < 0) {
        // Tinh thể băng quay quanh Vua Băng.
        for (let i = 0; i < 4; i++) {
          const a = t * 0.7 + (i * Math.PI) / 2;
          sparkle(c, x + Math.cos(a) * mythH * 0.55, y - mythH * 0.55 + Math.sin(a) * mythH * 0.34, 6 + (i % 2) * 3, '#d8f7ff');
        }
      }
    }
    glow(c, cx, ground - pipH * 0.5, pipH * 0.95, '255 228 150', 0.5);
    paintTier(c, cx, ground + depth * 2, rx, depth);
    paintTier(c, cx, ground + depth, rx * 0.76, depth);
    paintTier(c, cx, ground, rx * 0.52, depth);
    const pose = cast[1].pose(t, { x: own.left + cx, y: own.top + ground - pipH * 0.62 }, calm);
    const lift = cast[1].hop(calm) * pipH * 0.14 + (pose.breath + 1) * pipH * 0.009;
    paintShadow(c, cx, ground, pipH * 0.46 * (1 - lift / pipH));
    actor(c, cx, ground + 2 - lift, pipH / 108, () => {
      cape(c, pose.sway);
      drawPip(c, 'pip_explorer', pose, { raised: true, shadow: false });
      staff(c, t);
    });
    cast[1].sparkles(c, cx, ground - pipH * 0.62, pipH * 0.5);
    place(1, cx, ground, pipH);

    // Dải sáng ngọc lam – vàng nối 3 Xúc Xắc quanh bệ.
    const size = Math.max(34, Math.min(pipH * 0.3, sw * 0.14));
    const dice: [number, number, number, number, number][] = [
      [cx - Math.min(sw * 0.36, pipH * 1.35), top + sh * 0.14, size * 1.05, 5, -0.32],
      [cx + Math.min(sw * 0.34, pipH * 1.28), top + sh * 0.1, size * 0.82, 3, 0.4],
      [cx + Math.min(sw * 0.32, pipH * 0.95), ground + depth * 1.2, size * 1.18, 6, 0.18],
    ];
    const pos = dice.map(([x, y], i) => [x, y + Math.sin(t * 1.5 + i * 2) * 5] as const);
    c.save();
    c.lineCap = 'round';
    for (const [a, b, bendX, bendY, color] of [
      [0, 1, cx, top - sh * 0.06, '34 211 238'], [1, 2, cx + sw * 0.52, top + sh * 0.52, '244 199 83'], [2, 0, cx - sw * 0.34, ground + depth * 7, '34 211 238'],
    ] as const) {
      for (const [width, alpha] of [[7, 0.16], [1.6, 0.85]] as const) {
        c.strokeStyle = `rgb(${color} / ${alpha})`;
        c.lineWidth = width;
        c.setLineDash(width < 2 ? [26, 9] : []);
        c.lineDashOffset = -t * 30;
        c.beginPath();
        c.moveTo(...pos[a]!);
        c.quadraticCurveTo(bendX, bendY, ...pos[b]!);
        c.stroke();
      }
    }
    c.restore();
    dice.forEach(([, , s, face, rot], i) => {
      const [x, y] = pos[i]!;
      glow(c, x, y, s * 1.15, '255 236 180', 0.6);
      paintDie(c, x, y, s, 'dice_ivory', face, rot + Math.sin(t + i) * 0.08);
    });
    for (let i = 0; i < 16; i++) {
      const k = Math.sin(t * 2 + i * 1.7);
      if (k > 0) sparkle(c, cx + Math.sin(i * 2.4) * sw * 0.46, top + ((i * 53) % 97) / 100 * sh, 2 + k * 3.5);
    }
  });
  const names = [translate('skin.myth_glacier_king'), label, translate('skin.myth_solar_alchemist')];
  return (
    <>
      <canvas ref={ref} className="entry-art" role="img" aria-label={label} />
      {names.map((name, i) => <button key={i} ref={(el) => { hits[i] = el; }} className="eg-hit" aria-label={name} onClick={() => cast[i]!.poke()} />)}
    </>
  );
}
