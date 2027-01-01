// 5 chặng: quà Vượt Chặng lần đầu và hồ sơ Boss. Thuần TS, đọc từ waves.ts.
import { emptyBundle, grant, type ChestTier, type MetaSave, type RewardBundle } from './meta.ts';
import { ENEMY_BY_ID, WAVES, WAVE_TUNING } from './waves.ts';

export interface StageSave extends MetaSave {
  bestWave: number;
  totalClears: number;
  claimedStageMilestones: number[];
}

export interface StageReward {
  coins: number;
  gems: number;
  keys: Partial<Record<ChestTier, number>>;
  shards: Record<string, number>;
}

export const STAGE_REWARDS: readonly StageReward[] = [
  { coins: 500, gems: 30, keys: { stone: 1 }, shards: {} },
  { coins: 900, gems: 50, keys: { jade: 1 }, shards: {} },
  { coins: 1400, gems: 80, keys: { jade: 1 }, shards: { sun_dialer: 6 } },
  { coins: 2000, gems: 120, keys: { royal: 1 }, shards: { chronos_owl: 4 } },
  { coins: 3000, gems: 250, keys: { royal: 2 }, shards: { magma_anvil: 8 } },
];

export const stageWaves = (stage: number): [number, number] => [(stage - 1) * 10 + 1, stage * 10];

export const canClaimStage = (save: StageSave, stage: number): boolean =>
  Boolean(STAGE_REWARDS[stage - 1]) && save.bestWave >= stageWaves(stage)[1] && !save.claimedStageMilestones.includes(stage);
export const anyStageClaimable = (save: StageSave): boolean => STAGE_REWARDS.some((_, i) => canClaimStage(save, i + 1));

export function claimStage(save: StageSave, stage: number): RewardBundle | null {
  if (!canClaimStage(save, stage)) return null;
  const reward = STAGE_REWARDS[stage - 1]!;
  const bundle: RewardBundle = { ...emptyBundle(), coins: reward.coins, gems: reward.gems, keys: { ...reward.keys }, shards: { ...reward.shards } };
  grant(save, bundle);
  save.claimedStageMilestones = [...save.claimedStageMilestones, stage];
  return bundle;
}

export interface BossEntry {
  id: string;
  kind: 'boss' | 'miniboss';
  stage: number;
  wave: number;
  /** Giây; 0 = không đếm giờ. */
  limit: number;
  /** Số vạch máu 1–5 (so trong cùng loại). */
  bars: number;
  /** Gợi ý khắc chế theo chỉ số thật của quái. */
  counter: 'armor' | 'speed' | 'burst';
}

export const BOSS_DOSSIER: readonly BossEntry[] = WAVES.flatMap((w) => {
  const id = w.bossId ?? w.miniBossId;
  if (!id) return [];
  const foe = ENEMY_BY_ID.get(id)!;
  return [{
    id, kind: w.bossId ? 'boss' as const : 'miniboss' as const, stage: w.stage, wave: w.index,
    limit: w.bossTimeLimit ?? 0, bars: w.stage,
    counter: foe.armor >= 0.25 ? 'armor' as const : foe.speed >= 0.7 ? 'speed' as const : 'burst' as const,
  }];
});

/** Đã hạ = đi qua được wave đó; wave cuối cần thắng trận. */
export function bossState(save: Pick<StageSave, 'bestWave' | 'totalClears'>, wave: number): 'slain' | 'met' | 'unseen' {
  if (save.totalClears > 0 || save.bestWave > wave) return 'slain';
  return save.bestWave === wave ? 'met' : 'unseen';
}

/** Cổng chặng (wave 30, 40) có máu dày hơn hẳn. */
export const isGateBoss = (wave: number): boolean => (wave === 30 && WAVE_TUNING.gateBossHp > 1) || (wave === 40 && WAVE_TUNING.lateGateBossHp > 1);
