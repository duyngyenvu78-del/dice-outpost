// Quỹ Tiền Đồn: 10 mốc Wave, mốc Chuỗi Thắng và mốc Vô Tận. Nhánh Miễn Phí song song Quỹ Hoàng Gia.
import { grant, mergeBundle, emptyBundle, type MetaSave, type RewardBundle } from './meta.ts';

export const FUND_SKU = 'wave_fund';

export interface FundSave extends MetaSave {
  bestWave: number;
  totalClears: number;
  bestStreak: number;
  purchases: string[];
  /** "f:w5" = nhánh miễn phí mốc w5, "p:w5" = nhánh Hoàng Gia. */
  fundClaimed: string[];
}

export interface FundStep {
  id: string;
  kind: 'wave' | 'streak' | 'clears';
  target: number;
  free: RewardBundle;
  paid: RewardBundle;
}

const gift = (coins: number, gems: number, extra: Partial<RewardBundle> = {}): RewardBundle => ({ coins, gems, shards: {}, ...extra });
const step = (kind: FundStep['kind'], target: number, free: RewardBundle, paid: RewardBundle): FundStep => ({ id: `${kind[0]}${target}`, kind, target, free, paid });

const WAVE_STEPS: FundStep[] = [
  step('wave', 5, gift(200, 0), gift(0, 150)),
  step('wave', 10, gift(0, 0, { spins: 1 }), gift(0, 200)),
  step('wave', 15, gift(0, 0, { keys: { stone: 1 } }), gift(0, 200, { spins: 3 })),
  step('wave', 20, gift(400, 0), gift(0, 250, { relics: { relic_ally_gear: 2 } })),
  step('wave', 25, gift(0, 0, { spins: 2 }), gift(0, 300)),
  step('wave', 30, gift(0, 0, { keys: { jade: 1 } }), gift(0, 300, { keys: { royal: 1 } })),
  step('wave', 35, gift(600, 0), gift(0, 350, { relics: { relic_forge_seal: 3 } })),
  step('wave', 40, gift(0, 0, { spins: 2 }), gift(0, 400, { spins: 5 })),
  step('wave', 45, gift(0, 20), gift(0, 450, { relics: { relic_bastion_pulse: 4 } })),
  step('wave', 50, gift(0, 0, { keys: { royal: 1 } }), gift(0, 600, { keys: { royal: 3 }, relics: { relic_ivory_crown: 6 } })),
];
const STREAK_STEPS: FundStep[] = [
  step('streak', 3, gift(0, 0, { spins: 2 }), gift(0, 200)),
  step('streak', 5, gift(0, 0, { keys: { jade: 1 } }), gift(0, 250)),
  step('streak', 10, gift(0, 30), gift(0, 400, { keys: { royal: 1 } })),
];
export const ENDLESS_EVERY = 5;
/** Mốc Vô Tận: mỗi 5 trận thắng; chỉ hiện các mốc đã đạt và mốc kế tiếp. */
const endlessStep = (n: number): FundStep => step('clears', n * ENDLESS_EVERY, gift(500, 0, { spins: 1 }), gift(0, 150, { spins: 2 }));

export const fundSteps = (save: FundSave): FundStep[] =>
  [...WAVE_STEPS, ...STREAK_STEPS, ...Array.from({ length: Math.floor(save.totalClears / ENDLESS_EVERY) + 1 }, (_, i) => endlessStep(i + 1))];

export const fundProgress = (save: FundSave, kind: FundStep['kind']): number =>
  (kind === 'wave' ? save.bestWave : kind === 'streak' ? save.bestStreak : save.totalClears);
export const hasFund = (save: FundSave): boolean => save.purchases.includes(FUND_SKU);
export const fundKey = (id: string, paid: boolean): string => `${paid ? 'p' : 'f'}:${id}`;

export function canClaimFund(save: FundSave, s: FundStep, paid: boolean): boolean {
  return fundProgress(save, s.kind) >= s.target && (!paid || hasFund(save)) && !save.fundClaimed.includes(fundKey(s.id, paid));
}

/** Nhận một mốc, hoặc mọi mốc đang chờ khi không truyền `only`. */
export function claimFund(save: FundSave, only?: { id: string; paid: boolean }): RewardBundle | null {
  const gain = emptyBundle();
  let any = false;
  for (const s of fundSteps(save)) {
    for (const paid of [false, true]) {
      if ((only && (only.id !== s.id || only.paid !== paid)) || !canClaimFund(save, s, paid)) continue;
      const reward = paid ? s.paid : s.free;
      grant(save, reward);
      mergeBundle(gain, reward);
      save.fundClaimed = [...save.fundClaimed, fundKey(s.id, paid)];
      any = true;
    }
  }
  return any ? gain : null;
}

export const anyFundClaimable = (save: FundSave): boolean => fundSteps(save).some((s) => canClaimFund(save, s, false) || canClaimFund(save, s, true));
