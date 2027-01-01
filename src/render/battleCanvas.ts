// Diorama Canvas 2D. Chỉ ĐỌC SimState / SimEvent, không bao giờ sửa trạng thái trận.
import { canMerge } from '../game/actions.ts';
import { CELL_COUNT, COLS, LANE, LANE_LENGTH, ROWS, cellPosition, pathPoint } from '../game/path.ts';
import { getUnit } from '../game/units.ts';
import { getEnemy, getWave } from '../game/waves.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import type { Enemy, Projectile, Side, SimEvent, SimState, UnitDef } from '../game/types.ts';
import { buildBackground, type View } from './background.ts';
import { star, type Ctx } from './draw.ts';
import { Effects } from './effects.ts';
import { DIRECTED, fxStyle, paintParticle, type FxStyle } from './skins.ts';
import { FONT, GOLD, INK, RARITY, stageTheme } from './palette.ts';
import { SPRITE_GROUND, SPRITE_SPAN, clearSpriteCache, drawContactShadow, enemySprite, frameAt, unitSprite } from './unitArt.ts';

export interface RenderUi {
  selected: number | null;
  drag: { from: number; x: number; y: number; over: number | null } | null;
}

/** Khung nhìn theo đơn vị ô: x từ -1 đến 7, y từ -0.62 đến 9.66. */
const WORLD = { x: -1.02, y: -0.55, w: 8.04, h: 10.15 };
/** Bù khung sprite rộng hơn để nhân vật giữ nguyên cỡ trên sân. */
const FIT = SPRITE_SPAN / 112;
const ENEMY_SIZE = { normal: 0.7, elite: 0.82, miniboss: 0.93, boss: 1.34 } as const;
const SPRITE_SCALE = { single: 1.04, pair: 0.82, trio: 0.72, mythic: 1.22 };
const SIDES: readonly Side[] = ['ally', 'player'];
const SHOT_COLOR: Record<string, string> = {
  pebble_sling: '#8d97a1', tin_halberd: '#e3edf5', copper_digger: '#ffc93c', chime_scout: '#d9f2ff',
  frost_prism: '#7fe6ff', bolt_gear: '#ffe14a', mortar_pigeon: '#4d5866', banner_drummer: '#ff8a5c',
  obsidian_hammer: '#c27bff', sun_dialer: '#ffd45a', ember_piper: '#ff8a1f', chronos_owl: '#ffe08a',
  magma_anvil: '#ff6a1f', silver_gambit: '#f4fbff', myth_tempest_rook: '#a8d8ff', myth_glacier_king: '#bff3ff',
  myth_solar_alchemist: '#fff1a8', myth_dice_sovereign: '#ff5a66',
};

interface CellAnim {
  /** Thời điểm bắt đầu rơi bật nảy. */
  drop: number;
  /** Lần ra đòn gần nhất. */
  shot: number;
  /** Trượt từ ô khác về (đổi chỗ). */
  slide: { dx: number; dy: number; start: number } | null;
}

const freshAnim = (): CellAnim => ({ drop: -9, shot: -9, slide: null });

