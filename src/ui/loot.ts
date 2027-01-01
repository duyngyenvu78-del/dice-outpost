// Đọc "quà vừa nhận" bằng cách so save trước/sau. Thuần TS: hiệu ứng chỉ diễn lại, không bao giờ cộng thêm vào save.
import { KEY_TIERS, type ChestTier } from '../game/meta.ts';
import { getRelic } from '../game/relics.ts';
import { getProduct, getSkin, type ShopSave, type SkinRarity } from '../game/shop.ts';
import { getUnit } from '../game/units.ts';

export type LootRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type LootKind = 'coins' | 'gems' | 'key' | 'spins' | 'shard' | 'relic' | 'skin' | 'passXp';
export type HudTarget = 'coins' | 'gems' | 'keys' | 'avatar';
export type PackTier = 'silver' | 'sapphire' | 'epic' | 'royal';

export interface LootItem {
  kind: LootKind;
  amount: number;
  rarity: LootRarity;
  /** Đơn vị (shard), Bùa (relic) hoặc skin. */
  id?: string;
  /** Bậc Chìa Ấn. */
  tier?: ChestTier;
}

export const RARITY_ORDER: readonly LootRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
const KEY_RARITY: Record<ChestTier, LootRarity> = { stone: 'rare', jade: 'epic', royal: 'legendary' };

export interface LootSnapshot {
  coins: number;
  gems: number;
  spins: number;
  passXp: number;
  keys: Record<ChestTier, number>;
  cardShards: Record<string, number>;
  relicShards: Record<string, number>;
  relicLevels: Record<string, number>;
  skins: string[];
}

export function snapshot(save: ShopSave): LootSnapshot {
  const { coins, gems, spins, passXp } = save;
  return {
    coins, gems, spins, passXp,
    keys: { ...save.keys }, cardShards: { ...save.cardShards },
    relicShards: { ...save.relicShards }, relicLevels: { ...save.relicLevels }, skins: [...save.skins],
  };
}

const skinRarity = (rarity: SkinRarity, slot: string): LootRarity => (slot === 'mythic' ? 'mythic' : rarity);

export function skinLoot(id: string): LootItem {
  const def = getSkin(id)!;
  return { kind: 'skin', id, amount: 1, rarity: skinRarity(def.rarity, def.slot) };
}

/** Chỉ lấy phần TĂNG; phần bị trừ (trả Đá, trả Vé) không phải quà. */
export function diffLoot(before: LootSnapshot, save: ShopSave): LootItem[] {
  const out: LootItem[] = [];
  const add = (kind: LootKind, amount: number, rarity: LootRarity, extra: Partial<LootItem> = {}) => {
    if (amount > 0) out.push({ kind, amount, rarity, ...extra });
  };
  for (const id of save.skins) if (!before.skins.includes(id)) out.push(skinLoot(id));
  add('gems', save.gems - before.gems, 'rare');
  add('coins', save.coins - before.coins, 'common');
  for (const tier of KEY_TIERS) add('key', save.keys[tier] - before.keys[tier], KEY_RARITY[tier], { tier });
  add('spins', save.spins - before.spins, 'rare');
  for (const [id, n] of Object.entries(save.cardShards)) add('shard', n - (before.cardShards[id] ?? 0), getUnit(id).rarity, { id });
  for (const id of new Set([...Object.keys(save.relicShards), ...Object.keys(save.relicLevels)])) {
    // Bùa mới: 1 mảnh đã đổi thành cấp 1.
    const opened = save.relicLevels[id] && !before.relicLevels[id] ? 1 : 0;
    add('relic', (save.relicShards[id] ?? 0) - (before.relicShards[id] ?? 0) + opened, getRelic(id)!.rarity, { id });
  }
  add('passXp', save.passXp - before.passXp, 'epic');
  return out;
}

/** Chạy một thao tác save và trả kèm danh sách quà nó vừa cộng. */
export function withLoot<S extends ShopSave, T>(run: <R>(change: (save: S) => R) => R, change: (save: S) => T): { result: T; items: LootItem[] } {
  return run((save) => {
    const before = snapshot(save);
    const result = change(save);
    return { result, items: diffLoot(before, save) };
  });
}

export const hudTarget = (item: LootItem): HudTarget =>
  item.kind === 'coins' ? 'coins' : item.kind === 'gems' ? 'gems' : item.kind === 'key' ? 'keys' : 'avatar';

/** Màu hộp niêm phong theo giá gói. */
export function packTier(sku: string): PackTier {
  const price = getProduct(sku)?.price ?? 0;
  return price < 40000 ? 'silver' : price < 90000 ? 'sapphire' : price < 149000 ? 'epic' : 'royal';
}

export const skinPackTier = (ids: readonly string[]): PackTier => {
  const best = Math.max(0, ...ids.map((id) => RARITY_ORDER.indexOf(skinLoot(id).rarity)));
  return (['silver', 'sapphire', 'epic', 'royal', 'royal'] as const)[best]!;
};

/** Gói lớn phải gõ 3 nhịp mới vỡ niêm. */
export const crackTaps = (sku: string): number =>
  sku.startsWith('piggy_') || (getProduct(sku)?.price ?? 0) >= 149000 ? 3 : 0;

/** Số hạt bay cho một món: đủ vui mắt nhưng không quá tải. */
export const particleCount = (item: LootItem): number =>
  item.kind === 'coins' || item.kind === 'gems' ? Math.min(8, Math.max(4, Math.ceil(Math.log10(item.amount + 1) * 2.5))) : Math.min(5, item.amount);

/** Chia `total` thành `parts` phần nguyên, tổng đúng bằng `total`. */
export const split = (total: number, parts: number): number[] =>
  Array.from({ length: parts }, (_, i) => Math.floor((total * (i + 1)) / parts) - Math.floor((total * i) / parts));
