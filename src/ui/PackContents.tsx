// Ruột một gói: dùng chung cho thẻ cửa hàng và hộp xác nhận. Đổi bằng Đá thì ruột không kèm Đá.
import { adapter } from '../adapters/platform.ts';
import { KeyIcon, RelicIcon, SpinIcon } from '../art/MetaIcons.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { KEY_TIERS } from '../game/meta.ts';
import { piggyContents, PIGGY_ROYAL_MULT } from '../game/outpost.ts';
import { LEGEND_SHARDS, dealShards, firstBuyDoubles, getProduct, type ShopSave } from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { ShardIcon } from './Rewards.tsx';

const EXTRA: Record<string, MessageKey[]> = {
  weekly_pass: ['weekly.daily'], monthly_vip: ['monthly.daily'], no_ads_vip: ['noads.speed'], lifetime_charter: ['charter.spins', 'charter.speed'],
  dice_pass: ['pass.perkBonus'], dice_pass_plus: ['passplus.tiers', 'passplus.frame'], wave_fund: ['pack.fundGold'],
};

export function PackContents({ save, sku, today, size = 22 }: { save: ShopSave; sku: string; today: string; size?: number }) {
  const p = getProduct(sku)!;
  const royal = sku === 'piggy_royal';
  const piggy = sku.startsWith('piggy_') ? piggyContents(save, royal) : null;
  const gems = !adapter.capabilities.iap ? 0 : piggy ? piggy.gems : (p.gems ?? 0) * (firstBuyDoubles(save, sku) ? 2 : 1);
  const coins = piggy ? piggy.coins : p.coins ?? 0;
  const keys = royal ? { royal: 1 } : p.keys;
  const relic = royal ? { rarity: 'epic' as const, shards: 3 } : p.relic;
  return (
    <>
      <p className="pack-items">
        {gems > 0 && <span><GameIcon name="stone" size={size} />+{gems}</span>}
        {coins > 0 && <span><GameIcon name="coin" size={size} />+{coins}</span>}
        {p.spins && <span title={t('res.spins')}><SpinIcon size={size} />+{p.spins}</span>}
        {KEY_TIERS.map((tier) => (keys?.[tier] ? <span key={tier} title={t(`key.${tier}`)}><KeyIcon tier={tier} size={size} />+{keys[tier]}</span> : null))}
      </p>
      {relic && <p className="pack-line"><RelicIcon id="relic_ivory_crown" size={size} />{t('pack.relicRandom', { rarity: t(`rarity.${relic.rarity}`), n: relic.shards })}</p>}
      {p.shards && [...new Set(p.shards.rarities)].map((rarity) => (
        <p key={rarity} className="pack-line"><GameIcon name="shard" size={size} />{t('pack.shards', { n: p.shards!.amount * p.shards!.rarities.filter((r) => r === rarity).length, rarity: t(`rarity.${rarity}`) })}</p>
      ))}
      {p.choice === 'recipe' && <p className="pack-line"><GameIcon name="shard" size={size} />{t('pack.recipeShards')}</p>}
      {sku === 'deal_shards' && Object.entries(dealShards(today)).map(([id, n]) => <p key={id} className="pack-line"><ShardIcon id={id} size={size + 12} />+{n}</p>)}
      {p.passXp && <p className="pack-line"><GameIcon name="clock" size={size} />{t('pack.passXp', { n: p.passXp })}</p>}
      {sku === 'legend_choice_pack' && <p className="pack-line"><GameIcon name="shard" size={size} />{t('pack.choiceShards', { n: LEGEND_SHARDS })}</p>}
      {royal && <p className="pack-line">{t('pack.piggy', { n: PIGGY_ROYAL_MULT })}</p>}
      {EXTRA[sku]?.map((key) => <p key={key} className="pack-line">{t(key)}</p>)}
    </>
  );
}
