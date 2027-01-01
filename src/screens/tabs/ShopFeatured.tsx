// Nổi Bật: trình chiếu tiêu điểm, Quà Hằng Ngày 3 nấc, Ưu Đãi Nhanh 24h, Chuỗi Tân Thủ 3 bậc.
import { useRef, useState } from 'react';
import { adapter } from '../../adapters/platform.ts';
import { KeyIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import { GIFT_STEPS, buyBundleWithGems, bundleGemPrice, claimGiftStep, giftStepOpen } from '../../game/f2p.ts';
import {
  DEAL_SKUS, SKIN_OFF, canPurchase, dailySkinDeal, dealShards, flashActive, getBundle, getProduct, isComboFullyOwned, passMax, passTier, weeklySpotlight,
} from '../../game/shop.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { GIFT, claimGift, formatCountdown } from '../../meta/progress.ts';
import { PackContents } from '../../ui/PackContents.tsx';
import { productName } from '../../ui/PurchaseModal.tsx';
import { ShardIcon } from '../../ui/Rewards.tsx';
import { SkinThumb, skinName } from '../../ui/SkinCards.tsx';
import { useMidnight } from '../../ui/useMidnight.ts';
import { BuyButton, PackCard, sellable } from './ShopCards.tsx';
import type { ShopProps } from './ShopTab.tsx';

const STARTERS = ['starter_1', 'starter_2', 'starter_3'];

function Hero(props: ShopProps) {
  const { save, today, earn, onPass, say, onSpotlight } = props;
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const starter = STARTERS.find((sku) => !save.purchases.includes(sku));
  const lead = starter ?? 'monday_supply';
  const spot = weeklySpotlight(today);
  const owned = isComboFullyOwned(save, spot);
  const price = bundleGemPrice(save, spot, today);
  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });
  return (
    <section className="hero">
      <div className="hero-track" ref={track} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        <article className="slide s-royal" data-slide="starter">
          <h2>{starter ? t('hero.starter') : productName(lead)}</h2>
          <PackContents save={save} sku={lead} today={today} size={28} />
          <BuyButton sku={lead} {...props} />
        </article>
        <article className="slide s-season" data-slide="pass">
          <h2>{t('sku.dice_pass')}</h2>
          <p className="slide-art"><SkinThumb id="dice_royal_crown" size={56} /><SkinThumb id="fx_stardust" size={52} /><SkinThumb id="frame_season" size={52} /></p>
          <small>{t('pass.tier', { n: passTier(save), max: passMax(save) })}</small>
          <button className="btn gold wide" onClick={onPass}>{t('pass.open', { n: passMax(save) })}</button>
        </article>
        <article className="slide s-spot" data-slide="spotlight">
          <h2>{t('hero.spot')}</h2>
          <b>{t(`bundle.${spot}` as MessageKey)}</b>
          <p className="slide-art">{getBundle(spot)!.skins.map((id) => <SkinThumb key={id} id={id} size={46} />)}</p>
          {owned ? <button className="btn wide" disabled>{t('pack.bought')}</button> : (
            <button className="btn gold wide gem-buy" data-spot={spot} onClick={(e) => {
              if (save.gems < price) { say(t('shop.notEnough')); return; }
              if (earn(e.currentTarget, (s) => buyBundleWithGems(s, spot, today))) onSpotlight(spot);
            }}>
              <i className="off">{t('hero.off', { n: SKIN_OFF })}</i><span className="price"><GameIcon name="stone" size={18} />{price}</span>
            </button>
          )}
        </article>
      </div>
      <div className="hero-dots">
        {[0, 1, 2].map((i) => <button key={i} className={page === i ? 'on' : ''} aria-label={t('hero.slide', { n: i + 1 })} onClick={() => go(i)} />)}
      </div>
    </section>
  );
}

function DailyGift({ save, today, earn, say, rewarded }: ShopProps) {
  const first = save.dailyGiftDay >= today;
  const done = [first, (save.claims.gift2 ?? '') >= today, (save.claims.gift3 ?? '') >= today];
  const open = [!first, giftStepOpen(save, 2, today, save.dailyGiftDay), giftStepOpen(save, 3, today, save.dailyGiftDay)];
  const claimAd = (source: Element, step: 2 | 3) => {
    void rewarded(step === 2 ? 'supply_gems' : 'supply_key').then((ok) => { if (ok && !earn(source, (s) => claimGiftStep(s, step, today, s.dailyGiftDay))) say(t('shop.claimed')); });
  };
  return (
    <section className="frame offer gift-row">
      <h2><GameIcon name="gift" size={24} />{t('gift.daily')}</h2>
      <ol>
        {[0, 1, 2].map((i) => {
          const step = GIFT_STEPS[i - 1];
          return (
            <li key={i} className={done[i] ? 'done' : open[i] ? 'ready' : ''} data-gift={i + 1}>
              <small>{t('gift.step', { n: i + 1 })}</small>
              <span className="reward">
                {i === 0 ? <><span><GameIcon name="coin" size={24} />+{GIFT.coins}</span><span><GameIcon name="stone" size={14} />+{GIFT.gems}</span></>
                  : step!.gems ? <span><GameIcon name="stone" size={24} />+{step!.gems}</span> : <span><KeyIcon tier="jade" size={24} />+{step!.keys}</span>}
              </span>
              <button className="btn gold" disabled={!open[i]} onClick={(e) => {
                if (i === 0) earn(e.currentTarget, (s) => claimGift(s, today));
                else claimAd(e.currentTarget, (i + 1) as 2 | 3);
              }}>
                {done[i] ? '✓' : i === 0 ? t('gift.free') : adapter.capabilities.freeRewards ? t('gift.free') : <><GameIcon name="video" size={15} />{t('gift.ad')}</>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Deals(props: ShopProps) {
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

function Chain(props: ShopProps) {
  const { save, today, now } = props;
  const next = STARTERS.find((sku) => !save.purchases.includes(sku));
  return (
    <section className="frame offer chain">
      <h2>{t('chain.title')}</h2>
      <ol className="chain-track">
        {STARTERS.map((sku, i) => (
          <li key={sku} className={save.purchases.includes(sku) ? 'done' : sku === next ? 'now' : ''}>
            <b>{save.purchases.includes(sku) ? '✓' : i + 1}</b><small>{t('pack.value', { n: getProduct(sku)!.value! })}</small>
          </li>
        ))}
      </ol>
      {STARTERS.map((sku) => (
        <div key={sku} className={`chain-step${sku === next ? ' now' : ''}`} data-sku={sku}>
          <h3>{productName(sku)}</h3>
          <PackContents save={save} sku={sku} today={today} size={18} />
          {sku === next && canPurchase(save, sku, today, now) && <BuyButton sku={sku} {...props} />}
        </div>
      ))}
    </section>
  );
}

export function FeaturedView(props: ShopProps) {
  const { save, today, now } = props;
  const flash = adapter.capabilities.iap ? flashActive(save, now) : '';
  return (
    <>
      <Hero {...props} />
      {flash && (
        <>
          <p className="flash-head"><b>{t('flash.title')}</b><span>{t('flash.left', { time: formatCountdown(save.flash.until - now) })}</span></p>
          <PackCard sku={flash} save={save} today={today} now={now} onBuySku={props.onBuySku} className="flash" />
        </>
      )}
      <DailyGift {...props} />
      <Deals {...props} />
      <Chain {...props} />
    </>
  );
}
