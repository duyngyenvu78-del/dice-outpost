// Khay lót nỉ: Pip, Xúc Xắc và Thần Thoại đứng trên lát bàn cờ đang chọn, định kỳ bắn thử hiệu ứng.
// Dùng đúng renderer của trận đấu (paintBoardPatch, Effects, drawPip, drawUnit). Góc trái là thẻ hồ sơ.
import { useEffect, useRef, type ReactNode } from 'react';
import { AvatarFrame } from '../art/AvatarFrame.tsx';
import { PipHead } from '../art/Pip.tsx';
import { MYTHIC_IDS, getSkin, mythicUnitOf, type Loadout } from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { paintBoardPatch } from '../render/background.ts';
import { poseAt, REST } from '../render/chibi.ts';
import { Effects } from '../render/effects.ts';
import { STAGES } from '../render/palette.ts';
import { drawPip } from '../render/pipArt.ts';
import { DIRECTED, dieShapes, fxStyle, paintParticle, paintShapes } from '../render/skins.ts';
import { drawUnit } from '../render/unitArt.ts';

const W = 340;
const H = 184;
const UNIT = 56;
const PERIOD = 1.7;

/** Thần Thoại đứng trên sân khấu: món đang xem, rồi tới biến thể đang mặc. */
function starOf(loadout: Loadout, focus: readonly string[]): string {
  const seen = focus.find((id) => getSkin(id)?.slot === 'mythic');
  if (seen) return loadout.mythic[mythicUnitOf(seen)] ?? mythicUnitOf(seen);
  return Object.values(loadout.mythic)[0] ?? MYTHIC_IDS[0];
}

export function SkinPreviewStage({ loadout, reduced, focus = [], children }: { loadout: Loadout; reduced: boolean; focus?: readonly string[]; children?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ loadout, star: '' });
  live.current = { loadout, star: starOf(loadout, focus) };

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
    const from = { x: 252, y: 96 };
    const to = { x: 314, y: 140 };

    const draw = (ms: number) => {
      const now = ms / 1000;
      const dt = Math.min(0.05, Math.max(0, now - last));
      last = now;
      const { dice, board, mascot, fx } = live.current.loadout;
      const style = fxStyle(fx);
      const color = style.color ?? '#5cf0dc';
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, W, H);

      c.save();
      c.translate((W - 5.4 * UNIT) / 2, 98);
      c.scale(UNIT, UNIT);
      paintBoardPatch(c, STAGES[0]!, board, 5);
      c.restore();

      c.save();
      c.translate(76, 118);
      c.scale(1.08, 1.08);
      drawPip(c, mascot, reduced ? REST : poseAt(now, 1));
      c.restore();

      c.save();
      c.translate(134, 72 + (reduced ? 0 : Math.sin(now * 3.2) * 4));
      c.scale(0.66, 0.66);
      paintShapes(c, dieShapes(dice, 5));
      c.restore();

      c.save();
      c.translate(242, 118);
      drawUnit(c, live.current.star, reduced ? REST : poseAt(now, 2));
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
          paintParticle(c, style.shape, x, y, (style.shape === 'square' ? 0.2 : 0.17) * (1 - i * 0.2), i ? style.accent : color, DIRECTED.includes(style.shape) ? angle : now * 9);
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
  }, [reduced, reduced ? JSON.stringify(loadout) + focus.join() : '']);

  return (
    <div className="preview-stage felt">
      <canvas ref={ref} aria-hidden />
      <div className="profile-card">
        <AvatarFrame id={loadout.frame} size={40}><PipHead size={31} skin={loadout.mascot} /></AvatarFrame>
        <span>{t(`skin.${loadout.frame}` as MessageKey)}</span>
      </div>
      {children}
    </div>
  );
}
