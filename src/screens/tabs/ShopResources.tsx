// Tài Nguyên: Đá Phép (nơi bán được) hoặc Tiếp Tế QC + Đổi Thành Tựu; đổi Đá lấy Xu / Chìa / tiện ích.
import { adapter } from '../../adapters/platform.ts';
import { KeyIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import {
  ACHIEVEMENTS, KEY_BUNDLES, PASS_BOOST, SHARD_BAG, achievementDone, buyKeys, buyPassXp, buyShardBag, canClaimAchievement, claimAchievement, passBoostOpen,
} from '../../game/bazaar.ts';
import { mulberry32 } from '../../game/rng.ts';
import { COIN_TRADES, PRODUCTS, buyCoins, firstBuyDoubles } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import type { SaveData } from '../../storage.ts';
import { GroupTitle } from './ShopCards.tsx';
import { AdSupply } from './ShopFree.tsx';
import type { ShopProps } from './ShopTab.tsx';

function Achievements({ save, today, earn }: ShopProps) {
  return (
    <>
      <GroupTitle text={t('res.achieve')} />
      <ul className="two-col">
        {ACHIEVEMENTS.map((a) => {
          const claimed = achievementDone(save, a.id);
          const label = a.id.startsWith('wave') ? t('ach.wave', { n: a.target }) : t(a.id === 'clear1' ? 'ach.clear' : a.id === 'skins10' ? 'ach.skins' : 'ach.forge', { n: a.target });
          return (
            <li key={a.id} className="frame offer cell-card" data-ach={a.id}>
              <small>{label}</small>
              <b>{Math.min(a.progress(save), a.target)}/{a.target}</b>
              <button className="btn gold wide" disabled={!canClaimAchievement(save, a.id)} onClick={(e) => { earn(e.currentTarget, (s) => claimAchievement(s, a.id, today)); }}>
                {claimed ? '✓' : <span className="price"><GameIcon name="stone" size={15} />+{a.gems}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function ResourcesView(props: ShopProps) {
  const { save, earn, say, onBuySku } = props;
  const iap = adapter.capabilities.iap;
  const trade = (source: Element, change: (s: SaveData) => boolean) => { if (earn(source, change) === false) say(t('shop.notEnough')); };
  const cell = (key: string, art: React.ReactNode, amount: string, price: number, change: (s: SaveData) => boolean, badge = '', open = true) => (
    <li key={key} className="frame offer cell-card" data-trade={key}>
      {badge && <i className="ribbon2">{badge}</i>}
      {art}
      <b>{amount}</b>
      <button className="btn teal wide trade" disabled={!open || save.gems < price} onClick={(e) => trade(e.currentTarget, change)}>
        <span className="price"><GameIcon name="stone" size={16} />{price}</span>
      </button>
    </li>
  );
  return (
    <>
      {iap ? (
        <>
          <GroupTitle text={t('res.stones')} />
          <div className="two-col gem-grid">
            {PRODUCTS.filter((p) => p.sku.startsWith('gems_') && adapter.getProductPrice(p.sku)).map((p) => (
              <section key={p.sku} className="frame offer cell-card" data-sku={p.sku}>
                {firstBuyDoubles(save, p.sku) && <span className="ribbon2">{t('shop.double')}</span>}
                <GameIcon name="stone" size={40} />
                <b>+{p.gems}</b>
                <button className="btn gold wide buy" onClick={() => onBuySku(p.sku)}>{adapter.getProductPrice(p.sku)!.label}</button>
              </section>
            ))}
          </div>
        </>
      ) : (
        <>
          <AdSupply {...props} />
          <Achievements {...props} />
        </>
      )}

      <GroupTitle text={t('shop.exchange')} />
      <ul className="two-col">
        {COIN_TRADES.map((deal, i) => cell(`coins${i}`, <GameIcon name="coin" size={40} />, `+${deal.coins}`, deal.gems, (s) => buyCoins(s, i),
          i ? t('res.bonus', { n: Math.round((deal.coins / deal.gems / 40 - 1) * 100) }) : ''))}
      </ul>

      <GroupTitle text={t('shop.keyTrade')} />
      <ul className="two-col">
        {KEY_BUNDLES.map((deal, i) => cell(`keys${i}`, <KeyIcon tier="jade" size={40} />, `×${deal.keys}`, deal.gems, (s) => buyKeys(s, i), deal.off ? `-${deal.off}%` : ''))}
      </ul>

      <GroupTitle text={t('res.utility')} />
      <ul className="two-col">
        {cell('passxp', <GameIcon name="clock" size={40} />, t('res.passXp', { n: PASS_BOOST.xp }), PASS_BOOST.gems, buyPassXp, '', passBoostOpen(save))}
        {cell('shardbag', <GameIcon name="shard" size={40} />, t('res.shardBag', { n: SHARD_BAG.packs }), SHARD_BAG.gems, (s) => buyShardBag(s, mulberry32(Date.now() >>> 0)))}
      </ul>
    </>
  );
}
