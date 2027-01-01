// Chi tiết Thẻ Bài: sprite trên bệ nỉ, chỉ số Trước → Sau, mốc tinh luyện và nút nâng cấp.
import { useState } from 'react';
import { GameIcon, UnitIcon } from '../components/Icon.tsx';
import { CARD_MAX_LEVEL, CARD_MILESTONES, cardDps, cardLevel, upgradeBlock, upgradeCardCost, type PayWith } from '../game/meta.ts';
import { getUnit } from '../game/units.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { UNIT_ROLE } from '../meta/progress.ts';
import { ShardBar } from '../screens/tabs/CardsTab.tsx';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { FitText } from './FitText.tsx';
import { unitName } from './Rewards.tsx';

const FAIL: Record<string, MessageKey> = { shards: 'card.needShards', coins: 'fail.not_enough_coins', gems: 'fail.not_enough_stones' };
const milestoneName = (level: number) => t(`card.m${level}` as MessageKey);

interface Props {
  save: SaveData;
  unitId: string;
  onUpgrade: (pay: PayWith) => void;
  onClose: () => void;
}

export function CardDetailModal({ save, unitId, onUpgrade, onClose }: Props) {
  const unit = getUnit(unitId);
  const level = cardLevel(save, unitId);
  const cost = upgradeCardCost(unitId, level);
  const have = save.cardShards[unitId] ?? 0;
  const [startLevel] = useState(level);
  const reached = [...CARD_MILESTONES].reverse().find((m) => level >= m);
  const blockShards = upgradeBlock(save, unitId, 'shards');
  const blockGems = upgradeBlock(save, unitId, 'gems');
  const stats: [string, number, number][] = [
    ['DPS', Math.round(cardDps(unitId, level)), Math.round(cardDps(unitId, level + 1))],
    [t('codex.range'), unit.attack.range, unit.attack.range],
    [t('codex.rate'), unit.attack.rate, unit.attack.rate],
  ];
  return (
    <Dialog title={unitName(unitId)} onClose={onClose} className={`card-detail r-${unit.rarity}`}>
      <div className="felt pedestal">
        <span className="halo-ring" />
        {/* key đổi theo cấp để chạy lại hiệu ứng lóe sáng */}
        <span key={level} className={`hero${level > startLevel ? ' levelup' : ''}`}><UnitIcon id={unitId} size={104} /></span>
        <i className="plinth" />
        <span className="lv">{t('cards.level', { n: level })}{reached ? ` · ${milestoneName(reached)}` : ''}</span>
      </div>
      <p className="note"><b>{t(`rarity.${unit.rarity}`)} · {t(`role.${UNIT_ROLE[unitId]!}`)}</b><br />{t(`unit.${unitId}.desc` as MessageKey)}</p>
      <dl className="compare">
        {stats.map(([name, before, after]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{before}{cost && after !== before && <> <span aria-hidden>→</span> <b>{after}</b></>}</dd>
          </div>
        ))}
      </dl>
      <ol className="milestones" aria-label={t('card.milestones')}>
        {CARD_MILESTONES.map((m) => (
          <li key={m} className={level >= m ? 'done' : ''} title={milestoneName(m)}><b>{m}</b><FitText text={milestoneName(m)} /></li>
        ))}
      </ol>
      {cost ? (
        <>
          <div className="need">
            <GameIcon name="shard" size={24} />
            <ShardBar have={have} need={cost.shards} ready={blockShards === null} />
          </div>
          <button className="btn gold wide upgrade-btn" disabled={blockShards !== null} onClick={() => onUpgrade('shards')}>
            {t('card.upgrade')}<span className="price"><GameIcon name="coin" size={22} />{cost.coins}</span>
          </button>
          {cost.gems > 0 && (
            <button className="btn teal wide upgrade-btn" disabled={blockGems !== null} onClick={() => onUpgrade('gems')}>
              {t('card.upgradeGems')}<span className="price"><GameIcon name="stone" size={20} />{cost.gems}<GameIcon name="coin" size={20} />{cost.coins}</span>
            </button>
          )}
          {blockShards && blockGems && <p className="hint">{t(FAIL[blockShards]!)}</p>}
        </>
      ) : <p className="maxed"><GameIcon name="star" size={28} />{t('card.max')} · {CARD_MAX_LEVEL}</p>}
    </Dialog>
  );
}
