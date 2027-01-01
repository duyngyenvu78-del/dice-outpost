// Mục Skin: Điểm Sưu Tập, sân khấu xem trước, danh sách theo loại.
import { useState } from 'react';
import { GameIcon } from '../../components/Icon.tsx';
import { COLLECTOR_TRACK, activeLoadout, claimCollector, collectorPoints, wear } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { ComboList, SkinGrid, SkinThumb } from '../../ui/SkinCards.tsx';
import { SkinPreviewStage } from '../../ui/SkinPreviewStage.tsx';
import { WARDROBE_TABS, showActive, type WardrobeTab } from '../../ui/WardrobeModal.tsx';
import type { ShopProps } from './ShopTab.tsx';

export function SkinsView({ save, today, reduced, run, say, onWardrobe, actions }: ShopProps) {
  const [tab, setTab] = useState<WardrobeTab>('combo');
  const [preview, setPreview] = useState<string[]>([]);
  const loadout = activeLoadout(save, today);
  for (const id of preview) wear(loadout, id);
  const points = collectorPoints(save);
  const top = COLLECTOR_TRACK.at(-1)!.points;
  const done = <A extends unknown[]>(act: (...args: A) => void) => (...args: A) => { setPreview([]); act(...args); };
  const shared = {
    save, today, onPreview: setPreview, onEquip: done(actions.onEquip), onBuy: done(actions.onBuy),
    onTrial: done(actions.onTrial), onCombo: done(actions.onCombo), onBuyCombo: actions.onBuyCombo,
  };
  return (
    <>
      <section className="felt collector">
        <p><span>{t('collector.title')}</span><b>{points}/{top}</b></p>
        <span className="bar gold"><i style={{ width: `${Math.min(100, (points / top) * 100)}%` }} /></span>
        <ul>
          {COLLECTOR_TRACK.map((step) => {
            const claimed = save.collectorClaimed.includes(step.points);
            const ready = !claimed && points >= step.points;
            return (
              <li key={step.points}>
                <button className={claimed ? 'claimed' : ready ? 'ready' : ''} disabled={!ready}
                  onClick={() => { run((s) => claimCollector(s, step.points)); say(t('shop.got')); }}>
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
      </section>
      <SkinPreviewStage loadout={loadout} reduced={reduced} focus={preview}>
        <button className="btn open-wardrobe" onClick={onWardrobe}><GameIcon name="wardrobe" size={20} />{t('wardrobe.title')}</button>
      </SkinPreviewStage>
      <div className="segments scrolls" ref={showActive}>
        {WARDROBE_TABS.map((id) => (
          <button key={id} data-tab={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {t(id === 'combo' ? 'wardrobe.comboShort' : `wardrobe.${id}`)}
          </button>
        ))}
      </div>
      {tab === 'combo' ? <ComboList {...shared} /> : <SkinGrid {...shared} slot={tab} />}
      <p className="note fair">{t('skin.fair')}</p>
    </>
  );
}
