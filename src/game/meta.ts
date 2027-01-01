// Lõi Meta ngoài trận: Thẻ Bài, Kho Rương, Đăng Nhập 7 Ngày, Nhiệm Vụ, thưởng cuối trận.
// Thuần TS: không DOM, không đồng hồ máy. PRNG, `now` (ms) và `today` (YYYY-MM-DD) đều truyền từ ngoài vào.
import type { SimEvent, UnitRarity } from './types.ts';
import { UNITS, getUnit, unitsOfRarity } from './units.ts';

export type Rng = () => number;

export type ChestTier = 'stone' | 'jade' | 'royal';
export interface Chest {
  tier: ChestTier;
  state: 'locked' | 'unlocking' | 'ready';
  /** Mốc mở xong (ms epoch), chỉ dùng khi `unlocking`. */
  unlockAt: number;
}

export interface LoginStreak {
  /** Mốc đã nhận gần nhất trong chu kỳ (0 = chưa nhận mốc nào). */
  day: number;
  lastClaimDate: string;
  cycle: number;
}

export interface QuestEntry {
  value: number;
  claimed: boolean;
}

export interface QuestState {
  dailyDate: string;
  /** Ngày thứ Hai của tuần đang tính. */
  weekKey: string;
  daily: Record<string, QuestEntry>;
  weekly: Record<string, QuestEntry>;
  dailyPoints: number;
  claimedDailyMilestones: number[];
}

/** Phần save mà lõi meta được đọc/sửa. */
export interface MetaSave {
  coins: number;
  gems: number;
  cardLevels: Record<string, number>;
  cardShards: Record<string, number>;
  chests: (Chest | null)[];
  loginStreak: LoginStreak;
  quests: QuestState;
}

export interface RewardBundle {
  coins: number;
  gems: number;
  shards: Record<string, number>;
}

export const emptyBundle = (): RewardBundle => ({ coins: 0, gems: 0, shards: {} });

export function addShards(into: Record<string, number>, id: string, n: number): void {
  into[id] = (into[id] ?? 0) + n;
}

export function grant(save: MetaSave, bundle: RewardBundle): void {
  save.coins += bundle.coins;
  save.gems += bundle.gems;
  for (const [id, n] of Object.entries(bundle.shards)) addShards(save.cardShards, id, n);
}

const pickFrom = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;
const between = (rng: Rng, min: number, max: number): number => min + Math.min(max - min, Math.floor(rng() * (max - min + 1)));

/** Rút 1 đơn vị thuộc một trong các bậc, ưu tiên loại chưa rút để đa dạng. */
function drawUnit(rarities: readonly UnitRarity[], used: Set<string>, rng: Rng): string {
  const pool = rarities.flatMap((r) => unitsOfRarity(r));
  const fresh = pool.filter((u) => !used.has(u.id));
  const id = pickFrom(fresh.length ? fresh : pool, rng).id;
  used.add(id);
  return id;
}

// ---------------------------------------------------------------- Thẻ Bài

export const CARD_MAX_LEVEL = 15;
export const CARD_MILESTONES = [3, 6, 9, 12, 15] as const;

const SHARD_STEPS = [5, 8, 12, 16, 20, 28, 36, 46, 58, 72, 88, 106, 128, 150];
const COIN_STEPS = [50, 90, 150, 220, 320, 450, 600, 800, 1050, 1350, 1700, 2100, 2600, 3200];
const RARITY_COST: Record<UnitRarity, { shards: number; coins: number }> = {
  common: { shards: 1, coins: 1 },
  rare: { shards: 0.8, coins: 1.2 },
  epic: { shards: 0.5, coins: 1.5 },
  legendary: { shards: 0.3, coins: 2 },
  mythic: { shards: 0.2, coins: 2.5 },
};

export const cardBonusPerLevel = (rarity: UnitRarity): number => (rarity === 'mythic' ? 0.045 : 0.05);

