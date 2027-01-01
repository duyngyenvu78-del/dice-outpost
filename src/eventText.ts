// "Nhật Ký May Rủi": chỉ giữ các pha đáng kể, mỗi dòng kèm icon cùng nét vẽ với sân.
import { BOUNTIES } from './game/bounties.ts';
import { getUnit } from './game/units.ts';
import { getEnemy } from './game/waves.ts';
import type { Side, SimEvent, UnitRarity } from './game/types.ts';
import type { IconName } from './render/icons.ts';

export interface FeedEntry {
  id: number;
  text: string;
  unitId?: string;
  icon?: IconName;
  tone: UnitRarity | 'info' | 'danger';
}

type Line = Omit<FeedEntry, 'id'>;

const who = (side: Side) => (side === 'player' ? 'Bạn' : 'Đồng Đội');
const EMOTES = { lucky_pull: 'Vận đỏ quá!', forged_mythic: 'Rèn được Thần rồi!', danger_cap: 'Quái đông quá!', boss_down: 'Hạ Boss rồi!' };
const DICE = { nuke: 'nổ bạo kích', haste: 'tăng tốc toàn sân', jackpot: 'mưa Xu & Đá' };

export function feedLine(e: SimEvent): Line | null {
  const unitLine = (unitId: string, text: string): Line => ({ unitId, text, tone: getUnit(unitId).rarity });
  switch (e.type) {
    case 'summon': {
      const rarity = getUnit(e.unitId).rarity;
      if (rarity === 'common' || (e.side === 'ally' && rarity === 'rare')) return null;
      return unitLine(e.unitId, `${who(e.side)} triệu hồi ${getUnit(e.unitId).name}`);
    }
    case 'merge': return unitLine(e.unitId, `${who(e.side)} hợp nhất ra ${getUnit(e.unitId).name}`);
    case 'gamble_hit': return unitLine(e.unitId, `${who(e.side)} cược trúng ${getUnit(e.unitId).name}${e.pity ? ' (bảo hiểm)' : ''}`);
    case 'gamble_miss':
      if (e.side !== 'player') return null;
      return { icon: 'die', tone: 'info', text: e.unitId ? `Cược xịt, nhận ${getUnit(e.unitId).name}` : `Cược xịt, hoàn ${e.coins} Xu` };
    case 'forge_mythic': return unitLine(e.unitId, `${who(e.side)} RÈN ${getUnit(e.unitId).name}!`);
    case 'dice_roll': return { icon: 'die', tone: 'mythic', text: `Xúc xắc của ${who(e.side)}: ${DICE[e.outcome]}` };
    case 'boss_spawn': return { icon: 'anvil', tone: 'danger', text: `${e.mini ? 'Mini-Boss' : 'Boss'} ${getEnemy(e.enemyId).name} xuất hiện` };
    case 'boss_clear': return { icon: 'trophy', tone: 'legendary', text: `Hạ ${getEnemy(e.enemyId).name}` };
    case 'bounty_complete':
      if (e.side !== 'player') return null;
      return { icon: 'scroll', tone: 'info', text: `Xong "${BOUNTIES.find((b) => b.id === e.bountyId)?.name}"` };
    case 'ai_emote': return { icon: 'book', tone: 'info', text: `Đồng Đội: ${EMOTES[e.emote]}` };
    case 'wave_start': return e.wave % 10 === 1 && e.wave > 1 ? { icon: 'up', tone: 'info', text: `Sang chặng ${e.stage} · wave ${e.wave}` } : null;
    case 'cap_warning': return { icon: 'broken', tone: 'danger', text: `${e.level === 'critical' ? 'NGUY KỊCH' : 'Cảnh báo'}: ${e.alive}/100 quái` };
    case 'revive': return { icon: 'stone', tone: 'rare', text: `Đẩy lùi & đóng băng, xóa ${e.removed} quái` };
    default: return null;
  }
}
