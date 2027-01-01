// Hạt, chữ nổi và hiệu ứng ngắn. Dùng pool cố định, không cấp phát mỗi khung hình.
// Tọa độ theo đơn vị ô của sân.
import { dieSprite, iconSprite, unitSprite } from './unitArt.ts';
import { FONT, INK, RARITY } from './palette.ts';
import type { Ctx } from './draw.ts';
import type { IconName } from './icons.ts';
import { paintParticle, type ParticleShape } from './skins.ts';
import type { UnitRarity } from '../game/types.ts';

export const MAX_PARTICLES = 180;
const MAX_POPUPS = 16;
const MAX_EFFECTS = 28;

interface Particle {
  x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; color: string; shape: ParticleShape;
}
interface Popup {
  x: number; y: number; life: number; max: number; text: string; color: string; icon: IconName | null; big: boolean;
}

export type Effect =
  | { kind: 'ring'; x: number; y: number; start: number; dur: number; color: string; radius: number }
  | { kind: 'absorb'; x: number; y: number; start: number; dur: number; unitId: string }
  | { kind: 'pillar'; x: number; y: number; start: number; dur: number }
  | { kind: 'die'; x: number; y: number; start: number; dur: number; face: number; size: number; hit: boolean; skin?: string }
  | { kind: 'flyer'; x: number; y: number; tx: number; ty: number; start: number; dur: number; icon: IconName };

export class Effects {
  private particles: Particle[] = Array.from({ length: MAX_PARTICLES }, () => ({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 0, max: 1, size: 0, color: '#fff', shape: 'square' as ParticleShape }));
  private popups: Popup[] = Array.from({ length: MAX_POPUPS }, () => ({ x: 0, y: 0, life: 0, max: 1, text: '', color: '#fff', icon: null, big: false }));
  private nextParticle = 0;
  private nextPopup = 0;
  list: Effect[] = [];
  reduced = false;

  add(effect: Effect): void {
    if (this.list.length >= MAX_EFFECTS) this.list.shift();
    this.list.push(effect);
  }

