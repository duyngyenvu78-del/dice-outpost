// Chiến đấu: nhắm mục tiêu, đạn bay, sát thương, hiệu ứng, phần thưởng hạ quái.
import { cellPosition, CELL_COUNT, COLS, pathPoint } from './path.ts';
import { nextFloat } from './rng.ts';
import { getEnemy } from './waves.ts';
import { getUnit } from './units.ts';
import { UPGRADES, trackOf } from './actions.ts';
import { cardMultiplier } from './meta.ts';
import { BELL_LAST_WAVE, relicValue } from './relics.ts';
import { EVENT_RULES } from './events.ts';
import type { BoardCell, Enemy, Projectile, Side, SideState, SimState, UnitDef } from './types.ts';

export const MAX_PROJECTILES = 160;
const SIDES: readonly Side[] = ['player', 'ally'];

export function finite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function damageMultiplier(side: SideState, unit: UnitDef): number {
  const track = trackOf(unit.rarity);
  const card = side.cardLevels ? cardMultiplier(unit.id, side.cardLevels[unit.id]) : 1;
  return (1 + side.upgrades[track] * UPGRADES[track].bonus) * card;
}

export function addCoins(side: SideState, amount: number): void {
  side.coinFraction += Math.max(0, finite(amount));
  const whole = Math.floor(side.coinFraction);
  side.coins += whole;
  side.coinFraction -= whole;
}

function onDeath(state: SimState, enemy: Enemy, killerSide: Side, killer: UnitDef | null): void {
  enemy.dead = true;
  const def = getEnemy(enemy.defId);
  for (const id of SIDES) state.sides[id].coins += def.coinReward;
  if (enemy.kind !== 'normal' && killer?.eliteStoneBonus) state.sides[killerSide].stones += killer.eliteStoneBonus;
  if (enemy.kind === 'miniboss' || enemy.kind === 'boss') {
    const mini = enemy.kind === 'miniboss';
    for (const id of SIDES) state.sides[id].stones += mini ? 2 : 3;
    state.events.push({ type: 'boss_clear', wave: enemy.wave, enemyId: enemy.defId, mini });
    state.events.push({ type: 'ai_emote', emote: 'boss_down' });
    if (!mini && state.boss?.uid === enemy.uid) state.boss = null;
  }
}

function hurt(state: SimState, enemy: Enemy, raw: number, side: Side, killer: UnitDef | null, ignoreArmor = false): void {
  if (enemy.dead) return;
  const armor = ignoreArmor || enemy.armorBreakTime > 0 ? 0 : enemy.armor;
  const vulnerable = enemy.vulnerableTime > 0 ? enemy.vulnerable : 0;
  const amount = Math.max(0, finite(raw * (1 - armor) * (1 + vulnerable)));
  enemy.hp -= amount;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    onDeath(state, enemy, side, killer);
  }
}

function isLeader(enemy: Enemy): boolean {
  return enemy.kind === 'boss' || enemy.kind === 'miniboss';
}

function applyHit(state: SimState, enemy: Enemy, unit: UnitDef, damage: number, side: Side, upgradeMul: number, count: number): void {
  if (enemy.dead) return;
  const a = unit.attack;
  let amount = damage;
  if (a.bonusVsControlled && (enemy.slowTime > 0 || enemy.stunTime > 0)) amount *= 1 + a.bonusVsControlled;
  if (a.bonusVsBoss && isLeader(enemy)) amount *= 1 + a.bonusVsBoss;
  if (a.armorBreak) enemy.armorBreakTime = 3;
  hurt(state, enemy, amount, side, unit, a.ignoreArmor);
  if (enemy.dead) return;

  // Boss chịu khống chế yếu hơn.
  const resist = enemy.kind === 'boss' ? 0.4 : 1;
  if (a.vulnerable) {
    enemy.vulnerable = Math.max(enemy.vulnerable, a.vulnerable);
    enemy.vulnerableTime = 3;
  }
  if (a.slow) {
    enemy.slow = Math.max(enemy.slowTime > 0 ? enemy.slow : 0, a.slow * resist);
    enemy.slowTime = Math.max(enemy.slowTime, a.slowDuration ?? 1.5);
  }
  if (a.stunChance && nextFloat(state) < a.stunChance) {
    enemy.stunTime = Math.max(enemy.stunTime, (a.stunDuration ?? 0.9) * resist);
  }
  if (a.dotDps) {
    const dps = a.dotDps * upgradeMul * Math.sqrt(count);
    if (dps >= enemy.dotDps || enemy.dotTime <= 0) {
      enemy.dotDps = dps;
      enemy.dotSide = side;
    }
    enemy.dotTime = a.dotDuration ?? 3;
  }
  if (a.knockback && !isLeader(enemy)) enemy.dist = Math.max(0, enemy.dist - a.knockback);
}

