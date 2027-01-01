import { BOUNTIES } from './game/bounties.ts';
import { getUnit } from './game/units.ts';
import { getEnemy } from './game/waves.ts';
import type { Side, SimEvent } from './game/types.ts';

const who = (side: Side) => (side === 'player' ? 'Bạn' : 'AI');
const EMOTES = { lucky_pull: 'vận đỏ! 🎲', forged_mythic: 'rèn được Thần Thoại! ✨', danger_cap: 'quái đông quá! ⚠️', boss_down: 'hạ Boss rồi! 💥' };
const DICE = { nuke: 'nổ bạo kích', haste: 'tăng tốc toàn sân', jackpot: 'mưa Xu & Đá' };

/** Một dòng log cho mỗi sự kiện; tên sự kiện giữ nguyên để đối chiếu khi gắn VFX/SFX. */
export function eventText(e: SimEvent): string {
  const head = `${e.type} · `;
  switch (e.type) {
    case 'wave_start': return `${head}wave ${e.wave} (chặng ${e.stage})`;
    case 'summon': return `${head}${who(e.side)}: ${getUnit(e.unitId).name}`;
    case 'merge': return `${head}${who(e.side)}: ${getUnit(e.fromId).name} → ${getUnit(e.unitId).name}`;
    case 'gamble_hit': return `${head}${who(e.side)}: ${getUnit(e.unitId).name}${e.pity ? ' (bảo hiểm)' : ''}`;
    case 'gamble_miss': return `${head}${who(e.side)}: ${e.unitId ? `nhận ${getUnit(e.unitId).name}` : `+${e.coins} Xu`}`;
    case 'forge_mythic': return `${head}${who(e.side)}: ${getUnit(e.unitId).name}`;
    case 'sell': return `${head}${who(e.side)}: ${getUnit(e.unitId).name} (+${e.coins} Xu, +${e.stones} Đá)`;
    case 'upgrade': return `${head}${who(e.side)}: ${e.track} cấp ${e.level}`;
    case 'move': return `${head}${who(e.side)}: ô ${e.from + 1} → ${e.to + 1}`;
    case 'dice_roll': return `${head}${who(e.side)}: ${DICE[e.outcome]}`;
    case 'boss_spawn': return `${head}${getEnemy(e.enemyId).name}${e.timeLimit ? ` (${e.timeLimit}s)` : ''}`;
    case 'boss_clear': return `${head}${getEnemy(e.enemyId).name}`;
    case 'bounty_complete': return `${head}${who(e.side)}: ${BOUNTIES.find((b) => b.id === e.bountyId)?.name} (+${e.coins} Xu, +${e.stones} Đá)`;
    case 'cap_warning': return `${head}${e.level === 'critical' ? 'NGUY KỊCH' : 'cảnh báo'} ${e.alive} quái`;
    case 'ai_emote': return `${head}AI: ${EMOTES[e.emote]}`;
    case 'revive': return `${head}xóa ${e.removed} quái${e.bonusTime ? `, +${e.bonusTime}s Boss` : ''}`;
    case 'match_win': return `${head}THẮNG ở wave ${e.wave}`;
    case 'match_lose': return `${head}THUA wave ${e.wave} — ${e.reason === 'overrun' ? 'tràn quái' : 'hết giờ Boss'}`;
  }
}
