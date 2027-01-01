// Tiến độ chặng, cửa hàng cơ bản và vai trò đơn vị. Thuần TS.
import type { SaveData } from '../storage.ts';

export type StageStatus = 'cleared' | 'current' | 'locked';
export const STAGE_COUNT = 5;

/** Chặng n (1..5) coi là vượt khi đã đi quá wave n*10; chặng cuối cần thắng trận. */
export function stageStatus(stage: number, bestWave: number, totalClears: number): StageStatus {
  if (totalClears > 0 || bestWave > stage * 10) return 'cleared';
  return bestWave > (stage - 1) * 10 || stage === 1 ? 'current' : 'locked';
}

export function currentStage(bestWave: number, totalClears: number): number {
  for (let stage = 1; stage <= STAGE_COUNT; stage++) if (stageStatus(stage, bestWave, totalClears) !== 'cleared') return stage;
  return STAGE_COUNT;
}

export const GIFT = { coins: 50, gems: 1 };

export function localDay(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function claimGift(save: SaveData, day: string): boolean {
  // So sánh chuỗi ngày: vặn đồng hồ lùi cũng không nhận lại được.
  if (save.dailyGiftDay >= day) return false;
  save.dailyGiftDay = day;
  save.coins += GIFT.coins;
  save.gems += GIFT.gems;
  return true;
}

export type Role = 'sniper' | 'splash' | 'economy' | 'control' | 'support' | 'boss';
export const UNIT_ROLE: Record<string, Role> = {
  pebble_sling: 'sniper', tin_halberd: 'splash', copper_digger: 'economy', chime_scout: 'control',
  frost_prism: 'control', bolt_gear: 'splash', mortar_pigeon: 'splash', banner_drummer: 'support',
  obsidian_hammer: 'control', sun_dialer: 'support', ember_piper: 'boss',
  chronos_owl: 'support', magma_anvil: 'splash', silver_gambit: 'boss',
  myth_tempest_rook: 'splash', myth_glacier_king: 'control', myth_solar_alchemist: 'boss', myth_dice_sovereign: 'boss',
};

/** Đồng hồ đếm ngược h:mm:ss / mm:ss. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const mmss = `${String(Math.floor(total / 60) % 60).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  return h ? `${h}:${mmss}` : mmss;
}
