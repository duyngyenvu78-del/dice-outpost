// "Sức sống" của nhân vật ở Bìa / Sảnh: chớp mắt ngẫu nhiên lệch pha, liếc theo chuột / ngón tay (hoặc tự liếc),
// và nhún vui khi được chạm. Chỉ là trang trí nên dùng Math.random, không liên quan lõi game.
import { poseAt, starPath, type Pose } from '../render/chibi.ts';
import type { Ctx } from '../render/draw.ts';

/** Giây cho một lần khép mở mí. */
const BLINK = 0.17;
const CHEER = 0.75;
/** Sau ngần này giây chuột đứng yên thì nhân vật tự liếc. */
const POINTER_HOLD = 2.5;

const pointer = { x: 0, y: 0, at: -Infinity };
if (typeof window !== 'undefined') {
  const track = (e: PointerEvent) => Object.assign(pointer, { x: e.clientX, y: e.clientY, at: performance.now() / 1000 });
  window.addEventListener('pointermove', track, { passive: true });
  window.addEventListener('pointerdown', track, { passive: true });
}

const between = (a: number, b: number) => a + Math.random() * (b - a);

export class Liveliness {
  private seed: number;
  private blinkAt = -9;
  private nextBlink: number;
  private chained = false;
  private nextGlance = 0;
  private target: [number, number] = [0, 0];
  private gaze: [number, number] = [0, 0];
  private last = 0;
  private cheerAt = -9;

  constructor(seed: number) {
    this.seed = seed;
    this.nextBlink = performance.now() / 1000 + between(0.5, 2) + (seed % 3) * 0.6;
  }

  /** Tư thế tại giây `t`; `head` là tâm đầu theo toạ độ màn hình (để nhìn theo con trỏ). `calm` = giảm chuyển động. */
  pose(t: number, head: { x: number; y: number }, calm: boolean): Pose {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - this.last);
    this.last = now;
    if (now >= this.nextBlink) {
      this.blinkAt = now;
      // Thỉnh thoảng chớp đúp.
      this.chained = !this.chained && Math.random() < 0.22;
      this.nextBlink = now + (this.chained ? BLINK + 0.1 : between(2.5, 6));
    }
    if (now - pointer.at < POINTER_HOLD) {
      const dx = pointer.x - head.x;
      const dy = pointer.y - head.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, d / 140);
      this.target = [(dx / d) * reach, (dy / d) * reach];
      this.nextGlance = now + 0.6;
    } else if (now >= this.nextGlance) {
      this.target = Math.random() < 0.35 ? [0, 0] : [between(-1, 1), between(-0.5, 0.6)];
      this.nextGlance = now + between(1.1, 2.8);
    }
    const ease = 1 - Math.exp(-dt * 11);
    this.gaze = [this.gaze[0] + (this.target[0] - this.gaze[0]) * ease, this.gaze[1] + (this.target[1] - this.gaze[1]) * ease];
    const k = (now - this.blinkAt) / BLINK;
    const lid = k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
    const base = poseAt(t, this.seed);
    const amp = calm ? 0.45 : 1;
    return { ...base, sway: base.sway * amp, breath: base.breath * amp, blink: false, lid, look: this.gaze };
  }

  /** Được chạm: nhún nảy và nháy mắt đúp. */
  poke(): void {
    const now = performance.now() / 1000;
    this.cheerAt = this.blinkAt = now;
    this.chained = true;
    this.nextBlink = now + BLINK + 0.1;
  }

  /** 0..1: độ cao cú nảy hiện tại (hai nhịp, tắt dần). */
  hop(calm: boolean): number {
    const k = (performance.now() / 1000 - this.cheerAt) / CHEER;
    return k >= 0 && k < 1 ? Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) * (calm ? 0.35 : 1) : 0;
  }

  /** Vài tia lấp lánh bung quanh đầu sau khi được chạm. */
  sparkles(c: Ctx, x: number, y: number, r: number): void {
    const k = (performance.now() / 1000 - this.cheerAt) / CHEER;
    if (k < 0 || k >= 1) return;
    c.save();
    c.globalAlpha = 1 - k * k;
    c.fillStyle = '#fff3b0';
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3 + this.seed;
      const d = r * (0.55 + k * 0.6);
      const s = r * 0.14 * (1 - k * 0.6);
      c.fill(starPath(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s * 0.35, 4));
    }
    c.restore();
  }
}