  burst(x: number, y: number, color: string, count: number, speed = 2.4, size = 0.08, gravity = 3, shape: ParticleShape = 'square'): void {
    const n = this.reduced ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const p = this.particles[this.nextParticle]!;
      this.nextParticle = (this.nextParticle + 1) % MAX_PARTICLES;
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - speed * 0.35;
      p.g = gravity;
      p.max = p.life = 0.35 + Math.random() * 0.45;
      p.size = size * (0.6 + Math.random() * 0.7);
      p.color = color;
      p.shape = shape;
    }
  }

  popup(x: number, y: number, text: string, color: string, icon: IconName | null = null, big = false): void {
    const p = this.popups[this.nextPopup]!;
    this.nextPopup = (this.nextPopup + 1) % MAX_POPUPS;
    p.x = x;
    p.y = y;
    p.text = text;
    p.color = color;
    p.icon = icon;
    p.big = big;
    p.max = p.life = big ? 1.3 : 0.85;
  }

  clear(): void {
    this.list = [];
    for (const p of this.particles) p.life = 0;
    for (const p of this.popups) p.life = 0;
  }

  draw(c: Ctx, now: number, dt: number, scale: number): void {
    this.list = this.list.filter((e) => now - e.start < e.dur);
    for (const e of this.list) {
      const t = Math.max(0, (now - e.start) / e.dur);
      if (now < e.start) continue;
      if (e.kind === 'ring') {
        c.beginPath();
        c.arc(e.x, e.y, e.radius * (0.25 + 0.75 * Math.sqrt(t)), 0, Math.PI * 2);
        c.globalAlpha = 1 - t;
        c.strokeStyle = e.color;
        c.lineWidth = 0.18 * (1 - t) + 0.03;
        c.stroke();
        c.globalAlpha = 1;
      } else if (e.kind === 'absorb') {
        const sprite = unitSprite(e.unitId, Math.round(scale * 1.2));
        const k = t * t;
        c.globalAlpha = 1 - t * 0.5;
        for (let i = 0; i < 3; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 3 + t * 1.6;
          const d = 0.95 * (1 - k);
          const s = 0.7 * (1 - k * 0.55);
          c.drawImage(sprite, e.x + Math.cos(a) * d - s / 2, e.y + Math.sin(a) * d - s / 2, s, s);
        }
        c.globalAlpha = 1;
      } else if (e.kind === 'pillar') {
        const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
        const half = 0.55 * (1 - t * 0.5);
        const g = c.createLinearGradient(e.x - half, 0, e.x + half, 0);
        g.addColorStop(0, 'rgba(255,196,60,0)');
        g.addColorStop(0.5, `rgba(255,250,215,${0.95 * alpha})`);
        g.addColorStop(1, 'rgba(255,196,60,0)');
        c.fillStyle = g;
        c.fillRect(e.x - half, e.y - 4, half * 2, 4.4);
      } else if (e.kind === 'die') {
        const roll = Math.min(1, t / 0.6);
        const height = Math.abs(Math.sin(roll * Math.PI * 2.5)) * (1 - roll) * 1.4;
        const face = roll < 1 ? 1 + (Math.floor(now * 16) % 6) : e.face;
        const size = e.size * (roll < 1 ? 1 : 1 + Math.sin(Math.min(1, (t - 0.6) * 6) * Math.PI) * 0.18);
        c.fillStyle = 'rgba(30,15,10,0.3)';
        c.beginPath();
        c.ellipse(e.x, e.y + e.size * 0.36, size * 0.38, size * 0.12, 0, 0, Math.PI * 2);
        c.fill();
        c.save();
        c.translate(e.x, e.y - height);
        c.rotate(this.reduced ? 0 : (1 - roll) * 5);
        c.globalAlpha = t > 0.85 ? (1 - t) / 0.15 : 1;
        c.drawImage(dieSprite(face, Math.round(scale * e.size * 1.4), e.skin), -size / 2, -size / 2, size, size);
        c.restore();
        c.globalAlpha = 1;
      } else {
        const k = t * t;
        const x = e.x + (e.tx - e.x) * t;
        const y = e.y + (e.ty - e.y) * k - Math.sin(t * Math.PI) * 0.6;
        c.drawImage(iconSprite(e.icon, Math.round(scale * 0.6)), x - 0.2, y - 0.2, 0.4, 0.4);
      }
    }

    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.6));
      paintParticle(c, p.shape, p.x, p.y, p.shape === 'square' ? p.size : p.size * 1.15, p.color, Math.atan2(p.vy, p.vx));
    }
    c.globalAlpha = 1;
  }

  /** Vẽ chữ theo pixel CSS để nét. */
  drawPopups(c: Ctx, dt: number, toX: (x: number) => number, toY: (y: number) => number, scale: number): void {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    for (const p of this.popups) {
      if (p.life <= 0) continue;
      p.life -= dt;
      const t = 1 - Math.max(0, p.life) / p.max;
      const size = Math.max(11, scale * (p.big ? 0.36 : 0.27)) * (t < 0.15 ? 0.7 + t * 2 : 1);
      const x = toX(p.x);
      const y = toY(p.y) - t * scale * 0.55;
      c.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      c.font = `900 ${size}px ${FONT}`;
      const width = c.measureText(p.text).width;
      const tx = p.icon ? x - size * 0.45 : x;
      c.strokeStyle = INK;
      c.lineWidth = Math.max(3, size * 0.24);
      c.strokeText(p.text, tx, y);
      c.fillStyle = p.color;
      c.fillText(p.text, tx, y);
      if (p.icon) c.drawImage(iconSprite(p.icon, Math.round(size * 3)), tx + width / 2, y - size * 0.62, size * 1.2, size * 1.2);
    }
    c.globalAlpha = 1;
  }
}

export const rarityColor = (r: UnitRarity): string => RARITY[r].main;
