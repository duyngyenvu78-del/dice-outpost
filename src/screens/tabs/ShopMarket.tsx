// Rương & Chợ: Kho Rương Bảo Hiểm (2×2) · Chợ Ngày (2×4) · Quầy Đổi Mảnh Dư (4 ô theo tuần).
import { Chest } from '../../art/Chest.tsx';
import { KeyIcon } from '../../art/MetaIcons.tsx';
import { GameIcon, UnitIcon } from '../../components/Icon.tsx';
import {
  RECIPE_CHEST, RECIPE_HIT, exchangeLeft, exchangeOffers, exchangeShards, exchangeSource, spareShards,
} from '../../game/bazaar.ts';
import { RECIPES } from '../../game/recipes.ts';
import {
  GACHA, PITY_LEGEND, PITY_MYTHIC, buyOffer, freeRefreshLeft, marketOffers, marketState, perksOf, refreshMarket,
} from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { formatCountdown } from '../../meta/progress.ts';
import { ShardIcon, unitName } from '../../ui/Rewards.tsx';
import { useMidnight } from '../../ui/useMidnight.ts';
import { GroupTitle } from './ShopCards.tsx';
import type { ShopProps } from './ShopTab.tsx';

function Chests({ save, onGacha, onRecipeChest, recipe, onRecipe }: ShopProps) {
  return (
    <>
      <GroupTitle text={t('market.chests')} />
      <div className="chest-grid">
        {GACHA.map((g) => (
          <section key={g.id} className="frame offer gacha" data-gacha={g.id}>
            <h2>{t(`gacha.${g.id}`)}</h2>
            <Chest tier={g.id} size={62} />
            <ul className="odds">
              <li><GameIcon name="coin" size={13} />{g.coins.join('–')}</li>
              {g.sure.map((p) => <li key={p.rarity} className={`r-${p.rarity}`}><span>{t(`rarity.${p.rarity}`)} ×{p.amount}</span><b>100%</b></li>)}
              {g.bonus.map((p) => <li key={p.rarity} className={`r-${p.rarity}`}><span>{t(`rarity.${p.rarity}`)} ×{p.amount}</span><b>{p.percent}%</b></li>)}
            </ul>
            {g.id === 'mythic' && ([['legendary', save.pityLegend, PITY_LEGEND], ['mythic', save.pityMythic, PITY_MYTHIC]] as const).map(([rarity, n, max]) => (
              <span key={rarity} className="bar gold pity" data-pity={rarity} title={t(`rarity.${rarity}`)}><i style={{ width: `${(n / max) * 100}%` }} /><span>{t(`rarity.${rarity}`)} {n}/{max}</span></span>
            ))}
            <button className="btn gold wide buy" disabled={save.gems < g.price} onClick={() => onGacha(g.id)}>
              <span className="price"><GameIcon name="stone" size={16} />{g.price}</span>
            </button>
          </section>
        ))}
        <section className="frame offer gacha recipe" data-gacha="recipe">
          <h2>{t('gacha.recipe')}</h2>
          <div className="recipe-picks" role="radiogroup" aria-label={t('pack.chooseRecipe')}>
            {RECIPES.map((r) => (
              <button key={r.id} role="radio" aria-checked={recipe === r.id} className={recipe === r.id ? 'on' : ''} onClick={() => onRecipe(r.id)} aria-label={unitName(r.resultId)} title={unitName(r.resultId)}>
                <UnitIcon id={r.resultId} size={28} />
              </button>
            ))}
          </div>
          <p className="recipe-need">{RECIPES.find((r) => r.id === recipe)!.ingredients.map((id) => <ShardIcon key={id} id={id} size={28} />)}</p>
          <small>{t('gacha.recipeOdds', { n: RECIPE_HIT, k: RECIPE_CHEST.packs })}</small>
          <span className="bar gold pity"><i style={{ width: `${(save.pityRecipe / RECIPE_CHEST.pity) * 100}%` }} /><span>{t('gacha.recipePity', { a: save.pityRecipe, b: RECIPE_CHEST.pity })}</span></span>
          <button className="btn gold wide buy" disabled={save.gems < RECIPE_CHEST.price} onClick={onRecipeChest}>
            <span className="price"><GameIcon name="stone" size={16} />{RECIPE_CHEST.price}</span>
          </button>
        </section>
      </div>
      <p className="note">{t('gacha.note')}</p>
    </>
  );
}

