// Link test ?fxDemo=…: mua / nhận thử trên bản save trong bộ nhớ (không bao giờ ghi xuống máy).
import { grant, type RewardBundle } from '../game/meta.ts';
import { PIGGY_CAP } from '../game/outpost.ts';
import type { SaveData } from '../storage.ts';
import { withLoot } from './loot.ts';
import type { RewardFx } from './RewardFxProvider.tsx';

export const FX_DEMOS = ['bundle', 'vip', 'coins', 'crack', 'quick'] as const;
export type FxDemo = (typeof FX_DEMOS)[number];

interface Tools {
  run: <T>(change: (save: SaveData) => T) => T;
  /** Qua đúng cửa chặn mua hàng: bản không bán được thì không làm gì. */
  deliver: (sku: string) => unknown;
  fx: RewardFx;
  today: string;
}

const QUICK: RewardBundle[] = [
  { coins: 350, gems: 0, shards: {} },
  { coins: 0, gems: 40, shards: {}, keys: { jade: 2 } },
  { coins: 200, gems: 15, shards: { chronos_owl: 3 }, spins: 2 },
];

export function runFxDemo(demo: FxDemo, { run, deliver, fx }: Tools): void {
  if (demo === 'bundle') deliver('bundle_lantern');
  else if (demo === 'vip') deliver('monthly_vip');
  else if (demo === 'coins') {
    run((s) => { s.purchases = [...new Set([...s.purchases.filter((p) => p !== 'starter_3'), 'starter_1', 'starter_2'])]; });
    deliver('starter_3');
  } else if (demo === 'crack') {
    run((s) => { s.piggy = { ...PIGGY_CAP }; });
    deliver('piggy_royal');
  } else {
    QUICK.forEach((bundle, i) => window.setTimeout(() => {
      const { items } = withLoot(run, (s: SaveData) => grant(s, bundle));
      const buttons = document.querySelectorAll('.rail button, .sortie, .station');
      fx.burstQuickReward(items, buttons[[0, 5, 7][i]!] ?? buttons[0]);
    }, 700 + i * 900));
  }
}
