// Mục Ưu Đãi, Rương, Chợ, Tiền Tệ.
import { useEffect, useState } from 'react';
import { Chest } from '../../art/Chest.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import {
  COIN_TRADES, GACHA, KEY_PRICE_GEMS, PITY_LEGEND, PITY_MYTHIC, PRODUCTS, buyCoins, buyKey, buyOffer, canPurchase, firstBuyDoubles, freeRefreshLeft,
  getProduct, marketOffers, marketState, perksOf, refreshMarket,
} from '../../game/shop.ts';
import { formatCountdown } from '../../game/meta.ts';
import { t } from '../../i18n/index.ts';
import { GIFT, claimGift } from '../../meta/progress.ts';
import { money } from '../../ui/SkinCards.tsx';
import { productName } from '../../ui/PurchaseModal.tsx';
import { ShardIcon, unitName } from '../../ui/Rewards.tsx';
import type { ShopProps } from './ShopTab.tsx';

function PackCard({ sku, onBuy }: { sku: string; onBuy: (sku: string) => void }) {
  const p = getProduct(sku)!;
  return (
    <section className="frame offer" data-sku={sku}>
      <h2>{productName(sku)}</h2>
      <p className="prices">
        {p.gems && <span><GameIcon name="stone" size={26} />+{p.gems}</span>}
        {p.coins && <span><GameIcon name="coin" size={26} />+{p.coins}</span>}
        {p.keys && <span><GameIcon name="key" size={26} />+{p.keys}</span>}
      </p>
      <button className="btn gold wide buy" onClick={() => onBuy(sku)}>{t('shop.buyFor', { price: money(p.price) })}</button>
    </section>
  );
}

export function DealsView({ save, today, run, say, onBuySku }: ShopProps) {
  const claimed = save.dailyGiftDay >= today;
  // Gói Khởi Đầu 2 chỉ hiện sau khi mua gói 1.
  const starters = PRODUCTS.filter((p) => p.sku.startsWith('starter_') && canPurchase(save, p.sku));
  return (
    <>
      <i className="awning" />
      <section className="frame offer">
        <GameIcon name="gift" size={64} />
        <h2>{t('shop.gift')}</h2>
        <p className="prices"><span><GameIcon name="coin" size={24} />+{GIFT.coins}</span><span><GameIcon name="stone" size={24} />+{GIFT.gems}</span></p>
        <button className="btn gold wide" disabled={claimed} onClick={() => { run((s) => claimGift(s, today)); say(t('shop.gotGift')); }}>
          {t(claimed ? 'shop.claimed' : 'shop.claim')}
        </button>
      </section>
      {starters.map((p) => <PackCard key={p.sku} sku={p.sku} onBuy={onBuySku} />)}
      <PackCard sku="keys_3" onBuy={onBuySku} />
    </>
  );
}

const ART = { silver: 'silver', jade: 'jade', mythic: 'mythic' } as const;

export function ChestsView({ save, onGacha }: ShopProps) {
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

export function MarketView({ save, today, run, say }: ShopProps) {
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
              {offer.kind === 'shard' ? <ShardIcon id={offer.unitId!} size={46} /> : <GameIcon name={offer.kind === 'key' ? 'key' : 'coin'} size={46} />}
              <b>×{offer.amount}</b>
              <small>{offer.kind === 'shard' ? unitName(offer.unitId!) : t(offer.kind === 'key' ? 'res.keys' : 'res.coins')}</small>
              <button className="btn gold" disabled={sold || save[offer.currency] < offer.price}
                onClick={() => { if (run((s) => buyOffer(s, offer.slot, today))) say(t('shop.got')); }}>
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

export function CurrencyView({ save, run, say, onBuySku }: ShopProps) {
  const done = (ok: boolean) => say(t(ok ? 'shop.got' : 'shop.notEnough'));
  return (
    <>
      <div className="gem-grid">
        {PRODUCTS.filter((p) => p.sku.startsWith('gems_')).map((p) => (
          <section key={p.sku} className="frame offer" data-sku={p.sku}>
            {firstBuyDoubles(save, p.sku) && <span className="ribbon2">{t('shop.double')}</span>}
            <GameIcon name="stone" size={48} />
            <h2>+{p.gems}</h2>
            <button className="btn gold wide buy" onClick={() => onBuySku(p.sku)}>{money(p.price)}</button>
          </section>
        ))}
      </div>
      <section className="frame offer">
        <h2>{t('shop.exchange')}</h2>
        {COIN_TRADES.map((trade, i) => (
          <button key={trade.gems} className="btn teal wide trade" disabled={save.gems < trade.gems} onClick={() => done(run((s) => buyCoins(s, i)))}>
            <GameIcon name="stone" size={20} />{trade.gems}<span aria-hidden>→</span><GameIcon name="coin" size={20} />{trade.coins}
          </button>
        ))}
      </section>
      <section className="frame offer">
        <h2>{t('shop.keyTrade')}</h2>
        <button className="btn teal wide trade key" disabled={save.gems < KEY_PRICE_GEMS} onClick={() => done(run(buyKey))}>
          <GameIcon name="stone" size={20} />{KEY_PRICE_GEMS}<span aria-hidden>→</span><GameIcon name="key" size={22} />1
        </button>
      </section>
    </>
  );
}