function DailyMarket({ save, today, run, earn }: ShopProps) {
  const left = useMidnight();
  const state = marketState(save, today);
  const free = freeRefreshLeft(save, today);
  const cost = perksOf(save, today).refreshCost;
  return (
    <>
      <GroupTitle text={t('shop.market')} />
      <p className="felt market-clock"><GameIcon name="clock" size={18} />{t('market.resets', { time: formatCountdown(left) })}</p>
      <ul className="market-grid">
        {marketOffers(save, today).map((offer) => {
          const sold = state.bought.includes(offer.slot);
          return (
            <li key={`${state.refresh}-${offer.slot}`} className={`offer-slot${sold ? ' sold' : ''}`} data-slot={offer.slot}>
              {offer.tag && <i className={`tag t-${offer.tag}`}>{offer.tag === 'hot' ? 'HOT' : `-${offer.tag}%`}</i>}
              {offer.kind === 'shard' ? <ShardIcon id={offer.unitId!} size={40} /> : offer.kind === 'key' ? <KeyIcon tier="jade" size={40} /> : <GameIcon name="coin" size={40} />}
              <b>×{offer.amount}</b>
              <small>{offer.kind === 'shard' ? unitName(offer.unitId!) : t(offer.kind === 'key' ? 'key.jade' : 'res.coins')}</small>
              <button className="btn gold" disabled={sold || save[offer.currency] < offer.price}
                onClick={(e) => { earn(e.currentTarget, (s) => buyOffer(s, offer.slot, today)); }}>
                {sold ? '✓' : <><GameIcon name={offer.currency === 'gems' ? 'stone' : 'coin'} size={13} />{offer.price}</>}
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

function Exchange({ save, today, earn }: ShopProps) {
  return (
    <>
      <GroupTitle text={t('exchange.title')} />
      <ul className="exchange-grid">
        {exchangeOffers(today).map((offer) => {
          const source = exchangeSource(save, offer);
          const left = exchangeLeft(save, offer.id, today);
          return (
            <li key={offer.id} className="frame offer swap" data-exchange={offer.id}>
              <div className="swap-row">
                <span>{source ? <ShardIcon id={source} size={36} /> : <GameIcon name="shard" size={36} />}<b>×{offer.shards}</b></span>
                <span aria-hidden>→</span>
                <span>
                  {offer.give.gems ? <GameIcon name="stone" size={36} /> : offer.give.key ? <KeyIcon tier={offer.give.key} size={36} /> : <ShardIcon id={offer.give.unitId!} size={36} />}
                  <b>×{offer.give.amount}</b>
                </span>
              </div>
              <small>{source ? `${unitName(source)} · ${t('exchange.spare', { n: spareShards(save, source) })}` : t('exchange.none')}</small>
              <small>{t('exchange.left', { n: left })}</small>
              <button className="btn gold wide" disabled={!source || !left || save.coins < offer.coins}
                onClick={(e) => { earn(e.currentTarget, (s) => exchangeShards(s, offer.id, today)); }}>
                <span className="price"><GameIcon name="coin" size={15} />{offer.coins}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="note">{t('exchange.hint')}</p>
    </>
  );
}

export function MarketView(props: ShopProps) {
  return (
    <>
      <Chests {...props} />
      <DailyMarket {...props} />
      <Exchange {...props} />
    </>
  );
}
