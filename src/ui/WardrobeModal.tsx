// Tủ Đồ: xem trước trên sân khấu, mặc lẻ hoặc cả bộ, mặc định / phối ngẫu nhiên.
import { useState } from 'react';
import { SKINS, activeLoadout, ownedCount, wear, type SkinSlot } from '../game/shop.ts';
import type { DailySave } from '../meta/daily.ts';
import { t } from '../i18n/index.ts';
import { FitText } from './FitText.tsx';
import { ComboList, SkinGrid, type SkinActions } from './SkinCards.tsx';
import { SkinPreviewStage } from './SkinPreviewStage.tsx';

export type WardrobeTab = 'combo' | SkinSlot;
export const WARDROBE_TABS: WardrobeTab[] = ['combo', 'mascot', 'dice', 'board', 'mythic', 'fx', 'frame'];

interface Props extends Omit<SkinActions, 'onPreview'> {
  save: DailySave;
  today: string;
  initialTab?: WardrobeTab;
  reduced: boolean;
  onReset: () => void;
  onRandom: () => void;
  onClose: () => void;
}

/** Dải lọc cuộn ngang: đưa mục đang chọn vào tầm nhìn. */
export function showActive(strip: HTMLDivElement | null): void {
  const on = strip?.querySelector<HTMLElement>('.on');
  if (strip && on) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.clientWidth) / 2;
}

export function WardrobeModal({ save, today, initialTab = 'combo', reduced, onReset, onRandom, onClose, ...actions }: Props) {
  const [tab, setTab] = useState<WardrobeTab>(initialTab);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [preview, setPreview] = useState<string[]>([]);
  const loadout = activeLoadout(save, today);
  for (const id of preview) wear(loadout, id);
  // Mặc / mua xong thì sân khấu quay về đúng bộ đang mặc.
  const done = <A extends unknown[]>(run: (...args: A) => void) => (...args: A) => { setPreview([]); run(...args); };
  const shared = {
    save, today, filter: ownedOnly ? 'owned' as const : 'all' as const, onPreview: setPreview, onEquip: done(actions.onEquip), onBuy: done(actions.onBuy),
    onTrial: done(actions.onTrial), onCombo: done(actions.onCombo), onBuyCombo: actions.onBuyCombo,
  };
  return (
    <div className="veil wardrobe-veil" onClick={onClose}>
      <section className="wardrobe frame" role="dialog" aria-modal="true" aria-label={t('wardrobe.title')} onClick={(e) => e.stopPropagation()}>
        <header>
          <span className="tally">{ownedCount(save)}/{SKINS.length}</span>
          <h2>{t('wardrobe.title')}</h2>
          <button className="close" data-back onClick={onClose} aria-label={t('common.close')}>✕</button>
        </header>
        <SkinPreviewStage loadout={loadout} reduced={reduced} focus={preview} />
        <div className="segments scrolls" role="tablist" ref={showActive}>
          {WARDROBE_TABS.map((id) => (
            <button key={id} role="tab" aria-selected={tab === id} data-tab={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
              {t(`wardrobe.${id}`)}
            </button>
          ))}
        </div>
        <div className="toggle">
          <button className={ownedOnly ? 'on' : ''} onClick={() => setOwnedOnly(true)}><FitText text={t('wardrobe.owned')} /></button>
          <button className={ownedOnly ? '' : 'on'} onClick={() => setOwnedOnly(false)}><FitText text={t('wardrobe.all')} /></button>
        </div>
        <div className="scroller">
          {tab === 'combo' ? <ComboList {...shared} /> : <SkinGrid {...shared} slot={tab} />}
          <p className="note fair">{t('skin.fair')}</p>
        </div>
        <footer>
          <button className="btn" onClick={done(onReset)}><FitText text={t('wardrobe.reset')} /></button>
          <button className="btn gold" onClick={done(onRandom)}><FitText text={t('wardrobe.random')} /></button>
        </footer>
      </section>
    </div>
  );
}
