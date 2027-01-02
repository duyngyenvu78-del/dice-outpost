// Ưu Đãi Nhanh 24h: 3 gói `deal_*`, bán theo đúng cửa của nền tảng (tiền thật ở Android, Đá ở cổng web).
import { adapter } from '../../adapters/platform.ts';
import { KeyIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import { DEAL_SKUS, SKIN_OFF, dailySkinDeal, dealShards, getProduct } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { formatCountdown } from '../../meta/progress.ts';
import { productName } from '../../ui/PurchaseModal.tsx';
import { ShardIcon } from '../../ui/Rewards.tsx';
import { SkinThumb, skinName } from '../../ui/SkinCards.tsx';
import { useMidnight } from '../../ui/useMidnight.ts';
import { BuyButton, sellable } from './ShopCards.tsx';
import type { ShopProps } from './ShopTab.tsx';

export function QuickDeals(props: ShopProps) {
  const { today } = props;
  const left = useMidnight();
  const skin = dailySkinDeal(today);
  return (
    <section className="deals">
      <p className="flash-head"><b>{t('deals.title')}</b><span>{formatCountdown(left)}</span></p>
      <ul>
        {DEAL_SKUS.filter(sellable).map((sku) => (
          <li key={sku} className="frame offer deal" data-sku={sku}>
            <div className="deal-art">
              {sku === 'deal_skin' ? <SkinThumb id={skin} size={52} />
                : sku === 'deal_shards' ? Object.entries(dealShards(today)).map(([id, n]) => <span key={id}><ShardIcon id={id} size={46} /><b>×{n}</b></span>)
                  : <span><KeyIcon tier="jade" size={46} /><b>×{getProduct(sku)!.keys!.jade}</b></span>}
            </div>
            <h3>{sku === 'deal_skin' ? skinName(skin) : productName(sku)}</h3>
            {sku === 'deal_skin' && <i className="off">-{SKIN_OFF}%</i>}
            {sku === 'deal_supply' && <small><GameIcon name="coin" size={13} />+{getProduct(sku)!.coins}{adapter.capabilities.iap && <> <GameIcon name="stone" size={13} />+{getProduct(sku)!.gems}</>}</small>}
            <BuyButton sku={sku} {...props} />
          </li>
        ))}
      </ul>
    </section>
  );
}
