// Xác nhận mua gói trên bản web: ghi rõ chưa trừ tiền thật.
import { GameIcon } from '../components/Icon.tsx';
import { bundlePrice, firstBuyDoubles, getBundle, getProduct, type ShopSave } from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { Dialog } from './Dialog.tsx';
import { SkinThumb, money } from './SkinCards.tsx';

export const productName = (sku: string): string => t((getBundle(sku) ? `bundle.${sku}` : `sku.${sku}`) as MessageKey);

export function PurchaseModal({ save, sku, onConfirm, onClose }: { save: ShopSave; sku: string; onConfirm: () => void; onClose: () => void }) {
  const product = getProduct(sku)!;
  const bundle = getBundle(sku);
  const price = bundle ? bundlePrice(save, sku) : product.price;
  const keys = (product.keys ?? 0) + (bundle?.keys ?? 0);
  return (
    <Dialog title={productName(sku)} onClose={onClose} className="buy-modal">
      <div className="felt cells">
        {bundle?.skins.map((id) => <span key={id} className="cell"><SkinThumb id={id} size={44} /></span>)}
        {product.gems && <span className="cell"><GameIcon name="stone" size={40} /><b>+{product.gems * (firstBuyDoubles(save, sku) ? 2 : 1)}</b></span>}
        {product.coins && <span className="cell"><GameIcon name="coin" size={40} /><b>+{product.coins}</b></span>}
        {keys > 0 && <span className="cell"><GameIcon name="key" size={40} /><b>+{keys}</b></span>}
        {sku === 'monthly_vip' && <span className="cell"><GameIcon name="calendar" size={40} /><b>{t('perk.days', { n: 30 })}</b></span>}
        {(sku === 'no_ads_vip' || sku === 'dice_pass') && <span className="cell"><GameIcon name={sku === 'dice_pass' ? 'clock' : 'video'} size={40} /><b>{productName(sku)}</b></span>}
      </div>
      <p className="note sandbox">{t('shop.sandbox')}</p>
      <button className="btn gold wide confirm" onClick={onConfirm}>{t('shop.buyFor', { price: money(price) })}</button>
      <button className="btn wide" onClick={onClose}>{t('common.close')}</button>
    </Dialog>
  );
}
