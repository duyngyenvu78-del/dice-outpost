// Toàn bộ kiểu dữ liệu của lõi simulation. Không import DOM/React/Canvas.
import type { EventId } from './events.ts';

export type UnitRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type Side = 'player' | 'ally';
export type UpgradeTrack = 'common_rare' | 'epic' | 'legendary_mythic';

export interface AttackDef {
  damage: number;
  /** Số đòn mỗi giây của MỘT đơn vị (stack n đơn vị gây n lần sát thương). */
  rate: number;
  /** Tầm bắn, đơn vị ô. */
  range: number;
  /** Bán kính nổ lan quanh mục tiêu. */
  splash?: number;
  /** Tổng số mục tiêu tia sét nhảy qua. */
  chain?: number;
  /** Số mục tiêu tia xuyên trúng. */
  pierce?: number;
  /** 0..1, tỷ lệ giảm tốc. */
  slow?: number;
  slowDuration?: number;
  stunChance?: number;
  stunDuration?: number;
  /** Sát thương cộng thêm khi mục tiêu bị đánh dấu giảm giáp (0.2 = +20%). */
  vulnerable?: number;
  armorBreak?: boolean;
  ignoreArmor?: boolean;
  dotDps?: number;
  dotDuration?: number;
  critChance?: number;
  critMultiplier?: number;
  knockback?: number;
  /** Cộng sát thương vào mục tiêu đang chậm/choáng. */
  bonusVsControlled?: number;
  /** Cộng sát thương vào Boss/Mini-Boss. */
  bonusVsBoss?: number;
  /** Xu sinh ra mỗi đòn của mỗi đơn vị. */
  coinPerShot?: number;
  projectileSpeed: number;
}

export interface UnitDef {
  id: string;
  name: string;
  rarity: UnitRarity;
  /** Ký hiệu ngắn cho Sandbox. */
  short: string;
  description: string;
  attack: AttackDef;
  /** Hào quang tăng tốc đánh cho 8 ô xung quanh. */
  auraHaste?: number;
  /** Tăng tốc đánh toàn bàn (không cộng dồn cùng loại). */
  globalHaste?: number;
  /** Hạ Tinh Anh / Boss rơi thêm bấy nhiêu Đá Phép. */
  eliteStoneBonus?: number;
  /** Chu kỳ tung xúc xắc khổng lồ (giây). */
  diceInterval?: number;
}

export interface RecipeDef {
  id: string;
  resultId: string;
  ingredients: [string, string, string];
}

export interface BoardCell {
  unitId: string | null;
  count: number;
  cooldown: number;
  diceTimer: number;
}

export type EnemyKind = 'normal' | 'elite' | 'miniboss' | 'boss';

export interface EnemyDef {
  id: string;
  name: string;
  kind: EnemyKind;
  /** Hệ số HP so với HP chuẩn của wave. */
  hpScale: number;
  /** Ô/giây. */
  speed: number;
  /** 0..0.6, giảm sát thương theo phần trăm. */
  armor: number;
  coinReward: number;
}

export interface WaveGroup {
  enemyId: string;
  count: number;
}

export interface WaveDef {
  index: number;
  /** Chặng 1..5, mỗi chặng 10 wave (dùng đổi sắc thái bàn cờ). */
  stage: number;
  groups: WaveGroup[];
  /** HP chuẩn của wave; HP quái = baseHp * hpScale. */
  baseHp: number;
  spawnInterval: number;
  /** Giây tối đa trước khi wave kế tiếp tự vào. */
  duration: number;
  bossId?: string;
  miniBossId?: string;
  /** Đồng hồ giới hạn của Boss lớn (giây). */
  bossTimeLimit?: number;
  clearCoins: number;
  clearStones: number;
}

export type BountyMetric = 'sold' | 'upgrades' | 'unitsOnBoard' | 'merges' | 'forged';

export interface BountyDef {
  id: string;
  name: string;
  description: string;
  metric: BountyMetric;
  target: number;
  coins: number;
  stones: number;
}

export type GambleTierId = 'safe' | 'risky' | 'all_in';

export interface GambleTier {
  id: GambleTierId;
  name: string;
  stoneCost: number;
  chance: number;
  rarity: UnitRarity;
  /** Sau `pity` lần xịt liên tiếp, lượt kế chắc chắn trúng. */
  pity: number;
  consolationCoins: number;
  /** Xịt thì trả 1 quân Thường (nếu còn chỗ), hết chỗ mới trả Xu. */
  consolationUnit?: boolean;
}

export type AiProfileId = 'balanced' | 'miner' | 'support';

export interface AiProfile {
  id: AiProfileId;
  name: string;
  /** Giây giữa hai quyết định. */
  thinkInterval: number;
  diggerTarget: number;
  /** Số loại đơn vị hỗ trợ ưu tiên giữ. */
  supportBias: number;
  /** Mua nâng cấp Xu khi giá nâng <= giá triệu hồi * upgradeBias. */
  upgradeBias: number;
  /** Số đá giữ lại cho nâng cấp sau khi có quân xịn. */
  stoneReserve: number;
  /** Số bản tối đa của mỗi Thần Thoại mà AI chịu rèn. */
  mythicCopies: number;
  /** Cố rèn ít nhất 1 Thần Thoại trước wave này. */
  forgeDeadline: number;
}

/** Lệnh nhanh người chơi giao cho Bot AI; vắng lệnh thì Bot tự quyết. */
export type AiDirective = 'economy' | 'push';

