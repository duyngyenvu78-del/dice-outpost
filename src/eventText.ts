// "Nhật Ký May Rủi": chỉ giữ các pha đáng kể, mỗi dòng kèm icon cùng nét vẽ với sân.
import { getUnit } from './game/units.ts';
import type { Side, SimEvent, UnitRarity } from './game/types.ts';
import { t, type MessageKey } from './i18n/index.ts';
import type { IconName } from './render/icons.ts';

export interface FeedEntry {
  id: number;
  text: string;
  unitId?: string;
  icon?: IconName;
  tone: UnitRarity | 'info' | 'danger';
}

type Line = Omit<FeedEntry, 'id'>;

const who = (side: Side) => t(side === 'player' ? 'feed.you' : 'feed.ally');
const unitName = (id: string) => t(`unit.${id}.name` as MessageKey);
const enemyName = (id: string) => t(`enemy.${id}` as MessageKey);

export function feedLine(e: SimEvent): Line | null {
  const unitLine = (unitId: string, text: string): Line => ({ unitId, text, tone: getUnit(unitId).rarity });
  const sided = (key: MessageKey, side: Side, unitId: string) => unitLine(unitId, t(key, { who: who(side), unit: unitName(unitId) }));
  switch (e.type) {
    case 'summon': {
      const rarity = getUnit(e.unitId).rarity;
      if (rarity === 'common' || (e.side === 'ally' && rarity === 'rare')) return null;
      return sided('feed.summon', e.side, e.unitId);
    }
    case 'merge': return sided('feed.merge', e.side, e.unitId);
    case 'gamble_hit': return sided(e.pity ? 'feed.gamblePity' : 'feed.gamble', e.side, e.unitId);
    case 'gamble_miss':
      if (e.side !== 'player') return null;
      return { icon: 'die', tone: 'info', text: e.unitId ? t('feed.missUnit', { unit: unitName(e.unitId) }) : t('feed.missCoins', { n: e.coins }) };
    case 'forge_mythic': return sided('feed.forge', e.side, e.unitId);
    case 'dice_roll': return { icon: 'die', tone: 'mythic', text: t('feed.dice', { who: who(e.side), result: t(`feed.${e.outcome}`) }) };
    case 'boss_spawn': return { icon: 'anvil', tone: 'danger', text: t(e.mini ? 'feed.miniSpawn' : 'feed.bossSpawn', { name: enemyName(e.enemyId) }) };
    case 'boss_clear': return { icon: 'trophy', tone: 'legendary', text: t('feed.bossClear', { name: enemyName(e.enemyId) }) };
    case 'bounty_complete':
      if (e.side !== 'player') return null;
      return { icon: 'scroll', tone: 'info', text: t('feed.bounty', { name: t(`bounty.${e.bountyId}.name` as MessageKey) }) };
    case 'ai_emote': return { icon: 'book', tone: 'info', text: t('feed.emote', { text: t(`emote.${e.emote}`) }) };
    case 'wave_start': return e.wave % 10 === 1 && e.wave > 1 ? { icon: 'up', tone: 'info', text: t('feed.stage', { stage: e.stage, wave: e.wave }) } : null;
    case 'cap_warning': return { icon: 'broken', tone: 'danger', text: t(e.level === 'critical' ? 'feed.critical' : 'feed.warning', { n: e.alive }) };
    case 'revive': return { icon: 'stone', tone: 'rare', text: t('feed.revive', { n: e.removed }) };
    case 'relic_proc': return { icon: 'shield', tone: 'epic', text: t('feed.relic', { name: t(`relic.${e.relic}.name` as MessageKey) }) };
    default: return null;
  }
}
