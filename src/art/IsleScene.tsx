// Đảo cẩm thạch nổi ở Sảnh: Pip đang mặc skin, 2 đồng hành mạnh nhất, 2 Xúc Xắc đang chọn.
// Chạm `data-slot="mascot"` / `data-slot="dice"` để mở Tủ Đồ đúng tab.
import { useRef } from 'react';
import { poseAt } from '../render/chibi.ts';
import { drawPip } from '../render/pipArt.ts';
import { drawUnit } from '../render/unitArt.ts';
import { actor, driftClouds, glow, paintAstrolabe, paintBridge, paintCitadel, paintCloudBank, paintDie, paintIsleRock, paintRays, paintShadow, paintSky, paintSpotRays, paintTether, paintTier, SKY_MARBLE, sparkle } from './sky.ts';
import { useCanvasScene } from './useCanvasScene.ts';

interface Props {
  pip: string;
  dice: string;
  /** Id hình (đơn vị hoặc skin Thần Thoại) của 2 đồng hành. */
  allies: readonly string[];
  /** PC: cảnh tràn toàn bề ngang Sảnh trên nền sao, không tô trời riêng; chừa dải đáy cho nút xuất trận. */
  bare?: boolean;
  mascotLabel: string;
  diceLabel: string;
  onPick: (slot: 'dice' | 'mascot') => void;
}

/** Bề rộng cột Quick-Action bên phải: đảo canh giữa phần còn lại. */
const RAIL = 56;
/** PC: chiều cao hàng Bot AI · XUẤT TRẬN · Tủ Đồ nằm đè đáy cảnh. */
const LAUNCH = 96;
/** x, y theo chiều cao Pip; `reach` chặn theo bề ngang khung hẹp. */
const DICE_SPOTS = [
  { sign: -1, x: 1.0, y: 1.14, reach: 0.37, scale: 1.08, rot: -0.3, face: 3 },
  { sign: 1, x: 1.18, y: 0.82, reach: 0.4, scale: 0.72, rot: 0.46, face: 5 },
] as const;