export type AiEmote = 'lucky_pull' | 'forged_mythic' | 'danger_cap' | 'boss_down' | 'save_up' | 'all_out';

export type SimEvent =
  | { type: 'wave_start'; wave: number; stage: number }
  | { type: 'summon'; side: Side; unitId: string; cell: number }
  | { type: 'merge'; side: Side; fromId: string; unitId: string; cell: number }
  | { type: 'gamble_hit'; side: Side; tier: GambleTierId; unitId: string; cell: number; pity: boolean }
  | { type: 'gamble_miss'; side: Side; tier: GambleTierId; coins: number; unitId?: string; refund?: boolean }
  | { type: 'forge_mythic'; side: Side; unitId: string; cell: number }
  | { type: 'sell'; side: Side; unitId: string; coins: number; stones: number }
  | { type: 'upgrade'; side: Side; track: UpgradeTrack; level: number }
  | { type: 'move'; side: Side; from: number; to: number }
  | { type: 'dice_roll'; side: Side; cell: number; outcome: 'nuke' | 'haste' | 'jackpot' }
  | { type: 'boss_spawn'; wave: number; enemyId: string; mini: boolean; timeLimit?: number }
  | { type: 'boss_clear'; wave: number; enemyId: string; mini: boolean }
  | { type: 'bounty_complete'; side: Side; bountyId: string; coins: number; stones: number }
  | { type: 'cap_warning'; level: 'warning' | 'critical'; alive: number }
  | { type: 'ai_emote'; emote: AiEmote }
  | { type: 'relic_proc'; relic: string; amount?: number }
  | { type: 'revive'; removed: number; bonusTime: number }
  | { type: 'match_win'; wave: number; time: number }
  | { type: 'match_lose'; wave: number; time: number; reason: LoseReason };

export type LoseReason = 'overrun' | 'boss_timeout';

export interface Enemy {
  uid: number;
  defId: string;
  kind: EnemyKind;
  wave: number;
  hp: number;
  maxHp: number;
  /** Quãng đường đã đi; vị trí = dist mod chu vi. */
  dist: number;
  x: number;
  y: number;
  speed: number;
  armor: number;
  slow: number;
  slowTime: number;
  stunTime: number;
  vulnerable: number;
  vulnerableTime: number;
  armorBreakTime: number;
  dotDps: number;
  dotTime: number;
  dotSide: Side;
  dead: boolean;
}

export interface Projectile {
  x: number;
  y: number;
  targetUid: number;
  tx: number;
  ty: number;
  time: number;
  duration: number;
  damage: number;
  unitId: string;
  side: Side;
}

export interface SideStats {
  sold: number;
  merges: number;
  upgrades: number;
  forged: number;
  summons: number;
  gambles: number;
}

export interface SideState {
  /** Số lượt hoàn 1 Đá khi Gamble xịt (đặc quyền, chỉ Bạn). */
  insurance?: number;
  coins: number;
  stones: number;
  /** Số lần đã triệu hồi, quyết định giá lần kế. */
  summonCount: number;
  board: BoardCell[];
  upgrades: Record<UpgradeTrack, number>;
  /** Số lần xịt liên tiếp theo mức cược. */
  pity: Record<GambleTierId, number>;
  bounties: string[];
  stats: SideStats;
  /** Phần Xu lẻ chưa đủ 1. */
  coinFraction: number;
  hasteTime: number;
  /** Cấp Thẻ Bài mang vào trận (chỉ bên Bạn); không có = tất cả Lv.1. */
  cardLevels?: Record<string, number>;
  /** Bùa Cổ Vật đang mang (id → cấp), chỉ bên Bạn; vắng = không có bùa. */
  relics?: Record<string, number>;
  /** Bùa dùng 1 lần mỗi trận đã kích hoạt. */
  relicUsed?: string[];
  /** Giảm giá triệu hồi (sự kiện tuần). */
  summonDiscount?: number;
}

export interface SimState {
  seed: number;
  rngState: number;
  time: number;
  accumulator: number;
  speed: 1 | 2 | 3;
  paused: boolean;
  status: 'playing' | 'won' | 'lost';
  loseReason: LoseReason | null;
  wave: number;
  waveTime: number;
  spawnQueue: string[];
  spawnTimer: number;
  boss: { uid: number; timeLeft: number } | null;
  enemies: Enemy[];
  projectiles: Projectile[];
  sides: Record<Side, SideState>;
  events: SimEvent[];
  nextUid: number;
  capLevel: 0 | 1 | 2;
  freezeTime: number;
  revivesUsed: number;
  aiProfile: AiProfileId;
  aiEnabled: boolean;
  aiTimer: number;
  aiDirective: AiDirective | null;
  /** Wave gần nhất Bot AI đã cược (để giới hạn nhịp cược sớm). */
  aiGambleWave: number;
  /** Trận Sự Kiện Tuần; vắng = trận thường. */
  event?: EventId;
}

export type ActionFail =
  | 'not_playing'
  | 'not_enough_coins'
  | 'not_enough_stones'
  | 'board_full'
  | 'invalid_cell'
  | 'empty_cell'
  | 'not_enough_stack'
  | 'not_mergeable'
  | 'missing_ingredients'
  | 'max_level'
  | 'need_confirm';

export type ActionResult = { ok: true; cell?: number; unitId?: string } | { ok: false; reason: ActionFail };