export function clampLevel(level: number | undefined): number {
  return Math.min(CARD_MAX_LEVEL, Math.max(1, Math.floor(level ?? 1) || 1));
}

/** Hệ số sát thương của thẻ; Lv.1 đúng bằng 1 để không đụng cân bằng gốc. */
export function cardMultiplier(unitId: string, level: number | undefined): number {
  return 1 + (clampLevel(level) - 1) * cardBonusPerLevel(getUnit(unitId).rarity);
}

/** DPS lý thuyết của 1 quân ở cấp `level`, chưa tính nâng bậc trong trận. */
export function cardDps(unitId: string, level: number): number {
  const a = getUnit(unitId).attack;
  const crit = 1 + (a.critChance ?? 0) * ((a.critMultiplier ?? 1) - 1);
  return (a.damage * a.rate * crit + (a.dotDps ?? 0)) * cardMultiplier(unitId, level);
}

export const cardLevel = (save: MetaSave, unitId: string): number => clampLevel(save.cardLevels[unitId]);

export interface CardCost {
  shards: number;
  coins: number;
  /** Đường thay thế cho Thần Thoại: Đá Phép + Xu, không cần mảnh. */
  gems: number;
}

/** Chi phí từ `level` lên `level + 1`; null khi đã tối đa. */
export function upgradeCardCost(unitId: string, level: number): CardCost | null {
  if (level >= CARD_MAX_LEVEL) return null;
  const { rarity } = getUnit(unitId);
  const factor = RARITY_COST[rarity];
  return {
    shards: Math.max(2, Math.ceil(SHARD_STEPS[level - 1]! * factor.shards)),
    coins: Math.round((COIN_STEPS[level - 1]! * factor.coins) / 10) * 10,
    gems: rarity === 'mythic' ? 5 + 2 * level : 0,
  };
}

export type PayWith = 'shards' | 'gems';
export type UpgradeFail = 'max_level' | 'shards' | 'coins' | 'gems';

export function upgradeBlock(save: MetaSave, unitId: string, pay: PayWith = 'shards'): UpgradeFail | null {
  const cost = upgradeCardCost(unitId, cardLevel(save, unitId));
  if (!cost) return 'max_level';
  if (pay === 'gems') {
    if (cost.gems === 0 || save.gems < cost.gems) return 'gems';
  } else if ((save.cardShards[unitId] ?? 0) < cost.shards) return 'shards';
  return save.coins < cost.coins ? 'coins' : null;
}

/** Đủ tài nguyên để nâng bằng ít nhất một cách. */
export function canUpgrade(save: MetaSave, unitId: string): boolean {
  return upgradeBlock(save, unitId, 'shards') === null || upgradeBlock(save, unitId, 'gems') === null;
}

export function upgradeCard(save: MetaSave, unitId: string, today: string, pay: PayWith = 'shards'): boolean {
  if (upgradeBlock(save, unitId, pay)) return false;
  const level = cardLevel(save, unitId);
  const cost = upgradeCardCost(unitId, level)!;
  save.coins -= cost.coins;
  if (pay === 'gems') save.gems -= cost.gems;
  else save.cardShards[unitId] = save.cardShards[unitId]! - cost.shards;
  save.cardLevels[unitId] = level + 1;
  bumpQuests(save, today, { cardOrChest: 1 });
  return true;
}

export const anyCardUpgradable = (save: MetaSave): boolean => UNITS.some((u) => canUpgrade(save, u.id));

// ---------------------------------------------------------------- Kho Rương

const MINUTE = 60_000;

interface ChestDef {
  duration: number;
  coins: [number, number];
  gems: [number, number];
  /** Mỗi gói mảnh: các bậc được rút và số mảnh. */
  packs: { rarities: UnitRarity[]; amount: [number, number] }[];
}

