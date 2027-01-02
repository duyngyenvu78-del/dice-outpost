// Gói Quà: 3 nhóm (Tướng & Thợ Rèn · Chìa & Sự Kiện · Chinh Phục Chặng); gói chỉ bán tiền thật (Ống, Vé Quay, Chìa) nằm đầu.
import { adapter } from '../../adapters/platform.ts';
import { PiggyStation } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import { isWeekend } from '../../game/events.ts';
import { PIGGY_CAP, piggyFill } from '../../game/outpost.ts';
import { getProduct } from '../../game/shop.ts';
import { t } from '../../i18n/index.ts';
import { PackContents } from '../../ui/PackContents.tsx';
import { productName } from '../../ui/PurchaseModal.tsx';
import { BuyButton, GroupTitle, PackCard, sellable } from './ShopCards.tsx';
import { QuickDeals } from './QuickDeals.tsx';
import type { ShopProps } from './ShopTab.tsx';

const ACTS = [1, 2, 3, 4, 5].map((n) => `milestone_act_${n}`);

export function PacksView(props: ShopProps) {
  const { save, today, now, onBuySku } = props;
  const card = { save, today, now, onBuySku };
  return (
    <>
      <QuickDeals {...props} />
      {adapter.capabilities.iap && (
        <>
          <GroupTitle text={t('group.more')} />
          <div className="felt piggy-mini">
            <PiggyStation fill={piggyFill(save)} size={56} />
            <span className="bar gold"><i style={{ width: `${piggyFill(save) * 100}%` }} /><span>{save.piggy.gems}/{PIGGY_CAP.gems}</span></span>
          </div>
          {['piggy_silver', 'piggy_royal'].map((sku) => <PackCard key={sku} sku={sku} {...card} note={t('vault.needFull')} />)}
          {['wheel_pack_10', 'wheel_pack_30', 'relic_bundle', 'key_pack_5', 'key_pack_15'].map((sku) => <PackCard key={sku} sku={sku} {...card} />)}
        </>
      )}
      <GroupTitle text={t('group.heroes')} />
      <PackCard sku="pack_shards_basic" {...card} />
      <PackCard sku="pack_epic_boost" {...card} />
      <PackCard sku="pack_mythic_forge" {...card} />
      <PackCard sku="legend_choice_pack" {...card} />

      <GroupTitle text={t('group.keys')} />
      <PackCard sku="pack_keys_5" {...card} />
      <PackCard sku="pack_keys_royal_3" {...card} />
      <PackCard sku="monday_supply" {...card} note={t('pack.monday')} />
      <PackCard sku="weekend_dice_bundle" {...card} note={t(isWeekend(today) ? 'pack.weekBought' : 'pack.weekend')} />

      <GroupTitle text={t('group.acts')} />
      <ul className="act-list">
        {ACTS.filter(sellable).map((sku) => {
          const p = getProduct(sku)!;
          const locked = save.bestWave < p.unlockWave! && !save.purchases.includes(sku);
          return (
            <li key={sku} className={`frame offer act${locked ? ' locked' : ''}${save.purchases.includes(sku) ? ' owned' : ''}`} data-sku={sku}>
              <span className="value-badge">{t('pack.value', { n: p.value! })}</span>
              <h2>{locked && <GameIcon name="lock" size={16} />}{productName(sku)}</h2>
              {locked ? <small>{t('pack.unlockAt', { n: p.unlockWave! })}</small> : <><PackContents save={save} sku={sku} today={today} /><BuyButton sku={sku} {...card} /></>}
            </li>
          );
        })}
      </ul>

    </>
  );
}
