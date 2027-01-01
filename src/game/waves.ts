// 50 wave, 5 chặng. Các hằng số cân bằng nằm hết trong WAVE_TUNING.
import type { EnemyDef, WaveDef, WaveGroup } from './types.ts';

export const WAVE_COUNT = 50;

export const WAVE_TUNING = {
  /** HP chuẩn wave 1. */
  hpBase: 34,
  /** HP tăng: base * (1 + linear*(w-1)) * growth^(đoạn đầu) * lateGrowth^(đoạn cuối). */
  hpLinear: 0.22,
  hpGrowth: 1.143,
  /** Sau wave `knee` HP đổi sang hệ số tăng này. */
  knee: 30,
  lateGrowth: 1.017,
  /** HP quái thường/tinh anh so với HP chuẩn: tạo áp lực trần 100 quái. */
  normalHp: 4.5,
  /** Số quái cơ bản mỗi wave. */
  waveCount: 28,
  /** Hệ số HP riêng của Mini-Boss / Boss. */
  miniBossHp: 14,
  bossHp: 30,
  finalBossHp: 1,
  /** Boss wave 30 và 40 là "cổng chặng": một mình Đồng Đội AI không đủ hỏa lực để qua. */
  gateBossHp: 1.55,
  lateGateBossHp: 1.05,
};

export const ENEMIES: readonly EnemyDef[] = [
  { id: 'sand_crawler', name: 'Bọ Cát', kind: 'normal', hpScale: 1, speed: 1.0, armor: 0, coinReward: 1 },
  { id: 'dune_hopper', name: 'Chuột Nhảy Đụn', kind: 'normal', hpScale: 0.65, speed: 1.55, armor: 0, coinReward: 1 },
  { id: 'clay_brute', name: 'Gã Đất Nung', kind: 'normal', hpScale: 2.1, speed: 0.75, armor: 0.2, coinReward: 2 },
  { id: 'glass_swarm', name: 'Đàn Mảnh Thủy Tinh', kind: 'normal', hpScale: 0.4, speed: 1.2, armor: 0, coinReward: 1 },
  { id: 'brass_sentry', name: 'Lính Đồng Gỉ', kind: 'elite', hpScale: 4.2, speed: 0.85, armor: 0.3, coinReward: 5 },

  { id: 'mini_scarab', name: 'Bọ Hung Cổng', kind: 'miniboss', hpScale: 1, speed: 0.8, armor: 0.1, coinReward: 30 },
  { id: 'mini_twin_horn', name: 'Dê Hai Sừng Đá', kind: 'miniboss', hpScale: 1, speed: 0.9, armor: 0.15, coinReward: 45 },
  { id: 'mini_lantern', name: 'Ma Đèn Lồng', kind: 'miniboss', hpScale: 1, speed: 1.0, armor: 0.15, coinReward: 60 },
  { id: 'mini_anchor', name: 'Rùa Mỏ Neo', kind: 'miniboss', hpScale: 1.15, speed: 0.65, armor: 0.3, coinReward: 75 },
  { id: 'mini_prism', name: 'Nhện Lăng Trụ', kind: 'miniboss', hpScale: 1, speed: 0.95, armor: 0.25, coinReward: 90 },

  { id: 'boss_golem', name: 'Khổng Lồ Sa Thạch', kind: 'boss', hpScale: 1, speed: 0.55, armor: 0.15, coinReward: 80 },
  { id: 'boss_serpent', name: 'Mãng Xà Ngọc Lam', kind: 'boss', hpScale: 1, speed: 0.75, armor: 0.15, coinReward: 110 },
  { id: 'boss_bellkeeper', name: 'Lão Giữ Chuông', kind: 'boss', hpScale: 1, speed: 0.6, armor: 0.25, coinReward: 140 },
  { id: 'boss_mirage', name: 'Cự Tượng Ảo Ảnh', kind: 'boss', hpScale: 1, speed: 0.7, armor: 0.25, coinReward: 170 },
  { id: 'boss_dice_devourer', name: 'Kẻ Nuốt Xúc Xắc', kind: 'boss', hpScale: 1, speed: 0.6, armor: 0.3, coinReward: 200 },
];

