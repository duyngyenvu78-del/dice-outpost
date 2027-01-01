// Khay lót nỉ: Pip đứng cạnh Xúc Xắc trên lát bàn cờ đang chọn, định kỳ bắn thử hiệu ứng.
// Dùng đúng renderer của trận đấu (paintBoardPatch, Effects, paintShapes).
import { useEffect, useRef, type ReactNode } from 'react';
import type { Loadout } from '../game/shop.ts';
import { paintBoardPatch } from '../render/background.ts';
import { Effects } from '../render/effects.ts';
import { STAGES } from '../render/palette.ts';
import { dieShapes, fxStyle, paintParticle, paintShapes, pipShapes } from '../render/skins.ts';

const W = 340;
const H = 184;
const UNIT = 56;
const PERIOD = 1.7;

export function SkinPreviewStage({ loadout, reduced, children }: { loadout: Loadout; reduced: boolean; children?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(loadout);
  live.current = loadout;

  useEffect(() => {
    const canvas = ref.current!;
    const ratio = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    const c = canvas.getContext('2d')!;
    const effects = new Effects();
    effects.reduced = reduced;
    let frame = 0;
    let last = performance.now() / 1000;
    let shot = -1;
    let hit = true;
    const pip = { x: 14, y: 26, k: 0.94 };
    const die = { x: 138, y: 52, k: 0.9 };
    const from = { x: 214, y: 82 };
    const to = { x: 300, y: 128 };

    const draw = (ms: number) => {
      const now = ms / 1000;
      const dt = Math.min(0.05, Math.max(0, now - last));
      last = now;
      const { dice, board, mascot, fx } = live.current;
      const style = fxStyle(fx);
      const color = style.color ?? '#5cf0dc';
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, W, H);

      c.save();
      c.translate((W - 5.4 * UNIT) / 2, 92);
      c.scale(UNIT, UNIT);
      paintBoardPatch(c, STAGES[0]!, board, 5);
      c.restore();

      c.save();
      c.translate(pip.x, pip.y + (reduced ? 0 : Math.sin(now * 2.4) * 2));
      c.scale(pip.k, pip.k);
      paintShapes(c, pipShapes(mascot));
      c.restore();

      c.save();
      c.translate(die.x, die.y + (reduced ? 0 : Math.sin(now * 3.2) * 4));
      c.scale(die.k, die.k);
      paintShapes(c, dieShapes(dice, 5));
      c.restore();

      // Chu kỳ bắn: bay 0.35s rồi nổ vòng + hạt.
      const t = reduced ? 0.22 : (now % PERIOD);
      const cycle = Math.floor(now / PERIOD);
      if (cycle !== shot) {
        shot = cycle;
        hit = false;
      }
      c.save();
      c.scale(UNIT, UNIT);
      if (t < 0.35) {
        const k = t / 0.35;
        const angle = Math.atan2(to.y - from.y, to.x - from.x);
        for (let i = 3; i >= 0; i--) {
          const q = Math.max(0, k - i * 0.1);
          const x = (from.x + (to.x - from.x) * q) / UNIT;
          const y = (from.y + (to.y - from.y) * q - Math.sin(q * Math.PI) * 30) / UNIT;
          paintParticle(c, style.shape, x, y, (style.shape === 'square' ? 0.2 : 0.17) * (1 - i * 0.2), i ? style.accent : color, style.shape === 'comet' || style.shape === 'spark' ? angle : now * 9);
        }
      } else if (!hit) {
        hit = true;
        effects.add({ kind: 'ring', x: to.x / UNIT, y: to.y / UNIT, start: now, dur: 0.55, color, radius: 0.85 });
        effects.burst(to.x / UNIT, to.y / UNIT, color, 16, 2, 0.1, 2, style.shape);
        effects.burst(to.x / UNIT, to.y / UNIT, style.accent, 8, 1.4, 0.075, 1, style.shape);
      }
      effects.draw(c, now, dt, UNIT * ratio);
      c.restore();
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced, reduced ? JSON.stringify(loadout) : '']);

  return (
    <div className="preview-stage felt">
      <canvas ref={ref} aria-hidden />
      {children}
    </div>
  );
}
