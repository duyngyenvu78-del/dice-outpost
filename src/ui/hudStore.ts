// Phần quà "đang bay": TopBar hiện `giá trị thật − đang giữ`, mỗi hạt đáp đích thì nhả ra một phần.
import type { HudTarget } from './loot.ts';

export function createHudStore() {
  const held: Record<HudTarget, number> = { coins: 0, gems: 0, keys: 0, avatar: 0 };
  const listeners = new Set<() => void>();
  return {
    get: (target: HudTarget): number => held[target],
    add(target: HudTarget, amount: number): void {
      held[target] = Math.max(0, held[target] + amount);
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
export type HudStore = ReturnType<typeof createHudStore>;
