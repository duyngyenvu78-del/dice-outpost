// Luật Kho Rương (ngoài trận). Thuần TS, thời gian truyền vào để test được.
import type { Chest, ChestTier, SaveData } from '../storage.ts';

const MINUTE = 60_000;
export const CHESTS: Record<ChestTier, { duration: number; coins: number; gems: number }> = {
  stone: { duration: 15 * MINUTE, coins: 60, gems: 2 },
  jade: { duration: 60 * MINUTE, coins: 180, gems: 5 },
  royal: { duration: 180 * MINUTE, coins: 500, gems: 12 },
};

export function chestState(chest: Chest, now: number): Chest['state'] {
  return chest.state === 'unlocking' && now >= chest.unlockAt ? 'ready' : chest.state;
}

/** Mỗi lúc chỉ một rương được đếm giờ. */
export function startUnlock(save: SaveData, index: number, now: number): boolean {
  const chest = save.chests[index];
  if (!chest || chest.state !== 'locked') return false;
  if (save.chests.some((c) => c && chestState(c, now) === 'unlocking')) return false;
  save.chests[index] = { ...chest, state: 'unlocking', unlockAt: now + CHESTS[chest.tier].duration };
  return true;
}

export function openChest(save: SaveData, index: number, now: number): { coins: number; gems: number } | null {
  const chest = save.chests[index];
  if (!chest || chestState(chest, now) !== 'ready') return null;
  const { coins, gems } = CHESTS[chest.tier];
  save.chests[index] = null;
  save.coins += coins;
  save.gems += gems;
  return { coins, gems };
}

/** Thắng trận → Hoàng Gia; đạt wave 30 → Ngọc; đạt wave 10 → Đá. Đầy kho thì thôi. */
export function awardChest(save: SaveData, wave: number, won: boolean): ChestTier | null {
  const tier: ChestTier | null = won ? 'royal' : wave >= 30 ? 'jade' : wave >= 10 ? 'stone' : null;
  const slot = save.chests.indexOf(null);
  if (!tier || slot < 0) return null;
  save.chests[slot] = { tier, state: 'locked', unlockAt: 0 };
  return tier;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const mmss = `${String(Math.floor(total / 60) % 60).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return h ? `${h}:${mmss}` : mmss;
}
