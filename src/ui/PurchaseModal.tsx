// Xác nhận mua gói: tiền thật ở nơi bán được (bản thử nghiệm kèm ghi chú), Đá / Xu ở nơi không.
import { adapter } from '../adapters/platform.ts';
import { useState } from 'react';
import { UnitIcon } from '../components/Icon.tsx';
import { packBlock, packPrice } from '../game/f2p.ts';
import { RECIPES } from '../game/recipes.ts';
import { LEGEND_CHOICES, bundlePrice, dailySkinDeal, getBundle, getProduct, type ShopSave } from '../game/shop.ts';
import { GameIcon } from '../components/Icon.tsx';
import { t, type MessageKey } from '../i18n/index.ts';
import { Dialog } from './Dialog.tsx';
import { PackContents } from './PackContents.tsx';
import { unitName } from './Rewards.tsx';
import { SkinThumb } from './SkinCards.tsx';
import { KeyIcon } from '../art/MetaIcons.tsx';

export const productName = (sku: string): string => t((getBundle(sku) ? `bundle.${sku}` : `sku.${sku}`) as MessageKey);

export function PurchaseModal({ save, sku, today, onConfirm, onClose }: { save: ShopSave; sku: string; today: string; onConfirm: (choice?: string) => void; onClose: () => void }) {
  const product = getProduct(sku)!;
  const bundle = getBundle(sku);
  const price = bundle ? bundlePrice(save, sku) : product.price;
  const [choice, setChoice] = useState<string>();
  const iap = adapter.capabilities.iap;
  const label = iap ? adapter.getProductPrice(sku, price)?.label : undefined;
  const cost = packPrice(sku, today);
  const block = iap ? null : packBlock(save, sku, today, choice);
  const note = adapter.testNote?.(document.documentElement.lang);
  if (iap ? !label : block === 'closed') return null;
  const options = product.choice === 'legend' ? LEGEND_CHOICES.map((id) => ({ id: id as string, unit: id as string }))
    : product.choice === 'recipe' ? RECIPES.map((r) => ({ id: r.id, unit: r.resultId })) : [];
  return (
    <Dialog title={productName(sku)} onClose={onClose} className="buy-modal">
      <div className="felt buy-box">
        {bundle ? (
          <div className="cells">
            {bundle.skins.map((id) => <span key={id} className="cell"><SkinThumb id={id} size={44} /></span>)}
            {bundle.keys > 0 && <span className="cell"><KeyIcon tier="jade" size={40} /><b>+{bundle.keys}</b></span>}
          </div>
        ) : (
          <>
            {sku === 'deal_skin' && <div className="cells"><span className="cell"><SkinThumb id={dailySkinDeal(today)} size={60} /></span></div>}
            <PackContents save={save} sku={sku} today={today} size={30} />
          </>
        )}
        {options.length > 0 && (
          <div className={`choices n${options.length}`} role="radiogroup" aria-label={t(product.choice === 'recipe' ? 'pack.chooseRecipe' : 'pack.choose')}>
            <b>{t(product.choice === 'recipe' ? 'pack.chooseRecipe' : 'pack.choose')}</b>
            {options.map(({ id, unit }) => (
              <button key={id} role="radio" aria-checked={choice === id} data-choice={id} className={`unit-card r-${product.choice === 'recipe' ? 'mythic' : 'legendary'}${choice === id ? ' on' : ''}`} onClick={() => setChoice(id)}>
                <UnitIcon id={unit} size={44} /><b>{unitName(unit)}</b>
              </button>
            ))}
          </div>
        )}
      </div>
      {note && <p className="note sandbox">{note}</p>}
      <button className="btn gold wide confirm" disabled={iap ? options.length > 0 && !choice : block !== null} onClick={() => onConfirm(choice)}>
        {iap ? t('shop.buyFor', { price: label! }) : <>{cost.coins > 0 ? t('buyWithCoins') : t('buyWithGems')}<span className="price">{cost.coins > 0 ? <><GameIcon name="coin" size={18} />{cost.coins}</> : <><GameIcon name="stone" size={18} />{cost.gems}</>}</span></>}
      </button>
      {block === 'funds' && <p className="note">{t('shop.notEnough')}</p>}
      <button className="btn wide" onClick={onClose}>{t('common.close')}</button>
    </Dialog>
  );
}
