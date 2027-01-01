// 5 nhiệm vụ nóng trong trận: kích nhịp đầu và giữa trận. Mỗi bên nhận mỗi nhiệm vụ đúng 1 lần.
import type { BountyDef, SideState, SimState, Side } from './types.ts';

export const BOUNTIES: readonly BountyDef[] = [
  { id: 'first_sale', name: 'Phiên chợ đầu', description: 'Bán 1 quân đầu tiên', metric: 'sold', target: 1, coins: 30, stones: 0 },
  { id: 'first_upgrade', name: 'Mài giũa', description: 'Nâng cấp bậc 1 lần', metric: 'upgrades', target: 1, coins: 0, stones: 1 },
  { id: 'full_garrison', name: 'Quân đông', description: 'Có 12 quân trên sân', metric: 'unitsOnBoard', target: 12, coins: 60, stones: 0 },
  { id: 'triple_merge', name: 'Lò hợp nhất', description: 'Hợp nhất 3 lần', metric: 'merges', target: 3, coins: 20, stones: 2 },
  { id: 'first_mythic', name: 'Huyền sử', description: 'Rèn 1 Thần Thoại đầu tiên', metric: 'forged', target: 1, coins: 100, stones: 3 },
];

export function bountyValue(side: SideState, bounty: BountyDef): number {
  if (bounty.metric === 'unitsOnBoard') return side.board.reduce((n, c) => n + (c.unitId ? c.count : 0), 0);
  return side.stats[bounty.metric];
}

export function checkBounties(state: SimState, sideId: Side): void {
  const side = state.sides[sideId];
  for (const bounty of BOUNTIES) {
    if (side.bounties.includes(bounty.id) || bountyValue(side, bounty) < bounty.target) continue;
    side.bounties.push(bounty.id);
    side.coins += bounty.coins;
    side.stones += bounty.stones;
    state.events.push({ type: 'bounty_complete', side: sideId, bountyId: bounty.id, coins: bounty.coins, stones: bounty.stones });
  }
}
