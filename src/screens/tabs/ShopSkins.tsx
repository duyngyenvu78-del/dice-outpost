// Tủ Skin: sân khấu ghim đỉnh, Điểm Sưu Tập mỏng, lọc theo nhóm và theo sở hữu, khuyến mãi tuần.
import { useState } from 'react';
import { SkinShardIcon } from '../../art/SkinShard.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import { EVENT_SKINS } from '../../meta/daily.ts';
import { COLLECTOR_TRACK, SKIN_OFF, activeLoadout, claimCollector, collectorPoints, wear, weeklySkinDeals } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { ComboList, SkinGrid, SkinThumb, type OwnFilter } from '../../ui/SkinCards.tsx';
import { FitText } from '../../ui/FitText.tsx';
import { SkinPreviewStage } from '../../ui/SkinPreviewStage.tsx';
import { WARDROBE_TABS, showActive, type WardrobeTab } from '../../ui/WardrobeModal.tsx';
import type { ShopProps } from './ShopTab.tsx';

export function SkinsView({ save, today, reduced, earn, onWardrobe, actions }: ShopProps) {
  const [tab, setTab] = useState<WardrobeTab>('combo');
  const [preview, setPreview] = useState<string[]>([]);
  const [filter, setFilter] = useState<OwnFilter>('all');
  const loadout = activeLoadout(save, today);
  for (const id of preview) wear(loadout, id);
  const points = collectorPoints(save);
  const top = COLLECTOR_TRACK.at(-1)!.points;
  const claimable = COLLECTOR_TRACK.some((step) => points >= step.points && !save.collectorClaimed.includes(step.points));
  const done = <A extends unknown[]>(act: (...args: A) => void) => (...args: A) => { setPreview([]); act(...args); };
  const shared = {
    save, today, filter, onPreview: setPreview, onEquip: done(actions.onEquip), onBuy: done(actions.onBuy),
    onTrial: done(actions.onTrial), onCombo: done(actions.onCombo), onBuyCombo: actions.onBuyCombo,
  };
  return (
    <>
      <div className="stage-pin">
      <SkinPreviewStage loadout={loadout} reduced={reduced} focus={preview}>
        <button className="btn open-wardrobe" onClick={onWardrobe}><GameIcon name="wardrobe" size={20} />{t('wardrobe.title')}</button>
      </SkinPreviewStage>
      </div>
      <details className="felt collector" open={claimable}>
        <summary>
          <span>{t('collector.title')}</span>
          <span className="bar gold"><i style={{ width: `${Math.min(100, (points / top) * 100)}%` }} /></span>
          <b>{points}/{top}</b>
        </summary>
        <ul>
          {COLLECTOR_TRACK.map((step) => {
            const claimed = save.collectorClaimed.includes(step.points);
            const ready = !claimed && points >= step.points;
            return (
              <li key={step.points}>
                <button className={claimed ? 'claimed' : ready ? 'ready' : ''} disabled={!ready}
                  onClick={(e) => { earn(e.currentTarget, (s) => claimCollector(s, step.points)); }}>
                  <b>{claimed ? '✓' : step.points}</b>
                  <span><GameIcon name="stone" size={12} />{step.gems}</span>
                  <span>{step.keys > 0 && <><GameIcon name="key" size={12} />{step.keys}</>}</span>
                  {step.skin && <SkinThumb id={step.skin} size={26} />}
                </button>
              </li>
            );
          })}
        </ul>
        <small>{t('collector.hint')}</small>
      </details>
      <div className="segments scrolls" ref={showActive}>
        {WARDROBE_TABS.map((id) => (
          <button key={id} data-tab={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {t(id === 'combo' ? 'wardrobe.comboShort' : `wardrobe.${id}`)}
          </button>
        ))}
      </div>
      <div className="toggle own-filter">
        {(['all', 'missing', 'owned'] as const).map((id) => (
          <button key={id} data-filter={id} className={filter === id ? 'on' : ''} onClick={() => setFilter(id)}><FitText text={t(`wardrobe.${id}`)} /></button>
        ))}
      </div>
      <section className="week-sale event-sale">
        <p className="flash-head"><b>{t('ev.exchange')}</b><span><SkinShardIcon size={15} /> {save.skinShards}</span></p>
        <SkinGrid {...shared} filter="all" slot="dice" only={Object.keys(EVENT_SKINS)} />
      </section>
      {tab === 'combo' ? (
        <>
          <section className="week-sale">
            <p className="flash-head"><b>{t('skin.weekSale')}</b><span>-{SKIN_OFF}%</span></p>
            <SkinGrid {...shared} filter="all" slot="dice" only={weeklySkinDeals(today)} />
          </section>
          <ComboList {...shared} />
        </>
      ) : <SkinGrid {...shared} slot={tab} />}
      <p className="note fair">{t('skin.fair')}</p>
    </>
  );
}