export class BattleRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: Ctx;
  private view: View = { width: 1, height: 1, dpr: 1, scale: 1, ox: 0, oy: 0 };
  private background: HTMLCanvasElement | null = null;
  private backgroundKey = '';
  private effects = new Effects();
  private anims: Record<Side, CellAnim[]> = { ally: [], player: [] };
  private seenShots = new WeakSet<Projectile>();
  private liveShots: Projectile[] = [];
  private enemyMemo = new Map<number, { x: number; y: number; stunned: boolean; coins: number }>();
  private emote: { text: string; start: number; order: boolean } | null = null;
  private banner: { text: string; start: number } | null = null;
  private shakeUntil = 0;
  private hitStopUntil = 0;
  private last = 0;
  private texts = new Map<string, HTMLCanvasElement>();
  /** Skin của Bạn; Đồng Đội luôn dùng bộ mặc định. */
  private skins: { dice: string; board: string; fx: string; mythic: Record<string, string> } = { dice: 'dice_ivory', board: 'board_sandstone', fx: 'fx_classic', mythic: {} };

  setSkins(skins: { dice: string; board: string; fx: string; mythic: Record<string, string> }): void {
    this.skins = { dice: skins.dice, board: skins.board, fx: skins.fx, mythic: skins.mythic };
    this.background = null;
  }

  private fx(side: Side): FxStyle {
    return fxStyle(side === 'player' ? this.skins.fx : 'fx_classic');
  }

  /** Nổ hạt theo skin hiệu ứng: skin thường giữ màu bậc hiếm và thêm lớp hạt riêng. */
  private spray(side: Side, x: number, y: number, color: string, count: number, speed: number): void {
    const style = this.fx(side);
    if (style.color === null) this.effects.burst(x, y, color, count, speed);
    else {
      this.effects.burst(x, y, style.color, count, speed, 0.1, 2, style.shape);
      this.effects.burst(x, y, style.accent, Math.ceil(count / 2), speed * 0.7, 0.07, 1, style.shape);
    }
  }

  setReducedMotion(reducedMotion: boolean): void {
    this.effects.reduced = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  constructor(canvas: HTMLCanvasElement, reducedMotion = false) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.setReducedMotion(reducedMotion);
    this.reset();
  }

  reset(): void {
    this.anims = { ally: Array.from({ length: CELL_COUNT }, freshAnim), player: Array.from({ length: CELL_COUNT }, freshAnim) };
    this.effects.clear();
    this.enemyMemo.clear();
    this.liveShots = [];
    this.emote = null;
    this.banner = null;
  }

  resize(width: number, height: number, dpr: number): void {
    if (width < 2 || height < 2) return;
    const ratio = Math.min(2.5, Math.max(1, dpr || 1));
    const scale = Math.min(width / WORLD.w, height / WORLD.h);
    this.view = {
      width, height, dpr: ratio, scale,
      ox: (width - WORLD.w * scale) / 2 - WORLD.x * scale,
      oy: (height - WORLD.h * scale) / 2 - WORLD.y * scale,
    };
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.background = null;
    this.texts.clear();
    clearSpriteCache();
  }

  /** Đổi tọa độ sân sang pixel CSS trong canvas. */
  toScreen(x: number, y: number): { x: number; y: number } {
    return { x: this.view.ox + x * this.view.scale, y: this.view.oy + y * this.view.scale };
  }

  /** Ô của BẠN tại điểm pixel CSS; bàn của AI không bao giờ được trả về. */
  hitCell(px: number, py: number): number | null {
    const x = (px - this.view.ox) / this.view.scale;
    const y = (py - this.view.oy) / this.view.scale - 6;
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return null;
    return Math.floor(y) * COLS + Math.floor(x);
  }

  isHitStopped(): boolean {
    return performance.now() / 1000 < this.hitStopUntil;
  }

  // ------------------------------------------------------------ Sự kiện

  consume(events: readonly SimEvent[], state: SimState): void {
    const now = performance.now() / 1000;
    const fx = this.effects;
    for (const e of events) {
      switch (e.type) {
        case 'summon': {
          const p = cellPosition(e.side, e.cell);
          this.anim(e.side, e.cell).drop = now;
          const color = RARITY[getUnit(e.unitId).rarity].main;
          fx.add({ kind: 'ring', x: p.x, y: p.y, start: now, dur: 0.4, color, radius: 0.62 });
          const skin = this.fx(e.side);
          if (skin.color) fx.add({ kind: 'ring', x: p.x, y: p.y, start: now + 0.08, dur: 0.5, color: skin.color, radius: 0.95 });
          if (e.side === 'player') this.spray(e.side, p.x, p.y, color, 10, 1.8);
          break;
        }
        case 'merge': {
          const p = cellPosition(e.side, e.cell);
          const rarity = RARITY[getUnit(e.unitId).rarity];
          fx.add({ kind: 'absorb', x: p.x, y: p.y, start: now, dur: 0.32, unitId: this.look(e.side, e.fromId) });
          fx.add({ kind: 'ring', x: p.x, y: p.y, start: now + 0.3, dur: 0.55, color: this.fx(e.side).color ?? rarity.main, radius: 1.15 });
          this.spray(e.side, p.x, p.y, rarity.glow, 22, 2.8);
          this.anim(e.side, e.cell).drop = now + 0.3;
          break;
        }
        case 'gamble_hit': {
          const p = cellPosition(e.side, e.cell);
          const skin = e.side === 'player' ? this.skins.dice : undefined;
          fx.add({ kind: 'die', x: p.x, y: p.y, start: now, dur: 0.75, face: 6, size: e.side === 'player' ? 0.95 : 0.7, hit: true, skin });
          fx.add({ kind: 'ring', x: p.x, y: p.y, start: now + 0.45, dur: 0.5, color: this.fx(e.side).color ?? GOLD, radius: 1.1 });
          this.spray(e.side, p.x, p.y, GOLD, 20, 3);
          this.anim(e.side, e.cell).drop = now + 0.5;
          if (e.side === 'player' && e.pity) fx.popup(p.x, p.y - 0.4, t('fx.pity'), GOLD, null, true);
          break;
        }
        case 'gamble_miss': {
          if (e.side !== 'player') break;
          fx.add({ kind: 'die', x: 3, y: 7.4, start: now, dur: 0.75, face: 1, size: 0.95, hit: false, skin: this.skins.dice });
          fx.burst(3, 7.4, 'rgba(150,145,150,0.85)', 16, 1.4, 0.16, -0.6);
          if (e.coins) fx.popup(3, 7, `+${e.coins}`, '#ffe07a', 'coin', true);
          else fx.popup(3, 7, t('fx.miss'), '#e8eef3', null, true);
          break;
        }
        case 'forge_mythic': {
          const p = cellPosition(e.side, e.cell);
          fx.add({ kind: 'pillar', x: p.x, y: p.y, start: now, dur: 0.9 });
          fx.add({ kind: 'ring', x: p.x, y: p.y, start: now + 0.12, dur: 0.7, color: '#ffd76a', radius: 2 });
          fx.add({ kind: 'ring', x: p.x, y: p.y, start: now + 0.24, dur: 0.7, color: RARITY.mythic.main, radius: 1.4 });
          fx.burst(p.x, p.y, '#ffe9a0', 44, 4);
          this.anim(e.side, e.cell).drop = now + 0.16;
          if (e.side === 'player') {
            this.banner = { text: t('fx.mythic'), start: now };
            if (!fx.reduced) {
              this.shakeUntil = now + 0.35;
              this.hitStopUntil = now + 0.13;
            }
          }
          break;
        }
        case 'dice_roll': {
          const y = e.side === 'player' ? 6.3 : 2.7;
          const face = e.outcome === 'nuke' ? 6 : e.outcome === 'haste' ? 4 : 5;
          const label = t(`fx.${e.outcome}`);
          fx.add({ kind: 'die', x: 3, y, start: now, dur: 1.3, face, size: 1.5, hit: true, skin: e.side === 'player' ? this.skins.dice : undefined });
          fx.add({ kind: 'ring', x: 3, y, start: now + 0.75, dur: 0.6, color: RARITY.mythic.main, radius: 3.4 });
          fx.popup(3, y - 0.7, label, '#ffe07a', null, true);
          break;
        }
        case 'boss_spawn':
          this.banner = { text: `${e.mini ? 'MINI-BOSS' : 'BOSS'} · ${t(`enemy.${e.enemyId}` as MessageKey)}`, start: now };
          break;
        case 'boss_clear': {
          this.banner = { text: t('fx.bossDown'), start: now };
          for (let i = 0; i < 10; i++) {
            fx.add({ kind: 'flyer', x: 3 + (Math.random() - 0.5) * 2, y: 4.5, tx: i % 2 ? 5.6 : 4.2, ty: -0.6, start: now + i * 0.06, dur: 0.75, icon: i % 2 ? 'stone' : 'coin' });
          }
          fx.popup(3, 5.4, `+${e.mini ? 2 : 3}`, '#bfefff', 'stone', true);
          break;
        }
        case 'bounty_complete':
          if (e.side === 'player') fx.popup(3, 9, t('fx.bounty'), '#8dffcf', null, true);
          break;
        case 'upgrade': {
          if (e.side !== 'player') break;
          state.sides.player.board.forEach((cell, i) => {
            if (!cell.unitId) return;
            const rarity = getUnit(cell.unitId).rarity;
            const track = rarity === 'common' || rarity === 'rare' ? 'common_rare' : rarity === 'epic' ? 'epic' : 'legendary_mythic';
            if (track !== e.track) return;
            const p = cellPosition('player', i);
            fx.burst(p.x, p.y, '#8dffcf', 6, 1.4, 0.07, -1);
          });
          break;
        }
        case 'move': {
          const from = cellPosition(e.side, e.from);
          const to = cellPosition(e.side, e.to);
          this.anim(e.side, e.to).slide = { dx: from.x - to.x, dy: from.y - to.y, start: now };
          this.anim(e.side, e.from).slide = { dx: to.x - from.x, dy: to.y - from.y, start: now };
          break;
        }
        case 'ai_emote': {
          const order = e.emote === 'save_up' || e.emote === 'all_out';
          // Câu đáp lệnh của người chơi không bị emote khoe vận che mất.
          if (!order && this.emote?.order && now - this.emote.start < 1.8) break;
          this.emote = { text: t(`emote.${e.emote}`), start: now, order };
          break;
        }
        case 'revive':
          this.enemyMemo.clear();
          fx.add({ kind: 'ring', x: 3, y: 4.5, start: now, dur: 0.9, color: '#9defff', radius: 5 });
          this.banner = { text: t('fx.revive'), start: now };
          break;
        default:
          break;
      }
    }
  }

  /** Bán quân: sự kiện `sell` không mang ô nên UI báo trực tiếp. */
  fxSell(cell: number, coins: number, stones: number): void {
    const p = cellPosition('player', cell);
    this.effects.burst(p.x, p.y, coins ? GOLD : '#7fe6ff', 14, 2.2);
    this.effects.popup(p.x, p.y, `+${coins || stones}`, coins ? '#ffe07a' : '#bfefff', coins ? 'coin' : 'stone', true);
  }

  /** Id hình của quân: Bạn dùng biến thể Thần Thoại đang mặc, Đồng Đội dùng mặc định. */
  private look(side: Side, unitId: string): string {
    return side === 'player' ? this.skins.mythic[unitId] ?? unitId : unitId;
  }

  private anim(side: Side, cell: number): CellAnim {
    return this.anims[side][cell] ?? freshAnim();
  }

  // ------------------------------------------------------------ Vẽ

  draw(state: SimState, ui: RenderUi): void {
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0, now - this.last));
    this.last = now;
    const c = this.ctx;
    const v = this.view;
    const theme = stageTheme(state.wave);

    const key = `${this.skins.board}|${theme.name}|${v.width}x${v.height}@${v.dpr}`;
    if (!this.background || key !== this.backgroundKey) {
      this.backgroundKey = key;
      this.background = buildBackground(v, theme, { player: t('fx.yourBoard') },
        { ally: 'board_sandstone', player: this.skins.board });
    }
    this.trackShots(state, now);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.drawImage(this.background, 0, 0);
    const shaking = now < this.shakeUntil ? (this.shakeUntil - now) * 14 : 0;
    const sx = shaking * Math.sin(now * 90);
    const sy = shaking * Math.cos(now * 70);
    c.setTransform(v.dpr, 0, 0, v.dpr, sx * v.dpr, sy * v.dpr);
    c.save();
    c.translate(v.ox, v.oy);
    c.scale(v.scale, v.scale);

    this.drawRoadLights(c, now);
    this.drawIsland(c, state);
    this.drawAuras(c, state, now);
    for (const side of SIDES) this.drawBoard(c, state, side, ui, now);
    this.drawEnemies(c, state, now);
    this.drawProjectiles(c, state);
    this.effects.draw(c, now, dt, v.scale * v.dpr);
    if (ui.drag) this.drawDrag(c, state, ui.drag);
    c.restore();

    this.effects.drawPopups(c, dt, (x) => v.ox + x * v.scale, (y) => v.oy + y * v.scale, v.scale);
    this.drawBanner(c, now);
    this.drawEmote(c, now);
    this.drawDanger(c, state, now);
  }

  /** Phát hiện đạn mới (quân ra đòn) và đạn vừa trúng (tia nổ, CRIT). */
  private trackShots(state: SimState, now: number): void {
    const alive = new Set(state.projectiles);
    for (const p of this.liveShots) {
      if (alive.has(p)) continue;
      const unit = getUnit(p.unitId);
      const radius = unit.attack.splash ?? 0;
      const color = SHOT_COLOR[p.unitId] ?? '#fff';
      if (radius >= 0.8) this.effects.add({ kind: 'ring', x: p.tx, y: p.ty, start: now, dur: 0.28, color, radius: Math.min(1.4, radius) * 0.7 });
      const style = this.fx(p.side);
      if (style.color === null) this.effects.burst(p.tx, p.ty, color, 3, 1.3, 0.06);
      else this.effects.burst(p.tx, p.ty, style.color, 4, 1.3, 0.085, 1.5, style.shape);
    }
    for (const p of state.projectiles) {
      if (this.seenShots.has(p)) continue;
      this.seenShots.add(p);
      const col = Math.floor(p.x);
      const row = p.side === 'player' ? Math.round(p.y - 6.5) : Math.round(2.5 - p.y);
      const index = row * COLS + col;
      if (index < 0 || index >= CELL_COUNT) continue;
      this.anim(p.side, index).shot = now;
      const unit = getUnit(p.unitId);
      if (unit.attack.critChance && this.isCrit(state, p, unit, index)) this.effects.popup(p.tx, p.ty, 'CRIT!', '#ff8f5a');
    }
    this.liveShots = [...state.projectiles];
  }

  private isCrit(state: SimState, p: Projectile, unit: UnitDef, index: number): boolean {
    const side = state.sides[p.side];
    const count = side.board[index]?.count ?? 1;
    const upgraded = 1 + side.upgrades.legendary_mythic * 0.25;
    return p.damage > unit.attack.damage * count * upgraded * 1.5;
  }

  private drawRoadLights(c: Ctx, now: number): void {
    const move = this.effects.reduced ? 0 : now * 0.7;
    for (let i = 0; i < 8; i++) {
      const head = move + (i * LANE_LENGTH) / 8;
      for (let k = 0; k < 3; k++) {
        const p = pathPoint(head - k * 0.16);
        c.globalAlpha = 0.75 - k * 0.24;
        c.fillStyle = '#c9fdff';
        c.beginPath();
        c.arc(p.x, p.y, 0.055 - k * 0.012, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  private drawIsland(c: Ctx, state: SimState): void {
    this.worldText(c, t(`stage.${getWave(state.wave).stage}` as MessageKey).toUpperCase(), 3, 4.34, 0.27, '#fff3d6');
    const sub = state.freezeTime > 0 ? t('fx.frozen') : state.spawnQueue.length ? t('fx.incoming', { n: state.spawnQueue.length }) : t('fx.hold');
    this.worldText(c, sub, 3, 4.7, 0.23, '#d6fff6');
  }

  /** Chữ viền được cache thành ảnh: strokeText mỗi khung là phần tốn nhất trên máy yếu. */
  private worldText(c: Ctx, text: string, x: number, y: number, size: number, color: string): void {
    const ratio = this.view.scale * this.view.dpr;
    const key = `${text}|${size}|${color}`;
    let sprite = this.texts.get(key);
    if (!sprite) {
      if (this.texts.size >= 64) this.texts.clear();
      const px = size * ratio;
      const font = `800 ${px}px ${FONT}`;
      sprite = document.createElement('canvas');
      let t = sprite.getContext('2d')!;
      t.font = font;
      sprite.width = Math.ceil(t.measureText(text).width + px * 0.6);
      sprite.height = Math.ceil(px * 1.7);
      t = sprite.getContext('2d')!;
      t.font = font;
      t.textAlign = 'center';
      t.textBaseline = 'middle';
      t.lineJoin = 'round';
      t.strokeStyle = '#0b1730';
      t.lineWidth = Math.max(2, px * 0.22);
      t.strokeText(text, sprite.width / 2, sprite.height / 2);
      t.fillStyle = color;
      t.fillText(text, sprite.width / 2, sprite.height / 2);
      this.texts.set(key, sprite);
    }
    const w = sprite.width / ratio;
    const h = sprite.height / ratio;
    c.drawImage(sprite, x - w / 2, y - h / 2, w, h);
  }

  private drawAuras(c: Ctx, state: SimState, now: number): void {
    for (const side of SIDES) {
      state.sides[side].board.forEach((cell, i) => {
        if (!cell.unitId || !getUnit(cell.unitId).auraHaste) return;
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const y0 = side === 'player' ? 6 + Math.max(0, row - 1) : 3 - Math.min(ROWS, row + 2);
        const rows = Math.min(ROWS - 1, row + 1) - Math.max(0, row - 1) + 1;
        const x0 = Math.max(0, col - 1);
        const cols = Math.min(COLS - 1, col + 1) - x0 + 1;
        const p = cellPosition(side, i);
        c.save();
        c.beginPath();
        c.roundRect(x0 + 0.03, y0 + 0.03, cols - 0.06, rows - 0.06, 0.2);
        c.fillStyle = 'rgba(255,196,90,0.13)';
        c.fill();
        c.clip();
        for (let k = 0; k < 2; k++) {
          const t = this.effects.reduced ? 0.5 : (now * 0.6 + k * 0.5) % 1;
          c.beginPath();
          c.arc(p.x, p.y, 0.3 + t * 1.3, 0, Math.PI * 2);
          c.strokeStyle = `rgba(255,214,120,${0.6 * (1 - t)})`;
          c.lineWidth = 0.06;
          c.stroke();
        }
        c.restore();
      });
    }
  }

  private drawBoard(c: Ctx, state: SimState, side: Side, ui: RenderUi, now: number): void {
    const sideState = state.sides[side];
    // Hàng xa người xem vẽ trước để quân hàng dưới đè đúng lớp.
    for (let n = 0; n < CELL_COUNT; n++) {
      const row = side === 'player' ? Math.floor(n / COLS) : ROWS - 1 - Math.floor(n / COLS);
      const i = row * COLS + (n % COLS);
      const cell = sideState.board[i]!;
      const p = cellPosition(side, i);
      const mine = side === 'player';
      const target = mine && ui.drag && ui.drag.over === i && ui.drag.from !== i;
      const selected = mine && ui.selected === i;
      if (cell.unitId) this.drawRarityBase(c, getUnit(cell.unitId), p.x, p.y, now);
      if (target || selected) {
        c.beginPath();
        c.roundRect(p.x - 0.49, p.y - 0.49, 0.98, 0.98, 0.18);
        c.fillStyle = target ? 'rgba(90,255,230,0.3)' : 'rgba(255,240,170,0.18)';
        c.fill();
        c.lineWidth = 0.075;
        c.strokeStyle = target ? '#5cffe2' : '#fff2a8';
        c.stroke();
      }
      if (!cell.unitId) continue;
      if (mine && ui.drag?.from === i) c.globalAlpha = 0.3;
      this.drawStack(c, side, i, cell.unitId, cell.count, p.x, p.y, now, sideState.hasteTime > 0);
      c.globalAlpha = 1;
      if (cell.count >= 3) this.drawStackBadge(c, p.x, p.y, now, mine && canMerge(cell));
    }
  }

  private drawRarityBase(c: Ctx, unit: UnitDef, x: number, y: number, now: number): void {
    const style = RARITY[unit.rarity];
    c.beginPath();
    c.roundRect(x - 0.43, y - 0.43, 0.86, 0.86, 0.14);
    c.globalAlpha = unit.rarity === 'common' ? 0.22 : 0.4;
    c.fillStyle = style.main;
    c.fill();
    c.globalAlpha = 1;
    c.lineWidth = 0.055;
    c.strokeStyle = style.main;
    c.stroke();
    c.beginPath();
    c.ellipse(x, y + 0.27, 0.37, 0.15, 0, 0, Math.PI * 2);
    c.fillStyle = style.glow;
    c.fill();
    c.lineWidth = 0.05;
    c.strokeStyle = style.deep;
    c.stroke();
    if (unit.rarity !== 'mythic') return;
    // Vòng xoay phát sáng dành riêng cho Thần Thoại.
    const spin = this.effects.reduced ? 0 : now * 1.4;
    for (let k = 0; k < 6; k++) {
      c.beginPath();
      c.arc(x, y, 0.53, spin + (k * Math.PI) / 3, spin + (k * Math.PI) / 3 + 0.6);
      c.strokeStyle = k % 2 ? '#ffd76a' : RARITY.mythic.main;
      c.lineWidth = 0.07;
      c.stroke();
    }
  }

  private drawStack(c: Ctx, side: Side, index: number, unitId: string, count: number, x: number, y: number, now: number, haste: boolean): void {
    const unit = getUnit(unitId);
    const anim = this.anim(side, index);
    if (anim.slide) {
      const t = (now - anim.slide.start) / 0.18;
      if (t >= 1) anim.slide = null;
      else {
        x += anim.slide.dx * (1 - t) * (1 - t);
        y += anim.slide.dy * (1 - t) * (1 - t);
      }
    }
    // Rơi xuống rồi bẹp - nảy.
    let lift = 0;
    let squashX = 1;
    let squashY = 1;
    const age = now - anim.drop;
    if (age < 0) return;
    if (age < 0.16) {
      lift = (1 - age / 0.16) ** 2 * 0.8;
      squashY = 1.12;
      squashX = 0.9;
    } else if (age < 0.48) {
      const k = (age - 0.16) / 0.32;
      const wobble = Math.cos(k * Math.PI * 2.5) * (1 - k) * 0.24;
      squashX = 1 + wobble;
      squashY = 1 - wobble;
    }
    const recoil = now - anim.shot < 0.16 ? Math.sin(((now - anim.shot) / 0.16) * Math.PI) : 0;
    const toward = side === 'player' ? -1 : 1;

    const mythic = unit.rarity === 'mythic';
    const spots: [number, number, number][] = mythic
      ? [[0, -0.07, SPRITE_SCALE.mythic]]
      : count >= 3
        ? [[0, -0.2, SPRITE_SCALE.trio], [-0.21, 0.07, SPRITE_SCALE.trio], [0.21, 0.07, SPRITE_SCALE.trio]]
        : count === 2
          ? [[-0.19, -0.02, SPRITE_SCALE.pair], [0.19, 0.02, SPRITE_SCALE.pair]]
          : [[0, -0.07, SPRITE_SCALE.single]];
    const art = this.look(side, unitId);
    const px = Math.round(this.view.scale * this.view.dpr * (mythic ? 1.5 : 1.28));
    spots.forEach(([dx, dy, size], k) => {
      const phase = index * 0.7 + k * 1.9 + (side === 'ally' ? 2 : 0);
      const bob = this.effects.reduced ? 0 : Math.sin(now * (haste ? 7 : 3) + phase) * (unitId === 'myth_dice_sovereign' || unitId === 'frost_prism' ? 0.055 : 0.012);
      const cx = x + dx;
      const foot = y + dy + size * 0.33;
      c.save();
      c.translate(cx, foot);
      c.scale(size / 112, size / 112);
      drawContactShadow(c, mythic ? 34 : 29, 0, 0);
      c.restore();
      // Thở, chớp mắt, đung đưa: lấy khung hình đã cache theo pha riêng của từng quân.
      const pose = this.effects.reduced ? { frame: -1, blink: false } : frameAt(haste ? now * 1.6 : now, phase);
      const sprite = unitSprite(art, px, pose.frame, pose.blink);
      const drawn = size * FIT;
      c.save();
      c.translate(cx, foot - lift + bob + recoil * 0.07 * toward);
      c.scale(squashX * (1 + recoil * 0.07), squashY * (1 + recoil * 0.07));
      c.drawImage(sprite, -drawn / 2, -drawn * SPRITE_GROUND, drawn, drawn);
      c.restore();
    });
    this.drawUnitFx(c, unitId, x, y - 0.07, now);
  }

  /** Phụ kiện động: sét, băng, nhật thực... */
  private drawUnitFx(c: Ctx, unitId: string, x: number, y: number, now: number): void {
    const t = this.effects.reduced ? 0 : now;
    const dot = (dx: number, dy: number, r: number, color: string) => {
      c.beginPath();
      c.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 0.022;
      c.strokeStyle = INK;
      c.stroke();
    };
    if (unitId === 'sun_dialer') {
      dot(Math.cos(t * 2.4) * 0.42, Math.sin(t * 2.4) * 0.18, 0.065, '#ffe14a');
    } else if (unitId === 'myth_tempest_rook') {
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2 + t * 2;
        const r = 0.46 + (i % 2 ? 0.06 : -0.02);
        c[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * r, y + 0.2 + Math.sin(a) * r * 0.42);
      }
      c.strokeStyle = '#bfe8ff';
      c.lineWidth = 0.04;
      c.stroke();
    } else if (unitId === 'myth_glacier_king') {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.1 + (i * Math.PI) / 2;
        dot(Math.cos(a) * 0.48, Math.sin(a) * 0.3 - 0.05, 0.045, '#d8faff');
      }
    } else if (unitId === 'myth_solar_alchemist') {
      for (let i = 0; i < 3; i++) {
        const a = -t * 1.8 + (i * Math.PI * 2) / 3;
        dot(Math.cos(a) * 0.46, Math.sin(a) * 0.4 - 0.12, 0.05, '#ffd45a');
      }
    } else if (unitId === 'myth_dice_sovereign') {
      for (let i = 0; i < 3; i++) {
        const a = t * 1.6 + (i * Math.PI * 2) / 3;
        star(c, x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.22 + 0.06, 0.09, 0.035, 4, '#ffd76a', 0.018);
      }
    }
  }

  private drawStackBadge(c: Ctx, x: number, y: number, now: number, mergeable: boolean): void {
    const pulse = this.effects.reduced ? 0 : (now * 1.1) % 1;
    if (mergeable) {
      c.beginPath();
      c.roundRect(x - 0.46 - pulse * 0.06, y - 0.46 - pulse * 0.06, 0.92 + pulse * 0.12, 0.92 + pulse * 0.12, 0.18);
      c.strokeStyle = `rgba(255,226,90,${0.95 - pulse * 0.75})`;
      c.lineWidth = 0.07;
      c.stroke();
    }
    const bx = x + 0.32;
    const by = y - 0.32;
    c.beginPath();
    c.arc(bx, by, 0.21 + (mergeable ? Math.sin(now * 6) * 0.015 : 0), 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,220,80,0.4)';
    c.fill();
    c.beginPath();
    c.arc(bx, by, 0.165, 0, Math.PI * 2);
    c.fillStyle = GOLD;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 0.035;
    c.stroke();
    this.worldText(c, '3', bx, by + 0.01, 0.25, '#fff');
  }

  private drawEnemies(c: Ctx, state: SimState, now: number): void {
    const frozen = state.freezeTime > 0;
    const seen = new Set<number>();
    // Nội suy phần thời gian lẻ chưa mô phỏng để chuyển động mượt 60 FPS.
    const lead = state.paused || state.status !== 'playing' ? 0 : state.accumulator;
    const placed: { e: Enemy; x: number; y: number }[] = state.enemies.map((e) => {
      const slow = e.slowTime > 0 ? Math.min(0.75, e.slow) : 0;
      const dist = frozen || e.stunTime > 0 ? e.dist : e.dist + e.speed * (1 - slow) * lead;
      const p = pathPoint(dist);
      // Lệch nhẹ trong lòng đường để đàn quái không chồng khít nhau.
      const spread = e.kind === 'normal' ? (((e.uid * 37) % 11) / 10 - 0.5) * 0.26 : 0;
      const horizontal = Math.abs(p.y - LANE.top) < 0.01 || Math.abs(p.y - LANE.bottom) < 0.01;
      return { e, x: p.x + (horizontal ? 0 : spread), y: p.y + (horizontal ? spread : 0) };
    });
    placed.sort((a, b) => a.y - b.y);

    for (const { e, x, y } of placed) {
      seen.add(e.uid);
      const memo = this.enemyMemo.get(e.uid);
      const stunned = e.stunTime > 0;
      if (stunned && !memo?.stunned && e.kind !== 'normal') this.effects.popup(x, y - 0.4, 'STUN', '#fff2a8');
      if (memo) Object.assign(memo, { x, y, stunned });
      else this.enemyMemo.set(e.uid, { x, y, stunned, coins: getEnemy(e.defId).coinReward });

      const size = ENEMY_SIZE[e.kind];
      const slowed = frozen || e.slowTime > 0;
      const leader = e.kind === 'boss' || e.kind === 'miniboss';
      const footY = y + size * 0.26;
      c.fillStyle = 'rgba(25,10,5,0.38)';
      c.beginPath();
      c.ellipse(x, footY, size * 0.32, size * 0.1, 0, 0, Math.PI * 2);
      c.fill();
      if (e.kind === 'boss') {
        const pulse = this.effects.reduced ? 0.5 : (now * 1.4) % 1;
        c.beginPath();
        c.ellipse(x, footY, size * (0.4 + pulse * 0.3), size * (0.18 + pulse * 0.14), 0, 0, Math.PI * 2);
        c.strokeStyle = `rgba(255,60,50,${1 - pulse})`;
        c.lineWidth = 0.08;
        c.stroke();
      }
      if (slowed) {
        c.beginPath();
        c.ellipse(x, footY, size * 0.42, size * 0.16, 0, 0, Math.PI * 2);
        c.fillStyle = 'rgba(140,230,255,0.5)';
        c.fill();
        c.strokeStyle = '#e4fbff';
        c.lineWidth = 0.035;
        c.stroke();
      }
      const hop = this.effects.reduced || stunned || frozen ? 0 : Math.abs(Math.sin(now * e.speed * 8 + e.uid)) * 0.06;
      const drawn = size * FIT;
      const px = Math.round(this.view.scale * this.view.dpr * drawn);
      const pose = this.effects.reduced || stunned || frozen ? { frame: -1, blink: false } : frameAt(now * (1 + e.speed), e.uid);
      c.drawImage(enemySprite(e.defId, e.kind, px, pose.frame, pose.blink), x - drawn / 2, footY - drawn * SPRITE_GROUND - hop, drawn, drawn);

      if (e.dotTime > 0) {
        for (let k = 0; k < 2; k++) {
          const fx = x + (k ? 0.12 : -0.13);
          const flick = Math.sin(now * 18 + k * 2 + e.uid) * 0.03;
          c.beginPath();
          c.moveTo(fx - 0.07, y + 0.05);
          c.quadraticCurveTo(fx - 0.06, y - 0.08, fx + flick, y - 0.19);
          c.quadraticCurveTo(fx + 0.08, y - 0.07, fx + 0.07, y + 0.05);
          c.fillStyle = k ? '#ffb22e' : '#ff7a1a';
          c.fill();
        }
      }
      if (stunned) {
        for (let k = 0; k < 3; k++) {
          const a = now * 5 + (k * Math.PI * 2) / 3;
          star(c, x + Math.cos(a) * size * 0.34, y - size * 0.52 + Math.sin(a) * 0.08, 0.09, 0.04, 5, '#ffe14a', 0.018);
        }
      }
      const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
      if (leader || e.kind === 'elite' || ratio < 0.999) {
        const w = size * (leader ? 0.9 : 0.62);
        const h = leader ? 0.11 : 0.065;
        const top = y - size * 0.62 - hop;
        c.fillStyle = INK;
        c.fillRect(x - w / 2 - 0.025, top - 0.025, w + 0.05, h + 0.05);
        c.fillStyle = leader ? '#ff4b4b' : '#6ee06a';
        c.fillRect(x - w / 2, top, w * ratio, h);
      }
    }

    // Quái biến mất = bị hạ: nổ vụn, Xu nổi.
    for (const [uid, memo] of this.enemyMemo) {
      if (seen.has(uid)) continue;
      this.enemyMemo.delete(uid);
      this.effects.burst(memo.x, memo.y, '#5a3550', 7, 1.8);
      if (memo.coins > 1 || uid % 3 === 0) this.effects.popup(memo.x, memo.y, `+${memo.coins}`, '#ffe07a');
    }
  }

  private drawProjectiles(c: Ctx, state: SimState): void {
    const lead = state.paused || state.status !== 'playing' ? 0 : state.accumulator;
    for (const p of state.projectiles) {
      const t = Math.min(1, (p.time + lead) / p.duration);
      const style = this.fx(p.side);
      const color = style.color ?? SHOT_COLOR[p.unitId] ?? '#fff';
      const arc = p.unitId === 'mortar_pigeon' || p.unitId === 'pebble_sling' ? Math.sin(t * Math.PI) * 0.6 : 0;
      const x = p.x + (p.tx - p.x) * t;
      const y = p.y + (p.ty - p.y) * t - arc;
      const back = Math.max(0, t - 0.22);
      c.beginPath();
      c.moveTo(p.x + (p.tx - p.x) * back, p.y + (p.ty - p.y) * back - (arc ? Math.sin(back * Math.PI) * 0.6 : 0));
      c.lineTo(x, y);
      c.strokeStyle = color;
      c.globalAlpha = style.color ? 0.8 : 0.65;
      c.lineWidth = style.shape === 'comet' ? 0.13 : 0.07;
      c.lineCap = 'round';
      c.stroke();
      c.globalAlpha = 1;
      c.beginPath();
      const heavy = p.unitId.startsWith('myth') || p.unitId === 'mortar_pigeon';
      if (style.shape !== 'square') {
        const angle = Math.atan2(p.ty - p.y, p.tx - p.x) + (DIRECTED.includes(style.shape) ? 0 : t * 9);
        // Vệt hạt đuổi theo đầu đạn.
        for (let k = 1; k <= 2; k++) {
          const tail = Math.max(0, t - k * 0.09);
          paintParticle(c, style.shape, p.x + (p.tx - p.x) * tail, p.y + (p.ty - p.y) * tail - (arc ? Math.sin(tail * Math.PI) * 0.6 : 0), 0.085 - k * 0.022, style.accent, angle);
        }
        paintParticle(c, style.shape, x, y, heavy ? 0.16 : 0.12, color, angle);
        continue;
      }
      c.arc(x, y, heavy ? 0.13 : 0.085, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 0.028;
      c.strokeStyle = INK;
      c.stroke();
    }
  }

  private drawDrag(c: Ctx, state: SimState, drag: NonNullable<RenderUi['drag']>): void {
    const cell = state.sides.player.board[drag.from];
    if (!cell?.unitId) return;
    const x = (drag.x - this.view.ox) / this.view.scale;
    const y = (drag.y - this.view.oy) / this.view.scale;
    c.fillStyle = 'rgba(15,20,25,0.3)';
    c.beginPath();
    c.ellipse(x, y + 0.34, 0.34, 0.11, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 0.92;
    c.drawImage(unitSprite(this.look('player', cell.unitId), Math.round(this.view.scale * this.view.dpr * 1.55)), x - 0.75, y - 1.1, 1.5, 1.5);
    c.globalAlpha = 1;
  }

  private drawBanner(c: Ctx, now: number): void {
    if (!this.banner) return;
    const t = now - this.banner.start;
    if (t > 1.9) {
      this.banner = null;
      return;
    }
    const v = this.view;
    const size = Math.max(13, v.scale * 0.38);
    const pop = t < 0.18 ? 0.6 + (t / 0.18) * 0.4 : 1;
    c.save();
    c.translate(v.ox + 3 * v.scale, v.oy + 4.5 * v.scale);
    c.scale(pop, pop);
    c.globalAlpha = t > 1.6 ? (1.9 - t) / 0.3 : 1;
    c.font = `900 ${size}px ${FONT}`;
    const width = Math.min(v.scale * 7.4, c.measureText(this.banner.text).width + size * 1.8);
    c.beginPath();
    c.roundRect(-width / 2, -size, width, size * 2, size * 0.5);
    const g = c.createLinearGradient(0, -size, 0, size);
    g.addColorStop(0, '#a8392f');
    g.addColorStop(1, '#561a33');
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = '#ffd76a';
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = '#fff6e2';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(this.banner.text, 0, 1, width - size);
    c.restore();
    c.globalAlpha = 1;
  }

  /** Bong bóng thoại của Đồng Đội, nằm cạnh nhãn trên bàn AI nên không che bàn cờ. */
  private drawEmote(c: Ctx, now: number): void {
    if (!this.emote) return;
    const t = now - this.emote.start;
    if (t > 2.5) {
      this.emote = null;
      return;
    }
    const v = this.view;
    const size = Math.max(10, v.scale * 0.25);
    c.font = `800 ${size}px ${FONT}`;
    const width = c.measureText(this.emote.text).width + size * 1.4;
    const right = v.ox + 6.9 * v.scale;
    const y = v.oy - 0.34 * v.scale;
    const x = right - width;
    c.globalAlpha = t > 2.2 ? (2.5 - t) / 0.3 : Math.min(1, t * 8);
    c.beginPath();
    c.roundRect(x, y - size * 0.85, width, size * 1.7, size * 0.8);
    c.moveTo(x + 2, y - size * 0.25);
    c.lineTo(x - size * 0.6, y);
    c.lineTo(x + 2, y + size * 0.25);
    c.fillStyle = '#10213d';
    c.fill();
    c.strokeStyle = '#e5be63';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = '#f8f4eb';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(this.emote.text, x + width / 2, y + 0.5);
    c.globalAlpha = 1;
  }

  /** Viền đỏ thở khi quái áp sát trần. */
  private drawDanger(c: Ctx, state: SimState, now: number): void {
    const alive = state.enemies.length;
    if (alive < 75 || state.status !== 'playing') return;
    const critical = alive >= 90;
    const breathe = this.effects.reduced ? 0.7 : 0.5 + 0.5 * Math.sin(now * (critical ? 8 : 3.5));
    const v = this.view;
    const depth = critical ? 34 : 22;
    const alpha = (critical ? 0.75 : 0.45) * (0.4 + 0.6 * breathe);
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [
      [0, 0, depth, 0, 0, 0, depth, v.height], [v.width, 0, v.width - depth, 0, v.width - depth, 0, depth, v.height],
      [0, 0, 0, depth, 0, 0, v.width, depth], [0, v.height, 0, v.height - depth, 0, v.height - depth, v.width, depth],
    ] as const) {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(225,30,30,${alpha})`);
      g.addColorStop(1, 'rgba(225,30,30,0)');
      c.fillStyle = g;
      c.fillRect(rx, ry, rw, rh);
    }
  }
}
