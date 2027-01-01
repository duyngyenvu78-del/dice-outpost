// Mục Ưu Đãi, Gói Nạp, Cổ Vật, Tiền Tệ (kèm Chợ Ngày và Rương Đá Phép).
import { adapter } from '../../adapters/platform.ts';
import { useEffect, useState } from 'react';
import { Chest } from '../../art/Chest.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import {
  COIN_TRADES, GACHA, KEY_PRICE_GEMS, PITY_LEGEND, PITY_MYTHIC, PRODUCTS, buyCoins, buyKey, buyOffer, canPurchase, firstBuyDoubles, flashActive,
  freeRefreshLeft, getProduct, marketOffers, marketState, perksOf, refreshMarket,
} from '../../game/shop.ts';
import { isWeekend } from '../../game/events.ts';
import { PIGGY_CAP, piggyFill } from '../../game/outpost.ts';
import { RELICS } from '../../game/relics.ts';
import { KeyIcon, PiggyStation, RelicIcon } from '../../art/MetaIcons.tsx';
import { t } from '../../i18n/index.ts';
import { GIFT, claimGift, formatCountdown } from '../../meta/progress.ts';
import { PackContents } from '../../ui/PackContents.tsx';
import { relicName } from '../../ui/Rewards.tsx';
import { AdSupply, SpeedBoost } from './ShopFree.tsx';
import { productName } from '../../ui/PurchaseModal.tsx';
import { ShardIcon, unitName } from '../../ui/Rewards.tsx';
import type { SaveData } from '../../storage.ts';
import type { ShopProps } from './ShopTab.tsx';

function PackCard({ sku, save, today, now, onBuy, note, className = '' }: {
  sku: string; onBuy: (sku: string) => void; note?: string; className?: string;
} & Pick<ShopProps, 'save' | 'today' | 'now'>) {
  const p = getProduct(sku)!;
  const price = adapter.getProductPrice(sku);
  // Không bán được (bản cổng, cửa hàng chưa sẵn sàng) thì không bày thẻ.
  if (!adapter.capabilities.iap || !price) return null;
  const open = canPurchase(save, sku, today, now);
  const bought = Boolean(p.once) && save.purchases.includes(sku);
  return (
    <section className={`frame offer pack ${className}${bought ? ' owned' : ''}`} data-sku={sku}>
      {p.value && <span className="value-badge">{t('pack.value', { n: p.value })}</span>}
      <h2>{productName(sku)}</h2>
      <PackContents save={save} sku={sku} />
      {note && !open && !bought && <small className="pack-note">{note}</small>}
      <button className="btn gold wide buy" disabled={!open} onClick={() => onBuy(sku)}>
        {bought ? t('pack.bought') : t('shop.buyFor', { price: price.label })}
      </button>
    </section>
  );
}

const STARTERS = ['starter_1', 'starter_2', 'starter_3'];

export function DealsView(props: ShopProps) {
  const { save, today, now, earn, onBuySku } = props;
  const claimed = save.dailyGiftDay >= today;
  const flash = flashActive(save, now);
  // Gói Khởi Đầu mở tuần tự: chỉ hiện bậc đang bán.
  const starter = STARTERS.find((sku) => canPurchase(save, sku, today, now));
  const card = { save, today, now, onBuy: onBuySku };
  return (
    <>
      {flash && (
        <>
          <p className="flash-head"><b>{t('flash.title')}</b><span>{t('flash.left', { time: formatCountdown(save.flash.until - now) })}</span></p>
          <PackCard sku={flash} {...card} className="flash" />
        </>
      )}
      <i className="awning" />
      {!adapter.capabilities.iap && <><AdSupply {...props} /><SpeedBoost {...props} /></>}
      <section className="frame offer">
        <GameIcon name="gift" size={64} />
        <h2>{t('shop.gift')}</h2>
        <p className="prices"><span><GameIcon name="coin" size={24} />+{GIFT.coins}</span><span><GameIcon name="stone" size={24} />+{GIFT.gems}</span></p>
        <button className="btn gold wide" disabled={claimed} onClick={(e) => { earn(e.currentTarget, (s) => claimGift(s, today)); }}>
          {t(claimed ? 'shop.claimed' : 'shop.claim')}
        </button>
      </section>
      {starter && <PackCard sku={starter} {...card} />}
      <PackCard sku="weekend_dice_bundle" {...card} note={t(isWeekend(today) ? 'pack.weekBought' : 'pack.weekend')} />
      <PackCard sku="weekly_pass" {...card} />
    </>
  );
}