export const ENEMY_BY_ID: ReadonlyMap<string, EnemyDef> = new Map(ENEMIES.map((e) => [e.id, e]));

export function getEnemy(id: string): EnemyDef {
  const enemy = ENEMY_BY_ID.get(id);
  if (!enemy) throw new Error(`Không có quái: ${id}`);
  return enemy;
}

const MINI_BOSSES = ['mini_scarab', 'mini_twin_horn', 'mini_lantern', 'mini_anchor', 'mini_prism'];
const BOSSES = ['boss_golem', 'boss_serpent', 'boss_bellkeeper', 'boss_mirage', 'boss_dice_devourer'];

export function waveBaseHp(wave: number): number {
  const t = WAVE_TUNING;
  return Math.round(t.hpBase * (1 + t.hpLinear * (wave - 1)) * Math.pow(t.hpGrowth, Math.min(wave, t.knee) - 1) * Math.pow(t.lateGrowth, Math.max(0, wave - t.knee)));
}

function waveGroups(w: number): WaveGroup[] {
  const total = WAVE_TUNING.waveCount + Math.floor(w * 0.4);
  if (w % 10 === 0) return [{ enemyId: 'sand_crawler', count: Math.floor(total * 0.5) }];
  const pattern = w % 5;
  const elites = w >= 8 ? 1 + Math.floor(w / 16) : 0;
  const groups: WaveGroup[] = [];
  if (pattern === 1) groups.push({ enemyId: 'sand_crawler', count: total });
  else if (pattern === 2) groups.push({ enemyId: 'dune_hopper', count: total });
  else if (pattern === 3) groups.push({ enemyId: 'glass_swarm', count: Math.floor(total * 1.4) });
  else if (pattern === 4) {
    groups.push({ enemyId: 'sand_crawler', count: Math.floor(total * 0.6) });
    groups.push({ enemyId: 'clay_brute', count: Math.floor(total * 0.2) });
  } else {
    groups.push({ enemyId: 'sand_crawler', count: Math.floor(total * 0.7) });
  }
  if (elites > 0) groups.push({ enemyId: 'brass_sentry', count: elites });
  return groups;
}

function makeWave(w: number): WaveDef {
  const stage = Math.floor((w - 1) / 10) + 1;
  const isBoss = w % 10 === 0;
  const isMini = w % 10 === 5;
  const wave: WaveDef = {
    index: w,
    stage,
    groups: waveGroups(w),
    baseHp: waveBaseHp(w),
    spawnInterval: 0.5,
    duration: 20,
    clearCoins: 18 + Math.floor(w * 2),
    clearStones: w % 3 === 0 ? 1 : 0,
  };
  if (isMini) wave.miniBossId = MINI_BOSSES[stage - 1];
  if (isBoss) {
    wave.bossId = BOSSES[stage - 1];
    wave.bossTimeLimit = w === WAVE_COUNT ? 60 : 45;
  }
  return wave;
}

function buildWaves(): WaveDef[] {
  return Array.from({ length: WAVE_COUNT }, (_, i) => makeWave(i + 1));
}

export const WAVES: WaveDef[] = buildWaves();

/** Dựng lại bảng wave sau khi đổi WAVE_TUNING (chỉ dùng cho công cụ cân bằng). */
export function rebuildWaves(): void {
  WAVES.splice(0, WAVES.length, ...buildWaves());
}

export function getWave(index: number): WaveDef {
  const wave = WAVES[index - 1];
  if (!wave) throw new Error(`Không có wave ${index}`);
  return wave;
}

/** HP của quái thủ lĩnh (Mini-Boss/Boss) ở wave w. */
export function leaderHp(w: number, kind: 'miniboss' | 'boss'): number {
  const t = WAVE_TUNING;
  const mul = kind === 'miniboss' ? t.miniBossHp : t.bossHp * (w === WAVE_COUNT ? t.finalBossHp : w === 30 ? t.gateBossHp : w === 40 ? t.lateGateBossHp : 1);
  return Math.round(waveBaseHp(w) * mul);
}
