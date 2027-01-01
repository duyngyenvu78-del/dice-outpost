// Bùa Cổ Vật: 12 bùa, cấp 1–5, mang tối đa 3 vào trận. Mỗi bùa đổi một luật chơi, không cộng phẳng sát thương.
// Thuần TS: không DOM, không đồng hồ máy.

export type RelicRarity = 'rare' | 'epic';

export interface RelicDef {
  id: string;
  rarity: RelicRarity;
  /** Chỉ số chính ở cấp 1..5 (hiển thị vào {v} của mô tả). */
  values: readonly [number, number, number, number, number];
}

const relic = (id: string, rarity: RelicRarity, values: RelicDef['values']): RelicDef => ({ id, rarity, values });

export const RELICS: readonly RelicDef[] = [
  relic('relic_rust_coin', 'rare', [6, 9, 12, 15, 18]), // Xu thêm mỗi đợt
  relic('relic_stone_bell', 'rare', [6, 7, 8, 9, 10]), // % chậm, wave 1–10
  relic('relic_merchant_lens', 'rare', [25, 35, 45, 55, 65]), // % giá bán quân Thường
  relic('relic_silver_die', 'rare', [0, 3, 6, 9, 12]), // giảm 1 bước Pity An Toàn; Xu an ủi thêm
  relic('relic_owl_feather', 'rare', [10, 12, 14, 16, 18]), // số lượt triệu hồi đầu được giảm đà tăng giá
  relic('relic_eagle_eye', 'rare', [8, 9, 10, 11, 12]), // % tầm quân Hiếm
  relic('relic_forge_seal', 'epic', [0, 15, 30, 45, 60]), // hoàn 1 Đá khi rèn; Xu thêm
  relic('relic_long_spring', 'epic', [4, 4.25, 4.5, 4.75, 5]), // +giây đồng hồ Boss lớn
  relic('relic_ally_gear', 'epic', [10, 10.5, 11, 11.5, 12]), // % tốc đánh Đồng Đội AI
  relic('relic_lucky_cup', 'epic', [0, 10, 20, 30, 40]), // hoàn 1 Đá lượt Tất Tay xịt đầu; Xu thêm
  relic('relic_bastion_pulse', 'epic', [20, 22, 24, 26, 28]), // % quái thường bị quét khi chạm 95
  relic('relic_ivory_crown', 'epic', [25, 30, 35, 40, 45]), // % Đại Đế rơi thêm 1 Đá
];

export const RELIC_SLOTS = 3;
export const RELIC_MAX_LEVEL = 5;
export const PULSE_AT = 95;
export const BELL_LAST_WAVE = 10;

const BY_ID = new Map(RELICS.map((r) => [r.id, r]));
export const getRelic = (id: string): RelicDef | undefined => BY_ID.get(id);
export const relicValue = (id: string, level: number): number => BY_ID.get(id)?.values[Math.min(RELIC_MAX_LEVEL, Math.max(1, level)) - 1] ?? 0;
export const relicsOfRarity = (rarity: RelicRarity): RelicDef[] => RELICS.filter((r) => r.rarity === rarity);

/** Mảnh + Xu để lên từ cấp 1→2, 2→3, 3→4, 4→5. */
const SHARD_COST = [2, 4, 7, 10];
const COIN_COST = [300, 800, 1800, 3500];

export interface RelicSave {
  coins: number;
  /** Vắng mặt = chưa sở hữu. */
  relicLevels: Record<string, number>;
  relicShards: Record<string, number>;
  equippedRelics: string[];
}

export function relicCost(level: number): { shards: number; coins: number } | null {
  return level >= 1 && level < RELIC_MAX_LEVEL ? { shards: SHARD_COST[level - 1]!, coins: COIN_COST[level - 1]! } : null;
}

/** Bùa chưa có: mảnh đầu tiên mở khóa cấp 1, phần dư giữ làm mảnh. */
export function addRelicShards(save: RelicSave, id: string, n: number): void {
  if (!BY_ID.has(id) || n <= 0) return;
  let rest = n;
  if (!save.relicLevels[id]) {
    save.relicLevels[id] = 1;
    rest -= 1;
  }
  if (rest > 0) save.relicShards[id] = (save.relicShards[id] ?? 0) + rest;
}

export function canUpgradeRelic(save: RelicSave, id: string): boolean {
  const cost = relicCost(save.relicLevels[id] ?? 0);
  return cost !== null && (save.relicShards[id] ?? 0) >= cost.shards && save.coins >= cost.coins;
}

export function upgradeRelic(save: RelicSave, id: string): boolean {
  if (!canUpgradeRelic(save, id)) return false;
  const level = save.relicLevels[id]!;
  const cost = relicCost(level)!;
  save.coins -= cost.coins;
  save.relicShards[id] = save.relicShards[id]! - cost.shards;
  save.relicLevels[id] = level + 1;
  return true;
}

/** Bật/tắt trang bị. Đủ 3 ô thì từ chối. */
export function toggleRelic(save: RelicSave, id: string): boolean {
  if (save.equippedRelics.includes(id)) {
    save.equippedRelics = save.equippedRelics.filter((x) => x !== id);
    return true;
  }
  if (!save.relicLevels[id] || save.equippedRelics.length >= RELIC_SLOTS) return false;
  save.equippedRelics = [...save.equippedRelics, id];
  return true;
}