export function PacksView({ save, today, now, onBuySku, onFund }: ShopProps) {
  const card = { save, today, now, onBuy: onBuySku };
  return (
    <>
      {STARTERS.map((sku) => <PackCard key={sku} sku={sku} {...card} note={t('pack.needPrev')} />)}
      <PackCard sku="wave_fund" {...card} />
      <button className="btn teal wide open-fund" onClick={onFund}><GameIcon name="trophy" size={20} />{t('fund.title')}</button>
      <div className="felt piggy-mini">
        <PiggyStation fill={piggyFill(save)} size={56} />
        <span className="bar gold"><i style={{ width: `${piggyFill(save) * 100}%` }} /><span>{save.piggy.gems}/{PIGGY_CAP.gems}</span></span>
      </div>
      <PackCard sku="piggy_silver" {...card} note={t('vault.needFull')} />
      <PackCard sku="piggy_royal" {...card} note={t('vault.needFull')} />
      <PackCard sku="wheel_pack_10" {...card} />
      <PackCard sku="wheel_pack_30" {...card} />
      <PackCard sku="relic_bundle" {...card} />
      <PackCard sku="legend_choice_pack" {...card} />
      <PackCard sku="key_pack_5" {...card} />
      <PackCard sku="key_pack_15" {...card} />
      <PackCard sku="weekend_dice_bundle" {...card} note={t(isWeekend(today) ? 'pack.weekBought' : 'pack.weekend')} />
    </>
  );
}

export function RelicShopView({ save, today, now, onBuySku }: ShopProps) {
  const card = { save, today, now, onBuy: onBuySku };
  return (
    <>
      <PackCard sku="relic_bundle" {...card} />
      {adapter.capabilities.iap && <PackCard sku="starter_3" {...card} note={t('pack.needPrev')} />}
      <ul className="felt relic-wall">
        {RELICS.map((r) => (
          <li key={r.id} className={save.relicLevels[r.id] ? '' : 'unowned'}>
            <RelicIcon id={r.id} rarity={r.rarity} size={44} /><small>{relicName(r.id)}</small>
          </li>
        ))}
      </ul>
      <p className="note">{t('relics.source')}</p>
    </>
  );
}

const ART = { silver: 'silver', jade: 'jade', mythic: 'mythic' } as const;

function ChestsView({ save, onGacha }: ShopProps) {
  return (
    <>
      {GACHA.map((g) => (
        <section key={g.id} className="frame offer gacha" data-gacha={g.id}>
          <h2>{t(`gacha.${g.id}`)}</h2>
          <div className="felt gacha-stage">
            <Chest tier={ART[g.id]} size={92} />
            <ul className="odds">
              <li><GameIcon name="coin" size={16} />{g.coins.join('–')}</li>
              {g.sure.map((p) => <li key={p.rarity} className={`r-${p.rarity}`}>{t(`rarity.${p.rarity}`)} ×{p.amount}<b>100%</b></li>)}
              {g.bonus.map((p) => <li key={p.rarity} className={`r-${p.rarity}`}>{t(`rarity.${p.rarity}`)} ×{p.amount}<b>{p.percent}%</b></li>)}
            </ul>
          </div>
          {g.id === 'mythic' && ([['legendary', save.pityLegend, PITY_LEGEND], ['mythic', save.pityMythic, PITY_MYTHIC]] as const).map(([rarity, n, max]) => (
            <div key={rarity} className="pity-row">
              <span>{t(`rarity.${rarity}`)}</span>
              <span className="bar gold" data-pity={rarity}><i style={{ width: `${(n / max) * 100}%` }} /><span>{t('gacha.pity', { a: n, b: max })}</span></span>
            </div>
          ))}
          <button className="btn gold wide buy" disabled={save.gems < g.price} onClick={() => onGacha(g.id)}>
            {t('gacha.open')}<span className="price"><GameIcon name="stone" size={18} />{g.price}</span>
          </button>
        </section>
      ))}
      <p className="note">{t('gacha.note')}</p>
    </>
  );
}