function nearest(enemies: readonly Enemy[], x: number, y: number, radius: number, skip: Set<number>): Enemy | null {
  let best: Enemy | null = null;
  let bestD = radius * radius;
  for (const e of enemies) {
    if (e.dead || skip.has(e.uid)) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d <= bestD) { best = e; bestD = d; }
  }
  return best;
}

function impact(state: SimState, p: Projectile, count: number): void {
  const unit = getUnit(p.unitId);
  const a = unit.attack;
  const side = state.sides[p.side];
  const mul = damageMultiplier(side, unit);
  let target = state.enemies.find((e) => e.uid === p.targetUid && !e.dead) ?? null;
  const cx = target ? target.x : p.tx;
  const cy = target ? target.y : p.ty;
  if (!target) target = nearest(state.enemies, cx, cy, Math.max(1.2, a.splash ?? 0), new Set());
  if (!target) return;

  const done = new Set<number>([target.uid]);
  applyHit(state, target, unit, p.damage, p.side, mul, count);

  if (a.splash) {
    const r2 = a.splash * a.splash;
    for (const e of state.enemies) {
      if (e.dead || done.has(e.uid) || (e.x - cx) ** 2 + (e.y - cy) ** 2 > r2) continue;
      done.add(e.uid);
      applyHit(state, e, unit, p.damage * 0.7, p.side, mul, count);
    }
  }
  if (a.chain) {
    let fromX = cx;
    let fromY = cy;
    for (let i = 1; i < a.chain; i++) {
      const next = nearest(state.enemies, fromX, fromY, 2, done);
      if (!next) break;
      done.add(next.uid);
      fromX = next.x;
      fromY = next.y;
      applyHit(state, next, unit, p.damage * 0.7, p.side, mul, count);
    }
  }
  if (a.pierce) {
    for (let i = 1; i < a.pierce; i++) {
      const next = nearest(state.enemies, cx, cy, 1.4, done);
      if (!next) break;
      done.add(next.uid);
      applyHit(state, next, unit, p.damage * 0.8, p.side, mul, count);
    }
  }
}

function hasteFor(side: SideState, index: number): number {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  let aura = 0;
  let global = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = side.board[i] as BoardCell;
    if (!cell.unitId) continue;
    const unit = getUnit(cell.unitId);
    if (unit.globalHaste) global = Math.max(global, unit.globalHaste);
    if (unit.auraHaste && i !== index && Math.abs((i % COLS) - col) <= 1 && Math.abs(Math.floor(i / COLS) - row) <= 1) {
      aura = Math.max(aura, unit.auraHaste);
    }
  }
  return aura + global + (side.hasteTime > 0 ? 0.4 : 0);
}

/** Boss/Mini-Boss trong tầm được ưu tiên, sau đó là con đã đi xa nhất. */
function pickTarget(state: SimState, x: number, y: number, range: number): Enemy | null {
  const r2 = range * range;
  let best: Enemy | null = null;
  let bestScore = -Infinity;
  for (const e of state.enemies) {
    if (e.dead || (e.x - x) ** 2 + (e.y - y) ** 2 > r2) continue;
    const score = (isLeader(e) ? 1e9 : 0) + e.dist;
    if (score > bestScore) { best = e; bestScore = score; }
  }
  return best;
}

function rollDice(state: SimState, sideId: Side, index: number, unit: UnitDef): void {
  const side = state.sides[sideId];
  const roll = nextFloat(state);
  if (roll < 0.5) {
    let focus: Enemy | null = null;
    for (const e of state.enemies) if (!e.dead && (!focus || e.hp > focus.hp)) focus = e;
    if (!focus) return;
    const { x, y } = focus;
    const damage = unit.attack.damage * 3 * damageMultiplier(side, unit);
    for (const e of state.enemies) {
      if ((e.x - x) ** 2 + (e.y - y) ** 2 <= 9) hurt(state, e, damage, sideId, unit);
    }
    state.events.push({ type: 'dice_roll', side: sideId, cell: index, outcome: 'nuke' });
  } else if (roll < 0.75) {
    for (const id of SIDES) state.sides[id].hasteTime = 4;
    state.events.push({ type: 'dice_roll', side: sideId, cell: index, outcome: 'haste' });
  } else {
    side.coins += 40 + state.wave * 2;
    side.stones += 1;
    state.events.push({ type: 'dice_roll', side: sideId, cell: index, outcome: 'jackpot' });
  }
  // Vương Miện Ngà: chỉ rút thêm số ngẫu nhiên khi có bùa để trận không bùa giữ nguyên.
  const crown = side.relics?.relic_ivory_crown;
  if (crown && nextFloat(state) * 100 < relicValue('relic_ivory_crown', crown)) {
    side.stones += 1;
    state.events.push({ type: 'relic_proc', relic: 'relic_ivory_crown', amount: 1 });
  }
}