export const CHESTS: Record<ChestTier, ChestDef> = {
  stone: {
    duration: 15 * MINUTE, coins: [50, 80], gems: [1, 3],
    packs: [
      { rarities: ['common'], amount: [4, 7] },
      { rarities: ['common'], amount: [3, 5] },
      { rarities: ['rare'], amount: [2, 4] },
    ],
  },
  jade: {
    duration: 60 * MINUTE, coins: [160, 220], gems: [4, 7],
    packs: [
      { rarities: ['common'], amount: [8, 12] },
      { rarities: ['rare'], amount: [6, 9] },
      { rarities: ['rare'], amount: [4, 7] },
      { rarities: ['epic'], amount: [3, 5] },
    ],
  },
  royal: {
    duration: 180 * MINUTE, coins: [450, 600], gems: [10, 15],
    packs: [
      { rarities: ['rare'], amount: [10, 16] },
      { rarities: ['epic'], amount: [6, 9] },
      { rarities: ['epic', 'legendary'], amount: [4, 6] },
      { rarities: ['legendary'], amount: [3, 5] },
      { rarities: ['mythic'], amount: [2, 4] },
    ],
  },
};

export function rollChestRewards(tier: ChestTier, rng: Rng): RewardBundle {
  const def = CHESTS[tier];
  const used = new Set<string>();
  const bundle: RewardBundle = { coins: between(rng, ...def.coins), gems: between(rng, ...def.gems), shards: {} };
  for (const pack of def.packs) addShards(bundle.shards, drawUnit(pack.rarities, used, rng), between(rng, ...pack.amount));
  return bundle;
}

export function chestState(chest: Chest, now: number): Chest['state'] {
  return chest.state === 'unlocking' && now >= chest.unlockAt ? 'ready' : chest.state;
}

export const isUnlockBusy = (save: MetaSave, now: number): boolean => save.chests.some((c) => c && chestState(c, now) === 'unlocking');

/** Mỗi lúc chỉ một rương được đếm giờ. */
export function startUnlock(save: MetaSave, index: number, now: number, factor = 1): boolean {
  const chest = save.chests[index];
  if (!chest || chest.state !== 'locked' || isUnlockBusy(save, now)) return false;
  save.chests[index] = { ...chest, state: 'unlocking', unlockAt: now + CHESTS[chest.tier].duration * factor };
  return true;
}

export function speedUpUnlock(save: MetaSave, index: number, ms: number, now: number): boolean {
  const chest = save.chests[index];
  if (!chest || chestState(chest, now) !== 'unlocking') return false;
  const unlockAt = chest.unlockAt - ms;
  save.chests[index] = unlockAt <= now ? { tier: chest.tier, state: 'ready', unlockAt: 0 } : { ...chest, unlockAt };
  return true;
}

/** 1 Đá cho mỗi 10 phút còn lại (làm tròn lên). */
export function instantUnlockCostGems(chest: Chest, now: number, factor = 1): number {
  const state = chestState(chest, now);
  if (state === 'ready') return 0;
  const left = state === 'locked' ? CHESTS[chest.tier].duration * factor : chest.unlockAt - now;
  return Math.max(1, Math.ceil(left / (10 * MINUTE)));
}

export function instantUnlock(save: MetaSave, index: number, now: number, factor = 1): boolean {
  const chest = save.chests[index];
  if (!chest || chestState(chest, now) === 'ready') return false;
  const cost = instantUnlockCostGems(chest, now, factor);
  if (save.gems < cost) return false;
  save.gems -= cost;
  save.chests[index] = { tier: chest.tier, state: 'ready', unlockAt: 0 };
  return true;
}

export function openChest(save: MetaSave, index: number, now: number, today: string, rng: Rng): RewardBundle | null {
  const chest = save.chests[index];
  if (!chest || chestState(chest, now) !== 'ready') return null;
  const bundle = rollChestRewards(chest.tier, rng);
  save.chests[index] = null;
  grant(save, bundle);
  bumpQuests(save, today, { chests: 1, cardOrChest: 1 });
  return bundle;
}