/** Mili giây còn lại tới 0 giờ (giờ máy) — lúc Chợ đổi hàng. */
function untilMidnight(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

function MarketView({ save, today, run, earn }: ShopProps) {
  const [left, setLeft] = useState(untilMidnight);
  useEffect(() => {
    const timer = window.setInterval(() => setLeft(untilMidnight()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const state = marketState(save, today);
  const free = freeRefreshLeft(save, today);
  const cost = perksOf(save, today).refreshCost;
  return (
    <>
      <p className="felt market-clock"><GameIcon name="clock" size={18} />{t('market.resets', { time: formatCountdown(left) })}</p>
      <ul className="market-grid">
        {marketOffers(save, today).map((offer) => {
          const sold = state.bought.includes(offer.slot);
          return (
            <li key={`${state.refresh}-${offer.slot}`} className={`offer-slot${sold ? ' sold' : ''}`}>
              {offer.kind === 'shard' ? <ShardIcon id={offer.unitId!} size={46} /> : offer.kind === 'key' ? <KeyIcon tier="jade" size={46} /> : <GameIcon name="coin" size={46} />}
              <b>×{offer.amount}</b>
              <small>{offer.kind === 'shard' ? unitName(offer.unitId!) : t(offer.kind === 'key' ? 'key.jade' : 'res.coins')}</small>
              <button className="btn gold" disabled={sold || save[offer.currency] < offer.price}
                onClick={(e) => { earn(e.currentTarget, (s) => buyOffer(s, offer.slot, today)); }}>
                {sold ? '✓' : <><GameIcon name={offer.currency === 'gems' ? 'stone' : 'coin'} size={15} />{offer.price}</>}
              </button>
            </li>
          );
        })}
      </ul>
      <button className="btn teal wide refresh" disabled={free === 0 && save.gems < cost} onClick={() => run((s) => refreshMarket(s, today))}>
        {free > 0 ? t('market.refreshFree', { n: free }) : <>{t('market.refresh')}<span className="price"><GameIcon name="stone" size={18} />{cost}</span></>}
      </button>
    </>
  );
}

export function CurrencyView(props: ShopProps) {
  const { save, earn, say, onBuySku } = props;
  const trade = (source: Element, change: (s: SaveData) => boolean) => { if (earn(source, change) === false) say(t('shop.notEnough')); };
  return (
    <>
      {adapter.capabilities.iap && <div className="gem-grid">
        {adapter.capabilities.iap && PRODUCTS.filter((p) => p.sku.startsWith('gems_') && adapter.getProductPrice(p.sku)).map((p) => (
          <section key={p.sku} className="frame offer" data-sku={p.sku}>
            {firstBuyDoubles(save, p.sku) && <span className="ribbon2">{t('shop.double')}</span>}
            <GameIcon name="stone" size={48} />
            <h2>+{p.gems}</h2>
            <button className="btn gold wide buy" onClick={() => onBuySku(p.sku)}>{adapter.getProductPrice(p.sku)!.label}</button>
          </section>
        ))}
      </div>}
      <section className="frame offer">
        <h2>{t('shop.exchange')}</h2>
        {COIN_TRADES.map((deal, i) => (
          <button key={deal.gems} className="btn teal wide trade" disabled={save.gems < deal.gems} onClick={(e) => trade(e.currentTarget, (s) => buyCoins(s, i))}>
            <GameIcon name="stone" size={20} />{deal.gems}<span aria-hidden>→</span><GameIcon name="coin" size={20} />{deal.coins}
          </button>
        ))}
      </section>
      <section className="frame offer">
        <h2>{t('shop.keyTrade')}</h2>
        <button className="btn teal wide trade key" disabled={save.gems < KEY_PRICE_GEMS} onClick={(e) => trade(e.currentTarget, buyKey)}>
          <GameIcon name="stone" size={20} />{KEY_PRICE_GEMS}<span aria-hidden>→</span><KeyIcon tier="jade" size={22} />1
        </button>
      </section>
      <h2 className="shop-sub">{t('shop.market')}</h2>
      <MarketView {...props} />
      <h2 className="shop-sub">{t('shop.chestsHead')}</h2>
      <ChestsView {...props} />
    </>
  );
}
