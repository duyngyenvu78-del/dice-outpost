// Xác nhận mua gói trên bản web: ghi rõ chưa trừ tiền thật.
import { useState } from 'react';
import { UnitIcon } from '../components/Icon.tsx';
import { LEGEND_CHOICES, bundlePrice, getBundle, getProduct, type ShopSave } from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { Dialog } from './Dialog.tsx';
import { PackContents } from './PackContents.tsx';
import { unitName } from './Rewards.tsx';
import { SkinThumb, money } from './SkinCards.tsx';
import { KeyIcon } from '../art/MetaIcons.tsx';

export const productName = (sku: string): string => t((getBundle(sku) ? `bundle.${sku}` : `sku.${sku}`) as MessageKey);

export function PurchaseModal({ save, sku, onConfirm, onClose }: { save: ShopSave; sku: string; onConfirm: (choice?: string) => void; onClose: () => void }) {
  const product = getProduct(sku)!;
  const bundle = getBundle(sku);
  const price = bundle ? bundlePrice(save, sku) : product.price;
  const choosing = sku === 'legend_choice_pack';
  const [choice, setChoice] = useState<string>();
  return (
    <Dialog title={productName(sku)} onClose={onClose} className="buy-modal">
      <div className="felt buy-box">
        {bundle ? (
          <div className="cells">
            {bundle.skins.map((id) => <span key={id} className="cell"><SkinThumb id={id} size={44} /></span>)}
            {bundle.keys > 0 && <span className="cell"><KeyIcon tier="jade" size={40} /><b>+{bundle.keys}</b></span>}
          </div>
        ) : <PackContents save={save} sku={sku} size={30} />}
        {choosing && (
          <div className="choices" role="radiogroup" aria-label={t('pack.choose')}>
            <b>{t('pack.choose')}</b>
            {LEGEND_CHOICES.map((id) => (
              <button key={id} role="radio" aria-checked={choice === id} data-choice={id} className={`unit-card r-legendary${choice === id ? ' on' : ''}`} onClick={() => setChoice(id)}>
                <UnitIcon id={id} size={48} /><b>{unitName(id)}</b>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="note sandbox">{t('shop.sandbox')}</p>
      <button className="btn gold wide confirm" disabled={choosing && !choice} onClick={() => onConfirm(choice)}>{t('shop.buyFor', { price: money(price) })}</button>
      <button className="btn wide" onClick={onClose}>{t('common.close')}</button>
    </Dialog>
  );
}
