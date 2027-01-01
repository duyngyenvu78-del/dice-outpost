// 3 kiểu người chơi mô phỏng. Chỉ dùng action công khai của lõi game.
import { AI_PROFILES, aiThink } from '../src/game/ai.ts';
import {
  canMerge, firstEmptyCell, forgeMythic, gamble, merge, sell, summon, summonCost, upgrade,
} from '../src/game/sim.ts';
import { RECIPES } from '../src/game/recipes.ts';
import { getUnit } from '../src/game/units.ts';

/** Người chơi giỏi: nghĩ nhanh hơn AI đồng đội, giữ Thợ Đào và nguyên liệu, rèn sớm. */
const SMART = { ...AI_PROFILES.balanced, thinkInterval: 0.6, diggerTarget: 4, upgradeBias: 2, mythicCopies: 4, forgeDeadline: 30 };

export const BOTS = {
  afk: { label: 'AFK', interval: Infinity, think() {} },
  casual: {
    label: 'Casual',
    interval: 1.8,
    think(state, turn) {
      const side = state.sides.player;
      side.board.forEach((cell, i) => { if (canMerge(cell)) merge(state, 'player', i); });
      if (firstEmptyCell(side.board) < 0) {
        const i = side.board.findIndex((c) => c.unitId && getUnit(c.unitId).rarity === 'common');
        if (i >= 0) sell(state, 'player', i);
      }
      // Nâng cấp đều tay: cứ vài lượt lại dành Xu nâng một lần.
      if (turn % 5 === 0) upgrade(state, 'player', 'common_rare');
      for (let n = 0; n < 2 && side.coins >= summonCost(side); n++) summon(state, 'player');
      if (turn % 4 === 0) gamble(state, 'player', 'safe');
      if (turn % 15 === 0) { upgrade(state, 'player', 'legendary_mythic'); upgrade(state, 'player', 'epic'); }
      // Ít canh công thức: lâu lâu mới mở bảng rèn.
      if (turn % 100 === 0) RECIPES.some((r) => forgeMythic(state, 'player', r.id).ok);
    },
  },
  smart: { label: 'Smart', interval: SMART.thinkInterval, think(state) { aiThink(state, 'player', SMART); } },
};
