// Kệ Ưu Đãi Hôm Nay: 4 ô đổi theo ngày, mua bằng Đá / Xu, 1 ô miễn phí (×2 bằng quảng cáo nơi có quảng cáo).
import { adapter } from '../../adapters/platform.ts';
import { KeyIcon, SpinIcon } from '../../art/MetaIcons.tsx';
import { SkinShardIcon } from '../../art/SkinShard.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import { KEY_TIERS } from '../../game/meta.ts';
import { getSkin, owns } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { buyDeal, canBuyDeal, dealState, dealsFor, doubleFreeDeal, type Deal } from '../../meta/daily.ts';
import { formatCountdown } from '../../meta/progress.ts';
import { SkinThumb, skinName } from '../../ui/SkinCards.tsx';
import { useMidnight } from '../../ui/useMidnight.ts';
import type { ShopProps } from './ShopTab.tsx';

function DealArt({ deal }: { deal: Deal }) {
  if (deal.skin) return <SkinThumb id={deal.skin} size={54} />;
  const tier = KEY_TIERS.find((k) => deal.keys?.[k]);
  return (
    <span>
      {tier ? <KeyIcon tier={tier} size={44} /> : deal.shards ? <SkinShardIcon size={44} /> : deal.spins ? <SpinIcon size={44} /> : <GameIcon name="coin" size={44} />}
      <b>×{tier ? deal.keys![tier] : deal.shards ?? deal.spins ?? deal.coins}</b>
    </span>
  );
}

const dealName = (deal: Deal): string => {
  if (deal.skin) return skinName(deal.skin);
  const tier = KEY_TIERS.find((k) => deal.keys?.[k]);
  return tier ? t(`key.${tier}`) : deal.shards ? t('res.skinShards') : deal.spins ? t('res.spins') : t('res.coins');
};

export function DailyDeals({ save, today, earn, say, rewarded }: ShopProps) {
  const left = useMidnight();
  const state = dealState(save, today);
  return (
    <section className="today-shelf">
      <p className="flash-head"><b>{t('today.title')}</b><span>{formatCountdown(left)}</span></p>
      <ul>
        {dealsFor(save, today).map((deal) => {
          const bought = state?.bought.includes(deal.slot) ?? false;
          const owned = Boolean(deal.skin) && !bought && owns(save, deal.skin!);
          const rarity = deal.skin ? getSkin(deal.skin)!.rarity : deal.kind === 'free' ? 'rare' : deal.kind === 'key' && deal.keys?.royal ? 'legendary' : 'epic';
          const double = deal.kind === 'free' && bought && !state!.doubled && !adapter.capabilities.freeRewards;
          return (
            <li key={deal.slot} className={`frame today-card k-${rarity}`} data-deal={deal.slot}>
              {deal.off > 0 && <i className="corner-tag">-{deal.off}%</i>}
              <div className="deal-art"><DealArt deal={deal} /></div>
              <h3><span>{dealName(deal)}</span></h3>
              {double ? (
                <button className="btn" data-double="free" onClick={(e) => {
                  const source = e.currentTarget;
                  void rewarded('daily_double').then((ok) => { if (ok) earn(source, (s) => doubleFreeDeal(s, today)); });
                }}><GameIcon name="video" size={16} />×2</button>
              ) : bought || owned ? (
                <span className="worn">✓ {t(owned ? 'badge.owned' : 'today.done')}</span>
              ) : (
                <button className="btn gold" disabled={!state} onClick={(e) => {
                  if (!canBuyDeal(save, today, deal.slot)) { say(t(deal.currency === 'coins' ? 'today.noCoins' : 'shop.notEnough')); return; }
                  earn(e.currentTarget, (s) => buyDeal(s, today, deal.slot));
                }}>
                  {deal.currency === 'free' ? t('gift.free') : (
                    <span className="price"><GameIcon name={deal.currency === 'coins' ? 'coin' : 'stone'} size={16} /><s>{deal.was}</s>{deal.price}</span>
                  )}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
