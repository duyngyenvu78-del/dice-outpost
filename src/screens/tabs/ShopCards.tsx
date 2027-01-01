// Thẻ gói dùng chung: giá tiền thật ở nơi bán được, giá Đá / Xu ở nơi không.
import { adapter } from '../../adapters/platform.ts';
import { GameIcon } from '../../components/Icon.tsx';
import { PACK_PRICES, packPrice } from '../../game/f2p.ts';
import { canPurchase, getProduct } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { PackContents } from '../../ui/PackContents.tsx';
import { productName } from '../../ui/PurchaseModal.tsx';
import type { ShopProps } from './ShopTab.tsx';

/** Gói có mặt ở bản đang chạy không (bản cổng chỉ bày gói đổi được bằng Đá / Xu). */
export const sellable = (sku: string): boolean => (adapter.capabilities.iap ? Boolean(adapter.getProductPrice(sku)) : sku in PACK_PRICES);

/** Nút mua: mở hộp xác nhận. Trả null nếu bản này không bán được gói. */
export function BuyButton({ sku, save, today, now, onBuySku }: { sku: string } & Pick<ShopProps, 'save' | 'today' | 'now' | 'onBuySku'>) {
  if (!sellable(sku)) return null;
  const open = canPurchase(save, sku, today, now);
  const product = getProduct(sku)!;
  const done = !open && save.purchases.includes(sku);
  const doneText = sku === 'monday_supply' || sku === 'weekend_dice_bundle' ? 'pack.weekDone' : sku.startsWith('deal_') ? 'deal.bought' : 'pack.bought';
  const money = adapter.capabilities.iap ? adapter.getProductPrice(sku) : null;
  const price = packPrice(sku, today);
  return (
    <button className={`btn gold wide buy${money ? '' : ' gem-buy'}`} data-buy={sku} disabled={!open} onClick={() => onBuySku(sku)}>
      {done && (!product.once || save.purchases.includes(sku)) ? t(doneText)
        : money ? money.label
          : <span className="price">{price.coins > 0 ? <><GameIcon name="coin" size={18} />{price.coins}</> : <><GameIcon name="stone" size={18} />{price.gems}</>}</span>}
    </button>
  );
}

export function PackCard({ sku, note, className = '', ...props }: { sku: string; note?: string; className?: string } & Pick<ShopProps, 'save' | 'today' | 'now' | 'onBuySku'>) {
  const { save, today, now } = props;
  if (!sellable(sku)) return null;
  const p = getProduct(sku)!;
  const open = canPurchase(save, sku, today, now);
  const bought = Boolean(p.once) && save.purchases.includes(sku);
  return (
    <section className={`frame offer pack ${className}${bought ? ' owned' : ''}`} data-sku={sku}>
      {p.value && <span className="value-badge">{t('pack.value', { n: p.value })}</span>}
      <h2>{productName(sku)}</h2>
      <PackContents save={save} sku={sku} today={today} />
      {note && !open && !bought && <small className="pack-note">{note}</small>}
      <BuyButton sku={sku} {...props} />
    </section>
  );
}

export const GroupTitle = ({ text }: { text: string }) => <h2 className="group-title">{text}</h2>;

/** Mili giây còn lại tới 0 giờ (giờ máy). */
export function untilMidnight(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}