export function IsleScene({ pip, dice: skin, allies, bare = false, mascotLabel, diceLabel, onPick }: Props) {
  const mascotHit = useRef<HTMLButtonElement>(null);
  const diceHits = [useRef<HTMLButtonElement>(null), useRef<HTMLButtonElement>(null)];
  const nudge = useRef({ slot: '', at: 0 });

  const ref = useCanvasScene((c, w, full, t) => {
    const side = bare ? 0 : RAIL;
    const h = bare ? full - LAUNCH : full;
    const cx = (w - side) / 2;
    const ground = h * 0.76;
    const pipH = bare ? Math.min(h * 0.43, Math.min(w, 1280) * 0.228, 370) : Math.min(h * 0.42, (w - side) * 0.52);
    const rx = Math.min((w - side) * 0.46, pipH * 1.1);
    const float = Math.sin(t * 0.9) * 4;
    const jump = (slot: string) => {
      const k = (performance.now() - nudge.current.at) / 260;
      return nudge.current.slot === slot && k < 1 ? Math.sin(k * Math.PI) * 14 : 0;
    };

    if (bare) {
      paintCloudBank(c, cx, h * 0.9, w * 0.62, h * 0.13, '78 78 160', 0.5, t * 0.6);
      // Cặp pháo đài xa nối cầu; màn rất rộng thêm một cặp ngoài rìa.
      const off = Math.min(300, w * 0.23);
      const s = Math.min(1.35, h / 520);
      for (const [at, y, scale, haze] of [[-off, 0.4, 1.05, 0.14], [off, 0.46, 0.85, 0.22], ...(w > 1600 ? [[-w * 0.42, 0.7, 0.9, 0.5], [w * 0.42, 0.4, 0.7, 0.6]] : [])] as const) {
        paintCitadel(c, cx + at!, h * y! + float * 0.5, s * scale!, haze!);
      }
      paintBridge(c, cx - off + 60 * s, h * 0.4, cx - rx * 0.9, ground);
      paintBridge(c, cx + rx * 0.9, ground, cx + off - 50 * s, h * 0.46);
      paintAstrolabe(c, cx, h * 0.47, Math.min(w * 0.3, h * 0.44), t, 0.72);
    } else {
      paintSky(c, w, h, h * 0.72);
      paintAstrolabe(c, cx, h * 0.47, Math.min(w * 0.46, h * 0.4), t, 0.72);
      paintRays(c, w, h, t);
      driftClouds(c, w, h * 0.4, t, 4, 0.7, '#cfeaf2', 0.22);
      paintCitadel(c, w * 0.1, h * 0.6 - float * 0.5, Math.min(0.8, h / 600), 0.45);
      paintCitadel(c, w * 0.86, h * 0.66 + float * 0.5, Math.min(0.6, h / 700), 0.55);
      driftClouds(c, w, h * 0.84, t, 8, 1.1, '#ffe6cf', 0.55);
    }
    paintSpotRays(c, cx, ground, pipH * 1.5, t);
    glow(c, cx, ground - pipH * 0.25, pipH * 1.35, '255 200 130', 0.28);
    paintCloudBank(c, cx, ground + pipH * 0.16, rx * 1.55, pipH * 0.2, '112 96 184', 0.85, t);

    const y = ground + float;
    const depth = Math.max(10, pipH * 0.1);
    paintIsleRock(c, cx, y + depth * 2, rx, Math.min(full - y - depth * 2, pipH * 0.6));
    paintCloudBank(c, cx, y + depth * 2 + pipH * 0.3, rx * 1.3, pipH * 0.19, '92 128 200', 0.96, -t);
    paintCloudBank(c, cx, y + depth * 2 + pipH * 0.43, rx * 1.65, pipH * 0.15, '196 142 186', 0.6, t * 1.4);
    paintTier(c, cx, y + depth * 0.5, rx, depth * 1.5, SKY_MARBLE);
    const size = Math.max(30, Math.min(pipH * (bare ? 0.24 : 0.3), 78));
    // Hai Xúc Xắc lệch nhau: viên trái cao và gần, viên phải thấp, nhỏ, xa hơn.
    const dice = DICE_SPOTS.map((spot, i) => {
      const rest = ground - pipH * spot.y;
      return {
        ...spot,
        x: cx + spot.sign * Math.min((w - side) * spot.reach, pipH * spot.x),
        rest,
        y: rest + Math.sin(t * 1.6 + i * 2.4) * 7 - jump('dice'),
        s: size * spot.scale,
      };
    });
    for (const die of dice) {
      paintTether(c, die.x, die.y + die.s * 0.4, cx + die.sign * rx * 0.86, y + depth * 0.4, t + die.sign);
      // Vệt sao mảnh nối lên vòng thiên văn.
      const ring = bare ? Math.min(w * 0.3, h * 0.44) : Math.min(w * 0.46, h * 0.4);
      const angle = die.sign < 0 ? -2.35 : -0.5;
      const ex = cx + Math.cos(angle) * ring;
      const ey = h * 0.47 + Math.sin(angle) * ring;
      const trail = c.createLinearGradient(die.x, die.y, ex, ey);
      trail.addColorStop(0, 'rgb(255 240 190 / 0.7)');
      trail.addColorStop(1, 'rgb(255 240 190 / 0.1)');
      c.strokeStyle = trail;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(die.x, die.y);
      c.quadraticCurveTo((die.x + ex) / 2 + die.sign * die.s * 0.7, (die.y + ey) / 2, ex, ey);
      c.stroke();
      sparkle(c, ex, ey, 3.5 + Math.sin(t * 2 + die.sign) * 1.5);
    }
    allies.slice(0, 2).forEach((id, i) => {
      const side = i ? 1 : -1;
      const x = cx + side * rx * 0.66;
      const tall = pipH * 0.64;
      glow(c, x, y - tall * 0.6, tall * 0.7, i ? '255 196 70' : '120 220 255', 0.4);
      paintShadow(c, x, y - depth * 0.1, tall * 0.5);
      actor(c, x, y - depth * 0.1, tall / 100, () => drawUnit(c, id, poseAt(t, i + 3)));
    });
    glow(c, cx, y - pipH * 0.5, pipH * 0.8, '255 232 160', 0.45);
    paintTier(c, cx, y - depth * 0.35, rx * 0.4, depth * 0.85, SKY_MARBLE);
    paintShadow(c, cx, y - depth * 0.2, pipH * 0.42);
    actor(c, cx, y - depth * 0.2 - jump('mascot'), pipH / 108, () => drawPip(c, pip, poseAt(t, 1)));

    // Sương mây mềm ôm quanh đáy bệ.
    paintCloudBank(c, cx, y + depth * 2.3, rx * 1.15, pipH * 0.1, '186 220 240', 0.55, t * 0.8);
    dice.forEach((die, i) => {
      glow(c, die.x, die.y, die.s * 1.25, '34 211 238', 0.55);
      paintDie(c, die.x, die.y, die.s, skin, die.face, die.rot + Math.sin(t + i) * 0.08);
      sparkle(c, die.x + die.sign * die.s * 0.6, die.y - die.s * 0.55, 3 + Math.sin(t * 3 + i) * 2);
      const hit = diceHits[i]!.current;
      // Vùng chạm giữ tối thiểu 44px cho viên nhỏ.
      const box = Math.max(44, die.s * 1.4);
      if (hit) Object.assign(hit.style, { left: `${die.x - box / 2}px`, top: `${die.rest - box / 2}px`, width: `${box}px`, height: `${box}px` });
    });
    const hit = mascotHit.current;
    if (hit) Object.assign(hit.style, { left: `${cx - pipH * 0.36}px`, top: `${ground - pipH}px`, width: `${pipH * 0.72}px`, height: `${pipH}px` });
  });

  const pick = (slot: 'dice' | 'mascot') => {
    nudge.current = { slot, at: performance.now() };
    window.setTimeout(() => onPick(slot), 220);
  };

  return (
    <div className="isle-scene">
      <canvas ref={ref} />
      <button ref={mascotHit} className="hit" data-slot="mascot" aria-label={mascotLabel} onClick={() => pick('mascot')} />
      {diceHits.map((hit, i) => <button key={i} ref={hit} className="hit" data-slot="dice" aria-label={diceLabel} onClick={() => pick('dice')} />)}
    </div>
  );
}