export interface ChestAward {
  addedSlot: number | null;
  chest: ChestTier | null;
  /** Đủ mốc nhận rương nhưng không còn ô trống. */
  trayFull: boolean;
}

export function chestForResult(wave: number, won: boolean): ChestTier | null {
  return won ? 'royal' : wave >= 25 ? 'jade' : wave >= 10 ? 'stone' : null;
}

export function addChest(save: MetaSave, tier: ChestTier | null): ChestAward {
  if (!tier) return { addedSlot: null, chest: null, trayFull: false };
  const slot = save.chests.indexOf(null);
  if (slot < 0) return { addedSlot: null, chest: tier, trayFull: true };
  save.chests[slot] = { tier, state: 'locked', unlockAt: 0 };
  return { addedSlot: slot, chest: tier, trayFull: false };
}

export const awardChest = (save: MetaSave, wave: number, won: boolean): ChestAward => addChest(save, chestForResult(wave, won));

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const mmss = `${String(Math.floor(total / 60) % 60).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return h ? `${h}:${mmss}` : mmss;
}

// ---------------------------------------------------------------- Đăng Nhập 7 Ngày

export interface LoginReward {
  coins?: number;
  gems?: number;
  /** Số mảnh, chia cho các đơn vị thuộc `rarities`. */
  shards?: { rarities: UnitRarity[]; amount: number; units: number };
  chest?: ChestTier;
}

export const LOGIN_REWARDS: readonly LoginReward[] = [
  { coins: 150 },
  { gems: 5 },
  { shards: { rarities: ['common', 'rare'], amount: 15, units: 3 } },
  { chest: 'jade' },
  { gems: 10, coins: 300 },
  { shards: { rarities: ['epic'], amount: 8, units: 2 } },
  { chest: 'royal', gems: 20, shards: { rarities: ['legendary'], amount: 5, units: 1 } },
];

export const canClaimLogin = (streak: LoginStreak, today: string): boolean => streak.lastClaimDate < today;
/** Mốc (1..7) sẽ nhận ở lần kế. */
export const nextLoginDay = (streak: LoginStreak): number => (streak.day % LOGIN_REWARDS.length) + 1;

/** Những gì hiển thị là đã nhận: đang chờ nhận ngày 1 của chu kỳ mới thì chưa ngày nào. */
export function loginClaimedDays(streak: LoginStreak, today: string): number {
  return streak.day === LOGIN_REWARDS.length && canClaimLogin(streak, today) ? 0 : streak.day;
}

export interface LoginClaim {
  day: number;
  bundle: RewardBundle;
  award: ChestAward;
  /** Kho đầy: ruột rương được mở thẳng vào `bundle` để không mất quà. */
  openedChest: ChestTier | null;
}

export function claimLogin(save: MetaSave, today: string, rng: Rng): LoginClaim | null {
  const streak = save.loginStreak;
  if (!canClaimLogin(streak, today)) return null;
  const day = nextLoginDay(streak);
  const cycle = day === 1 && streak.day > 0 ? streak.cycle + 1 : streak.cycle;
  const reward = LOGIN_REWARDS[day - 1]!;
  const bundle: RewardBundle = { coins: reward.coins ?? 0, gems: reward.gems ?? 0, shards: {} };
  if (reward.shards) {
    const { rarities, amount, units } = reward.shards;
    const used = new Set<string>();
    for (let i = 0; i < units; i++) {
      addShards(bundle.shards, drawUnit(rarities, used, rng), Math.floor(amount / units) + (i < amount % units ? 1 : 0));
    }
  }
  const award = addChest(save, reward.chest ?? null);
  let openedChest: ChestTier | null = null;
  if (award.trayFull) {
    openedChest = award.chest;
    const inside = rollChestRewards(openedChest!, rng);
    bundle.coins += inside.coins;
    bundle.gems += inside.gems;
    for (const [id, n] of Object.entries(inside.shards)) addShards(bundle.shards, id, n);
  }
  grant(save, bundle);
  save.loginStreak = { day, lastClaimDate: today, cycle };
  return { day, bundle, award, openedChest };
}

// ---------------------------------------------------------------- Nhiệm Vụ

export type QuestMetric = 'matches' | 'summons' | 'merges' | 'wave' | 'cardOrChest' | 'forged' | 'bosses' | 'gambles' | 'chests';
export type QuestScope = 'daily' | 'weekly';

export interface QuestDef {
  id: string;
  metric: QuestMetric;
  target: number;
  coins: number;
  gems: number;
  shards: number;
  points: number;
}

export const DAILY_QUESTS: readonly QuestDef[] = [
  { id: 'd_play', metric: 'matches', target: 1, coins: 60, gems: 0, shards: 0, points: 20 },
  { id: 'd_summon', metric: 'summons', target: 25, coins: 80, gems: 0, shards: 0, points: 20 },
  { id: 'd_merge', metric: 'merges', target: 5, coins: 0, gems: 0, shards: 5, points: 20 },
  { id: 'd_wave', metric: 'wave', target: 20, coins: 0, gems: 3, shards: 0, points: 20 },
  { id: 'd_card', metric: 'cardOrChest', target: 1, coins: 50, gems: 1, shards: 0, points: 20 },
];

export const WEEKLY_QUESTS: readonly QuestDef[] = [
  { id: 'w_wave', metric: 'wave', target: 40, coins: 400, gems: 0, shards: 0, points: 0 },
  { id: 'w_forge', metric: 'forged', target: 2, coins: 0, gems: 10, shards: 0, points: 0 },
  { id: 'w_boss', metric: 'bosses', target: 3, coins: 300, gems: 0, shards: 10, points: 0 },
  { id: 'w_gamble', metric: 'gambles', target: 5, coins: 0, gems: 8, shards: 0, points: 0 },
  { id: 'w_chest', metric: 'chests', target: 5, coins: 500, gems: 0, shards: 15, points: 0 },
];

export interface Milestone {
  points: number;
  coins: number;
  gems: number;
  shards: number;
}

export const DAILY_MILESTONES: readonly Milestone[] = [
  { points: 30, coins: 100, gems: 0, shards: 0 },
  { points: 60, coins: 0, gems: 5, shards: 5 },
  { points: 100, coins: 200, gems: 8, shards: 10 },
];

export const questDefs = (scope: QuestScope): readonly QuestDef[] => (scope === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS);

export const emptyQuests = (): QuestState => ({ dailyDate: '', weekKey: '', daily: {}, weekly: {}, dailyPoints: 0, claimedDailyMilestones: [] });

/** Thứ Hai của tuần chứa `day`, tính thuần trên chuỗi ngày. */
export function weekKey(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

/** Trạng thái nhiệm vụ đúng với hôm nay. Chỉ sang kỳ mới khi ngày tiến lên (vặn lùi đồng hồ không reset). */
export function questsFor(quests: QuestState, today: string): QuestState {
  let next = quests;
  if (today > next.dailyDate) next = { ...next, dailyDate: today, daily: {}, dailyPoints: 0, claimedDailyMilestones: [] };
  const week = weekKey(today);
  if (week > next.weekKey) next = { ...next, weekKey: week, weekly: {} };
  return next;
}

export type QuestDelta = Partial<Record<QuestMetric, number>>;

export function bumpQuests(save: MetaSave, today: string, delta: QuestDelta): void {
  const quests = structuredClone(questsFor(save.quests, today));
  for (const scope of ['daily', 'weekly'] as const) {
    for (const def of questDefs(scope)) {
      const amount = delta[def.metric];
      if (!amount) continue;
      const entry = (quests[scope][def.id] ??= { value: 0, claimed: false });
      // `wave` là kỷ lục trong kỳ, còn lại cộng dồn.
      entry.value = Math.min(def.target, def.metric === 'wave' ? Math.max(entry.value, amount) : entry.value + amount);
    }
  }
  save.quests = quests;
}

/** Đổi sự kiện trận đấu thành tiến độ. Chỉ tính thao tác của Bạn, Boss lớn tính chung cả đội. */
export function questDelta(events: readonly SimEvent[], countMatch = true): QuestDelta {
  const delta: QuestDelta = {};
  const add = (key: QuestMetric) => { delta[key] = (delta[key] ?? 0) + 1; };
  const reach = (wave: number) => { delta.wave = Math.max(delta.wave ?? 0, wave); };
  for (const e of events) {
    if (e.type === 'summon' && e.side === 'player') add('summons');
    else if (e.type === 'merge' && e.side === 'player') add('merges');
    else if (e.type === 'gamble_hit' && e.side === 'player') add('gambles');
    else if (e.type === 'forge_mythic' && e.side === 'player') add('forged');
    else if (e.type === 'boss_clear' && !e.mini) add('bosses');
    else if (e.type === 'wave_start') reach(e.wave);
    else if (e.type === 'match_win' || e.type === 'match_lose') {
      reach(e.wave);
      if (countMatch) add('matches');
    }
  }
  return delta;
}

export function questEntry(quests: QuestState, scope: QuestScope, id: string): QuestEntry {
  return quests[scope][id] ?? { value: 0, claimed: false };
}

function rewardBundle(source: { coins: number; gems: number; shards: number }, rng: Rng): RewardBundle {
  const bundle: RewardBundle = { coins: source.coins, gems: source.gems, shards: {} };
  if (source.shards) addShards(bundle.shards, drawUnit(['common', 'rare', 'epic'], new Set(), rng), source.shards);
  return bundle;
}

export function claimQuest(save: MetaSave, scope: QuestScope, id: string, today: string, rng: Rng): RewardBundle | null {
  const quests = structuredClone(questsFor(save.quests, today));
  const def = questDefs(scope).find((q) => q.id === id);
  const entry = def && quests[scope][id];
  if (!def || !entry || entry.claimed || entry.value < def.target) return null;
  entry.claimed = true;
  if (scope === 'daily') quests.dailyPoints += def.points;
  save.quests = quests;
  const bundle = rewardBundle(def, rng);
  grant(save, bundle);
  return bundle;
}

export function claimMilestone(save: MetaSave, points: number, today: string, rng: Rng): RewardBundle | null {
  const quests = questsFor(save.quests, today);
  const milestone = DAILY_MILESTONES.find((m) => m.points === points);
  if (!milestone || quests.dailyPoints < points || quests.claimedDailyMilestones.includes(points)) return null;
  save.quests = { ...quests, claimedDailyMilestones: [...quests.claimedDailyMilestones, points] };
  const bundle = rewardBundle(milestone, rng);
  grant(save, bundle);
  return bundle;
}

/** Có nhiệm vụ xong hoặc rương năng động chờ nhận. */
export function hasQuestReward(save: MetaSave, today: string): boolean {
  const quests = questsFor(save.quests, today);
  const done = (scope: QuestScope) => questDefs(scope).some((d) => {
    const e = questEntry(quests, scope, d.id);
    return !e.claimed && e.value >= d.target;
  });
  return done('daily') || done('weekly')
    || DAILY_MILESTONES.some((m) => quests.dailyPoints >= m.points && !quests.claimedDailyMilestones.includes(m.points));
}

// ---------------------------------------------------------------- Thưởng cuối trận

/** Trận thắng trong khoảng này được tính sao tốc độ; rèn đủ số Thần Thoại cũng thay được. */
export const STAR_TIME = 16 * 60;
export const STAR_MYTHICS = 10;

export interface MatchResult {
  wave: number;
  won: boolean;
  /** Giây mô phỏng. */
  time: number;
  /** Thần Thoại do Bạn rèn. */
  forged: number;
  bossKills: number;
  revived: boolean;
}

export interface MatchRewards {
  baseCoins: number;
  bonusCoins: number;
  gems: number;
  shards: Record<string, number>;
  chestDrop: ChestTier | null;
  stars: 0 | 1 | 2 | 3;
}

/** Cùng rng, trận đi xa hơn luôn nhận thêm chứ không đổi các mảnh đã có (để bù phần chênh sau hồi sinh). */
export function calcMatchRewards(result: MatchResult, rng: Rng): MatchRewards {
  const { wave, won, time, forged, bossKills, revived } = result;
  const shards: Record<string, number> = {};
  const drops = Math.floor(wave / 8) + (won ? 4 : 0);
  for (let i = 0; i < drops; i++) {
    const rarity: UnitRarity = i % 5 === 4 ? 'epic' : i % 2 ? 'rare' : 'common';
    addShards(shards, pickFrom(unitsOfRarity(rarity), rng).id, rarity === 'epic' ? 2 : 3);
  }
  const stars = won ? ((1 + (revived ? 0 : 1) + (time <= STAR_TIME || forged >= STAR_MYTHICS ? 1 : 0)) as 1 | 2 | 3) : 0;
  return {
    baseCoins: wave * 6,
    bonusCoins: bossKills * 25 + forged * 10 + (won ? 200 : 0),
    gems: Math.floor(wave / 10) + (won ? 3 : 0),
    shards,
    chestDrop: chestForResult(wave, won),
    stars,
  };
}

export interface Settlement {
  rewards: MatchRewards;
  award: ChestAward;
  /** Đã nhận ×3 Xu. */
  tripled: boolean;
}

/** Trao thưởng trận; gọi lại sau hồi sinh thì chỉ trao phần chênh lệch so với `previous`. */
export function settleMatch(save: MetaSave, rewards: MatchRewards, previous: Settlement | null = null): Settlement {
  const tripled = previous?.tripled ?? false;
  const coins = (r: MatchRewards) => r.baseCoins + r.bonusCoins;
  const delta: RewardBundle = {
    coins: Math.max(0, coins(rewards) - (previous ? coins(previous.rewards) : 0)) * (tripled ? 3 : 1),
    gems: Math.max(0, rewards.gems - (previous?.rewards.gems ?? 0)),
    shards: {},
  };
  for (const [id, n] of Object.entries(rewards.shards)) {
    const more = n - (previous?.rewards.shards[id] ?? 0);
    if (more > 0) delta.shards[id] = more;
  }
  grant(save, delta);

  let award = previous?.award ?? { addedSlot: null, chest: null, trayFull: false };
  const slot = award.addedSlot;
  const held = slot === null ? null : save.chests[slot];
  if (slot === null) award = addChest(save, rewards.chestDrop);
  else if (rewards.chestDrop && rewards.chestDrop !== award.chest && held?.state === 'locked' && held.tier === award.chest) {
    // Đi xa hơn sau hồi sinh: nâng bậc chính cái rương đã nhận.
    save.chests[slot] = { tier: rewards.chestDrop, state: 'locked', unlockAt: 0 };
    award = { ...award, chest: rewards.chestDrop };
  }
  return { rewards, award, tripled };
}

/** Xem quảng cáo nhận ×3 Xu của trận. Trả số Xu cộng thêm. */
export function tripleCoins(save: MetaSave, settlement: Settlement): number {
  if (settlement.tripled) return 0;
  const extra = 2 * (settlement.rewards.baseCoins + settlement.rewards.bonusCoins);
  save.coins += extra;
  settlement.tripled = true;
  return extra;
}

export function isNearMiss(wave: number, reason: 'overrun' | 'boss_timeout' | null, bossHpPercent: number | null): boolean {
  return reason === 'boss_timeout' || wave >= 45 || (bossHpPercent !== null && bossHpPercent <= 25);
}
