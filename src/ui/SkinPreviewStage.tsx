// Khay lót nỉ: Pip, Xúc Xắc và Thần Thoại đứng trên lát bàn cờ đang chọn, định kỳ bắn thử hiệu ứng.
// Dùng đúng renderer của trận đấu (paintBoardPatch, Effects, drawPip, drawUnit). Góc trái là thẻ hồ sơ.
// Nhân vật chớp mắt, liếc, thở như ở Sảnh; chạm vào hoặc đổi món xem thử thì nhún vui. Xem cả đội hoặc riêng từng bạn.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Liveliness } from '../art/liveliness.ts';
import { calmFor, hiddenFor } from '../art/motion.ts';
import { playClick } from '../audio/sfx.ts';
import { AvatarFrame } from '../art/AvatarFrame.tsx';
import { PipHead } from '../art/Pip.tsx';
import { MYTHIC_IDS, getSkin, mythicUnitOf, type Loadout } from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { paintBoardPatch } from '../render/background.ts';
import { halo, twinkle } from '../render/chibi.ts';
import { Effects } from '../render/effects.ts';
import { STAGES } from '../render/palette.ts';
import { drawPip } from '../render/pipArt.ts';
import { DIRECTED, dieShapes, fxStyle, paintParticle, paintShapes } from '../render/skins.ts';
import { drawUnit } from '../render/unitArt.ts';
import { FitText } from './FitText.tsx';

const W = 340;
const H = 184;
const UNIT = 56;
const PERIOD = 1.7;

const SOLO = ['team', 'pip', 'ice', 'sun'] as const;
type Solo = (typeof SOLO)[number];
const SOLO_UNIT = { ice: 'myth_glacier_king', sun: 'myth_solar_alchemist' } as const;
/** Màu hào quang theo độ hiếm; Thường / Hiếm không có. */
const AURA: Record<string, string> = { epic: '#c58cff', legendary: '#ffd76a' };
const auraOf = (id: string): string => {
  const def = getSkin(id);
  return !def || def.unlockSource === 'default' ? '' : AURA[def.slot === 'mythic' ? 'legendary' : def.rarity] ?? '';
};

/** Thần Thoại đứng trên sân khấu: món đang xem, rồi tới biến thể đang mặc. */
function starOf(loadout: Loadout, focus: readonly string[]): string {
  const seen = focus.find((id) => getSkin(id)?.slot === 'mythic');
  if (seen) return loadout.mythic[mythicUnitOf(seen)] ?? mythicUnitOf(seen);
  return Object.values(loadout.mythic)[0] ?? MYTHIC_IDS[0];
}

export function SkinPreviewStage({ loadout, reduced, focus = [], children }: { loadout: Loadout; reduced: boolean; focus?: readonly string[]; children?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [solo, setSolo] = useState<Solo>('team');
  const live = useRef({ loadout, star: '', solo });
  live.current = { loadout, star: starOf(loadout, focus), solo };
  const [cast] = useState(() => ({ pip: new Liveliness(1), star: new Liveliness(2) }));
  const poke = () => {
    cast.pip.poke();
    cast.star.poke();
  };
  const cheer = () => {
    playClick();
    poke();
  };

  // Chọn món để xem thử: nhân vật nhún vui, và đổi khung nhìn nếu đang xem riêng bạn khác.
  const picked = focus.join();
  useEffect(() => {
    if (!picked) return;
    const slots = focus.map((id) => getSkin(id)?.slot);
    if (focus.length > 1) setSolo('team');
    else if (slots[0] === 'mythic') setSolo((old) => (old !== 'team' && old !== 'pip' && SOLO_UNIT[old] === mythicUnitOf(focus[0]!) ? old : 'team'));
    else if (slots[0] === 'mascot') setSolo((old) => (old === 'team' ? old : 'pip'));
    else setSolo('team');
    cheer();
  }, [picked]);

  useEffect(() => {
    const canvas = ref.current!;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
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

    /** Vẽ 1 nhân vật "sống" đứng tại (x, y) với tỉ lệ `scale`. */
    const actor = (life: Liveliness, x: number, y: number, scale: number, now: number, aura: string, paint: (pose: ReturnType<Liveliness['pose']>) => void) => {
      const box = canvas.getBoundingClientRect();
      const calm = reduced || calmFor(canvas);
      const pose = life.pose(now, { x: box.left + (x / W) * box.width, y: box.top + ((y - 40 * scale) / H) * box.height }, calm);
      if (aura) {
        halo(c, x, y - 22 * scale, 52 * scale, aura, 0.55 + pose.breath * 0.12);
        if (!calm) for (let i = 0; i < 4; i++) {
          const a = now * 0.8 + i * 1.57;
          twinkle(c, x + Math.cos(a) * 40 * scale, y - 24 * scale + Math.sin(a * 1.3) * 30 * scale, 3 * scale, aura);
        }
      }
      c.save();
      c.translate(x, y - life.hop(calm) * 16 * scale);
      c.scale(scale, scale);
      paint(pose);
      c.restore();
      life.sparkles(c, x, y - 34 * scale, 40 * scale);
    };

    let painted = -1;
    const draw = (ms: number) => {
      frame = requestAnimationFrame(draw);
      // 30 khung/giây, và nghỉ khi bị lớp phủ khác che.
      if (ms - painted < 31 || hiddenFor(canvas)) return;
      painted = ms;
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

      const { star, solo: view } = live.current;
      const pip = (x: number, y: number, k: number) => actor(cast.pip, x, y, k, now, auraOf(mascot), (pose) => drawPip(c, mascot, pose));
      const ally = (id: string, x: number, y: number, k: number) => actor(cast.star, x, y, k, now, auraOf(id), (pose) => drawUnit(c, id, pose));
      if (view === 'pip') pip(W / 2, 128, 1.7);
      else if (view !== 'team') ally(live.current.loadout.mythic[SOLO_UNIT[view]] ?? SOLO_UNIT[view], W / 2, 136, 1.45);
      else {
        pip(76, 118, 1.08);
        c.save();
        c.translate(134, 72 + (reduced ? 0 : Math.sin(now * 3.2) * 4));
        c.scale(0.66, 0.66);
        paintShapes(c, dieShapes(dice, 5));
        c.restore();
        ally(star, 242, 118, 1);
      }
      if (view !== 'team') {
        c.save();
        c.translate(14, 112 + (reduced ? 0 : Math.sin(now * 3.2) * 4));
        c.scale(0.5, 0.5);
        paintShapes(c, dieShapes(dice, 5));
        c.restore();
      }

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
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduced, cast]);

  return (
    <div className="preview-stage felt">
      <canvas ref={ref} aria-hidden onClick={cheer} />
      <div className="solo-picks" role="group">
        {SOLO.map((id) => (
          <button key={id} data-solo={id} aria-pressed={solo === id} className={solo === id ? 'on' : ''} onClick={() => { setSolo(id); cheer(); }}>
            <FitText text={t(`preview.${id}`)} />
          </button>
        ))}
      </div>
      <div className="profile-card">
        <AvatarFrame id={loadout.frame} size={40}><PipHead size={31} skin={loadout.mascot} /></AvatarFrame>
        <span>{t(`skin.${loadout.frame}` as MessageKey)}</span>
      </div>
      {children}
    </div>
  );
}