export function stepUnits(state: SimState, dt: number): void {
  const relics = state.sides.player.relics;
  const gear = relics?.relic_ally_gear;
  const allyRate = gear ? 1 + relicValue('relic_ally_gear', gear) / 100 : 1;
  for (const sideId of SIDES) {
    const side = state.sides[sideId];
    const eagle = side.relics?.relic_eagle_eye;
    const rareRange = eagle ? 1 + relicValue('relic_eagle_eye', eagle) / 100 : 1;
    side.hasteTime = Math.max(0, side.hasteTime - dt);
    for (let i = 0; i < CELL_COUNT; i++) {
      const cell = side.board[i] as BoardCell;
      if (!cell.unitId) continue;
      const unit = getUnit(cell.unitId);
      if (unit.diceInterval && state.enemies.length > 0) {
        cell.diceTimer += dt;
        if (cell.diceTimer >= unit.diceInterval) {
          cell.diceTimer = 0;
          rollDice(state, sideId, i, unit);
        }
      }
      cell.cooldown -= dt;
      if (cell.cooldown > 0) continue;
      const pos = cellPosition(sideId, i);
      const target = pickTarget(state, pos.x, pos.y, unit.attack.range * (unit.rarity === 'rare' ? rareRange : 1));
      if (!target) {
        cell.cooldown = 0.1;
        continue;
      }
      const a = unit.attack;
      cell.cooldown += 1 / Math.max(0.1, a.rate * (1 + hasteFor(side, i)) * (sideId === 'ally' ? allyRate : 1));
      cell.cooldown = Math.max(cell.cooldown, 0);
      let damage = a.damage * cell.count * damageMultiplier(side, unit);
      if (a.critChance && nextFloat(state) < a.critChance) damage *= a.critMultiplier ?? 2;
      if (a.coinPerShot) addCoins(side, a.coinPerShot * cell.count);
      const distance = Math.hypot(target.x - pos.x, target.y - pos.y);
      const duration = Math.max(dt, finite(distance / a.projectileSpeed, dt));
      const projectile: Projectile = {
        x: pos.x, y: pos.y, targetUid: target.uid, tx: target.x, ty: target.y,
        time: 0, duration, damage, unitId: unit.id, side: sideId,
      };
      // Chạm trần đạn thì tính sát thương ngay, không mất đòn.
      if (state.projectiles.length >= MAX_PROJECTILES) impact(state, projectile, cell.count);
      else state.projectiles.push(projectile);
    }
  }
}

export function stepProjectiles(state: SimState, dt: number): void {
  const flying: Projectile[] = [];
  for (const p of state.projectiles) {
    p.time += dt;
    if (p.time < p.duration) {
      flying.push(p);
      continue;
    }
    impact(state, p, 1);
  }
  state.projectiles = flying;
}

export function stepEnemies(state: SimState, dt: number): void {
  const frozen = state.freezeTime > 0;
  const bell = state.wave <= BELL_LAST_WAVE ? state.sides.player.relics?.relic_stone_bell : undefined;
  const pace = (bell ? 1 - relicValue('relic_stone_bell', bell) / 100 : 1) * (state.event ? EVENT_RULES[state.event].enemySpeed : 1);
  for (const e of state.enemies) {
    if (e.dead) continue;
    if (e.dotTime > 0) {
      e.dotTime -= dt;
      hurt(state, e, e.dotDps * dt, e.dotSide, null);
      if (e.dead) continue;
    } else e.dotDps = 0;
    if (!frozen && e.stunTime <= 0) {
      const slow = e.slowTime > 0 ? Math.min(0.75, e.slow) : 0;
      e.dist += e.speed * pace * (1 - slow) * dt;
    }
    e.stunTime = Math.max(0, e.stunTime - dt);
    e.slowTime = Math.max(0, e.slowTime - dt);
    e.vulnerableTime = Math.max(0, e.vulnerableTime - dt);
    e.armorBreakTime = Math.max(0, e.armorBreakTime - dt);
    const p = pathPoint(e.dist);
    e.x = p.x;
    e.y = p.y;
  }
}
