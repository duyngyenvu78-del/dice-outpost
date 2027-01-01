// Đảo cẩm thạch nổi ở Sảnh: Pip đang mặc skin, 2 đồng hành mạnh nhất, 2 Xúc Xắc đang chọn.
// Chạm `data-slot="mascot"` / `data-slot="dice"` để mở Tủ Đồ đúng tab.
import { useRef } from 'react';
import { poseAt } from '../render/chibi.ts';
import { drawPip } from '../render/pipArt.ts';
import { drawUnit } from '../render/unitArt.ts';
import { actor, driftClouds, glow, paintAstrolabe, paintCitadel, paintDie, paintIsleRock, paintRays, paintSky, paintTier, sparkle } from './sky.ts';
import { useCanvasScene } from './useCanvasScene.ts';

interface Props {
  pip: string;
  dice: string;
  /** Id hình (đơn vị hoặc skin Thần Thoại) của 2 đồng hành. */
  allies: readonly string[];
  /** PC: đảo lơ lửng thẳng trên nền sao toàn màn, không tô trời riêng và không chừa cột nút. */
  bare?: boolean;
  mascotLabel: string;
  diceLabel: string;
  onPick: (slot: 'dice' | 'mascot') => void;
}

/** Bề rộng cột Quick-Action bên phải: đảo canh giữa phần còn lại. */
const RAIL = 56;

export function IsleScene({ pip, dice, allies, bare = false, mascotLabel, diceLabel, onPick }: Props) {
  const mascotHit = useRef<HTMLButtonElement>(null);
  const diceHits = [useRef<HTMLButtonElement>(null), useRef<HTMLButtonElement>(null)];
  const nudge = useRef({ slot: '', at: 0 });

  const ref = useCanvasScene((c, w, h, t) => {
    const side = bare ? 0 : RAIL;
    const cx = (w - side) / 2;
    const ground = h * 0.76;
    const pipH = Math.min(h * (bare ? 0.46 : 0.42), (w - side) * 0.52);
    const rx = Math.min((w - side) * 0.46, pipH * 1.1);
    const float = Math.sin(t * 0.9) * 4;
    const jump = (slot: string) => {
      const k = (performance.now() - nudge.current.at) / 260;
      return nudge.current.slot === slot && k < 1 ? Math.sin(k * Math.PI) * 14 : 0;
    };

    if (bare) {
      paintAstrolabe(c, cx, h * 0.47, Math.min(w * 0.46, h * 0.42), t, 0.72);
    } else {
      paintSky(c, w, h, h * 0.72);
      paintAstrolabe(c, cx, h * 0.47, Math.min(w * 0.46, h * 0.4), t, 0.72);
      paintRays(c, w, h, t);
      driftClouds(c, w, h * 0.4, t, 4, 0.7, '#cfeaf2', 0.22);
      paintCitadel(c, w * 0.1, h * 0.6 - float * 0.5, Math.min(0.8, h / 600), 0.45);
      paintCitadel(c, w * 0.86, h * 0.66 + float * 0.5, Math.min(0.6, h / 700), 0.55);
      driftClouds(c, w, h * 0.84, t, 8, 1.1, '#ffe6cf', 0.55);
    }

    const y = ground + float;
    const depth = Math.max(10, pipH * 0.1);
    paintIsleRock(c, cx, y + depth * 2, rx, Math.min(h - y - (bare ? depth * 2 : 0), pipH * 0.75));
    paintTier(c, cx, y + depth * 0.5, rx, depth * 1.5);
    allies.slice(0, 2).forEach((id, i) => {
      const side = i ? 1 : -1;
      const x = cx + side * rx * 0.66;
      const tall = pipH * 0.64;
      glow(c, x, y - tall * 0.6, tall * 0.7, i ? '255 196 70' : '120 220 255', 0.4);
      actor(c, x, y - depth * 0.1, tall / 100, () => drawUnit(c, id, poseAt(t, i + 3)));
    });
    glow(c, cx, y - pipH * 0.5, pipH * 0.8, '255 232 160', 0.45);
    paintTier(c, cx, y - depth * 0.35, rx * 0.4, depth * 0.85);
    actor(c, cx, y - depth * 0.2 - jump('mascot'), pipH / 108, () => drawPip(c, pip, poseAt(t, 1)));

    const size = Math.max(30, Math.min(pipH * 0.3, 74));
    [-1, 1].forEach((side, i) => {
      const x = cx + side * Math.min((w - side) * 0.36, pipH * 1.05);
      const dy = ground - pipH * 1.02 + Math.sin(t * 1.6 + i * 2.4) * 7 - jump('dice');
      glow(c, x, dy, size * 1.1, '34 211 238', 0.5);
      paintDie(c, x, dy, size, dice, i ? 3 : 5, side * 0.22 + Math.sin(t + i) * 0.08);
      sparkle(c, x + side * size * 0.6, dy - size * 0.55, 3 + Math.sin(t * 3 + i) * 2);
      const hit = diceHits[i]!.current;
      if (hit) Object.assign(hit.style, { left: `${x - size * 0.7}px`, top: `${ground - pipH * 1.02 - size * 0.7}px`, width: `${size * 1.4}px`, height: `${size * 1.4}px` });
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
