// Bùa Cổ Vật: 3 ô trang bị phát sáng + 12 bùa; chạm bùa để trang bị/nâng cấp.
import { useState } from 'react';
import { RelicIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import { RELICS, RELIC_MAX_LEVEL, RELIC_SLOTS, canUpgradeRelic, getRelic, relicCost, relicValue, toggleRelic, upgradeRelic } from '../../game/relics.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import type { SaveData } from '../../storage.ts';
import { Dialog } from '../../ui/Dialog.tsx';
import { relicName } from '../../ui/Rewards.tsx';

export const relicDesc = (id: string, level: number): string => t(`relic.${id}.desc` as MessageKey, { v: relicValue(id, level || 1) });

export function RelicsView({ save, run, say }: { save: SaveData; run: <T>(change: (save: SaveData) => T) => T; say: (message: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const level = picked ? save.relicLevels[picked] ?? 0 : 0;
  const cost = picked ? relicCost(level) : null;
  const worn = picked ? save.equippedRelics.includes(picked) : false;
  return (
    <>
      <div className="felt relic-slots">
        {Array.from({ length: RELIC_SLOTS }, (_, i) => {
          const id = save.equippedRelics[i];
          return id ? (
            <button key={i} className="relic-slot on" onClick={() => setPicked(id)}>
              <RelicIcon id={id} rarity={getRelic(id)!.rarity} size={58} /><b>{relicName(id)}</b>
            </button>
          ) : (
            <span key={i} className="relic-slot"><i>+</i><b>{t('relics.slot')}</b></span>
          );
        })}
      </div>
      <p className="note">{t('relics.hint')}</p>
      <ul className="unit-grid relics">
        {RELICS.map((r) => {
          const own = save.relicLevels[r.id] ?? 0;
          const need = relicCost(own)?.shards;
          const have = save.relicShards[r.id] ?? 0;
          return (
            <li key={r.id}>
              <button data-relic={r.id} className={`unit-card r-${r.rarity}${own ? '' : ' unowned'}${canUpgradeRelic(save, r.id) ? ' upgradable' : ''}${save.equippedRelics.includes(r.id) ? ' worn-relic' : ''}`}
                onClick={() => setPicked(r.id)}>
                <em>{own ? t('cards.level', { n: own }) : t('relics.locked')}</em>
                <RelicIcon id={r.id} rarity={r.rarity} size={56} />
                <b>{relicName(r.id)}</b>
                <span className="shardbar"><i style={{ width: `${own >= RELIC_MAX_LEVEL ? 100 : need ? Math.min(100, (have / need) * 100) : 0}%` }} />
                  <span>{own >= RELIC_MAX_LEVEL ? t('battle.max') : need ? `${have}/${need}` : '0/1'}</span></span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="note">{t('relics.source')}</p>
      {picked && (
        <Dialog title={relicName(picked)} onClose={() => setPicked(null)} className="relic-modal">
          <div className="felt relic-hero">
            <RelicIcon id={picked} rarity={getRelic(picked)!.rarity} size={96} />
            <span>{t(`rarity.${getRelic(picked)!.rarity}`)} · {level ? t('cards.level', { n: level }) : t('relics.locked')}</span>
            <p>{relicDesc(picked, level)}</p>
            {cost && level > 0 && <p className="next">→ {relicDesc(picked, level + 1)}</p>}
          </div>
          {level === 0 ? <p className="note">{t('relics.source')}</p> : (
            <>
              <button className="btn teal wide equip" onClick={() => { if (!run((s) => toggleRelic(s, picked))) say(t('relics.full')); else setPicked(null); }}>
                {t(worn ? 'relics.unequip' : 'relics.equip')}
              </button>
              {cost ? (
                <button className="btn gold wide upgrade-relic" disabled={!canUpgradeRelic(save, picked)} onClick={() => run((s) => upgradeRelic(s, picked))}>
                  {t('card.upgrade')}<span className="price"><GameIcon name="shard" size={18} />{save.relicShards[picked] ?? 0}/{cost.shards}<GameIcon name="coin" size={18} />{cost.coins}</span>
                </button>
              ) : <button className="btn wide" disabled>{t('card.max')}</button>}
            </>
          )}
        </Dialog>
      )}
    </>
  );
}
