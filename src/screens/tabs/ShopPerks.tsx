// Mục Đặc Quyền: Bậc Hội Viên 1–8, Thẻ Tuần/Tháng, Bỏ QC, Thẻ Hoàng Gia, Vé Mùa.
import { adapter } from '../../adapters/platform.ts';
import { SpinIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import {
  CHARTER, MONTHLY, NOADS_DAILY_GEMS, PASS_PLUS_TIERS, PASS_TIERS, PATRON_POINTS, PATRON_REWARDS, WEEKLY, canClaimPatron, canClaimPerk, canPurchase,
  claimPatron, claimPerk, getProduct, hasPassPlus, monthlyDaysLeft, passMax, passTier, perksOf, weeklyDaysLeft, type DailyKind,
} from '../../game/shop.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { RewardChips } from '../../ui/Rewards.tsx';
import { SkinThumb, skinName } from '../../ui/SkinCards.tsx';
import { GemUnlockButton } from './ShopFree.tsx';
import type { ShopProps } from './ShopTab.tsx';

const Lines = ({ keys }: { keys: MessageKey[] }) => <ul className="ticks">{keys.map((k) => <li key={k}>{t(k)}</li>)}</ul>;

function Value({ sku }: { sku: string }) {
  const value = getProduct(sku)!.value;
  return value ? <span className="value-badge">{t('pack.value', { n: value })}</span> : null;
}

export function PerksView({ save, today, now, earn, onBuySku, onPass, onUnlock, onFund }: ShopProps) {
  const iap = adapter.capabilities.iap;
  const perks = perksOf(save, today);
  const next = PATRON_POINTS[perks.level];
  const claim = (source: Element, kind: DailyKind) => { earn(source, (s) => claimPerk(s, kind, today)); };

  const buy = (sku: string, extend = false) => {
    const price = iap ? adapter.getProductPrice(sku) : null;
    return price && (
      <button className="btn teal wide buy" disabled={!canPurchase(save, sku, today, now)} onClick={() => onBuySku(sku)}>
        {t(extend ? 'perk.extend' : 'shop.buyFor', { price: price.label })}
      </button>
    );
  };
  const daily = (kind: DailyKind, reward: React.ReactNode) => (
    <button className="btn gold wide claim-today" data-claim={kind} disabled={!canClaimPerk(save, kind, today)} onClick={(e) => claim(e.currentTarget, kind)}>
      {t(canClaimPerk(save, kind, today) ? 'perk.claimToday' : 'shop.claimed')}<span className="price">{reward}</span>
    </button>
  );

  return (
    <>
      {(iap || perks.weekly) && <section className={`frame offer hero-card${perks.weekly ? ' owned' : ''}`} data-sku="weekly_pass">
        <Value sku="weekly_pass" />
        <h2><GameIcon name="gift" size={26} />{t('sku.weekly_pass')}</h2>
        <p className="prices"><span><GameIcon name="stone" size={24} />+{WEEKLY.gemsNow}</span><span>{t('perk.days', { n: WEEKLY.days })}</span></p>
        <Lines keys={['weekly.daily', 'weekly.coins']} />
        {perks.weekly && <><span className="left">{t('perk.left', { n: weeklyDaysLeft(save, today) })}</span>
          {daily('weekly', <><GameIcon name="stone" size={16} />{WEEKLY.dailyGems}<SpinIcon size={16} />{WEEKLY.dailySpins}</>)}</>}
        {buy('weekly_pass', perks.weekly)}
      </section>}

      {(iap || perks.monthly) && <section className={`frame offer hero-card${perks.monthly ? ' owned' : ''}`} data-sku="monthly_vip">
        <Value sku="monthly_vip" />
        <h2><GameIcon name="calendar" size={26} />{t('sku.monthly_vip')}</h2>
        <p className="prices"><span><GameIcon name="stone" size={24} />+{MONTHLY.gemsNow}</span><span>{t('perk.days', { n: MONTHLY.days })}</span></p>
        <Lines keys={['monthly.daily', 'monthly.speed', 'monthly.coins', 'monthly.insurance', 'monthly.pip']} />
        {perks.monthly && <><span className="left">{t('perk.left', { n: monthlyDaysLeft(save, today) })}</span>
          {daily('monthly', <><GameIcon name="stone" size={16} />{MONTHLY.dailyGems}</>)}</>}
        {buy('monthly_vip', perks.monthly)}
      </section>}

      {(iap || perks.noAds) && <section className={`frame offer${perks.noAds ? ' owned' : ''}`} data-sku="no_ads_vip">
        <h2><GameIcon name="video" size={26} />{t('sku.no_ads_vip')}</h2>
        <Lines keys={['noads.skip', 'noads.speed', 'noads.gems', 'noads.market', 'noads.trial', 'noads.frame']} />
        {perks.noAds ? daily('noads', <><GameIcon name="stone" size={16} />{NOADS_DAILY_GEMS}</>) : buy('no_ads_vip')}
      </section>}

      {(iap || perks.charter) && <section className={`frame offer charter${perks.charter ? ' owned' : ''}`} data-sku="lifetime_charter">
        <Value sku="lifetime_charter" />
        <h2><SkinThumb id="frame_charter" size={40} />{t('sku.lifetime_charter')}</h2>
        <p className="prices"><span><GameIcon name="stone" size={24} />+{CHARTER.gemsNow}</span></p>
        <Lines keys={['charter.spins', 'charter.speed', 'charter.market', 'charter.trial', 'charter.frame']} />
        {perks.charter ? daily('charter', <><SpinIcon size={16} />{CHARTER.dailySpins}</>) : buy('lifetime_charter')}
      </section>}

      <section className={`frame offer${perks.pass ? ' owned' : ''}`} data-sku="dice_pass">
        {iap && <Value sku="dice_pass" />}
        <h2><GameIcon name="clock" size={26} />{t('sku.dice_pass')}</h2>
        <Lines keys={['pass.perkKeys', 'pass.perkSkins', 'pass.perkBonus']} />
        <span className="left">{t('pass.tier', { n: passTier(save), max: passMax(save) })}</span>
        <button className="btn gold wide open-pass" onClick={onPass}>{t('pass.open', { n: passMax(save) })}</button>
        {!perks.pass && (iap ? buy('dice_pass') : <GemUnlockButton save={save} id="dice_pass" onUnlock={onUnlock} />)}
      </section>

      <section className={`frame offer plus${hasPassPlus(save) ? ' owned' : ''}`} data-sku="dice_pass_plus">
        {iap && <Value sku="dice_pass_plus" />}
        <h2><SkinThumb id="frame_season" size={40} />{t('sku.dice_pass_plus')}</h2>
        <Lines keys={['passplus.all', 'passplus.tiers', 'passplus.frame']} />
        <span className="left">{PASS_TIERS} + {PASS_PLUS_TIERS}</span>
        {hasPassPlus(save) ? <button className="btn wide" disabled>{t('pack.bought')}</button>
          : iap ? buy('dice_pass_plus') : <GemUnlockButton save={save} id="dice_pass_plus" onUnlock={onUnlock} />}
      </section>

      {!iap && (
        <section className="frame offer" data-sku="wave_fund">
          <h2><GameIcon name="trophy" size={26} />{t('fund.title')}</h2>
          <button className="btn teal wide open-fund" onClick={onFund}>{t('fund.title')}</button>
        </section>
      )}

      <section className="frame offer badge-box patron-box">
        <h2><GameIcon name="shield" size={22} />{t('patron.title', { n: perks.level })}</h2>
        <span className="bar gold"><i style={{ width: `${next ? (save.perkPoints / next) * 100 : 100}%` }} /><span>{next ? `${save.perkPoints}/${next}` : t('battle.max')}</span></span>
        <small>{t(iap ? 'patron.how' : 'patron.howFree')}</small>
        <ol className="badge-list">
          {PATRON_REWARDS.map((reward, i) => {
            const rank = i + 1;
            const ready = canClaimPatron(save, rank);
            return (
              <li key={rank} className={perks.level >= rank ? 'on' : ''} data-rank={rank}>
                <b>{save.patronClaimed.includes(rank) ? '✓' : rank}</b>
                <span>
                  {t(`patron.${rank}` as MessageKey)}
                  <span className="patron-reward">
                    <RewardChips gems={reward.gems} spins={reward.spins} keys={reward.keys} relics={reward.relics} size={16} />
                    {reward.skin && <span title={skinName(reward.skin)}><SkinThumb id={reward.skin} size={26} /></span>}
                  </span>
                </span>
                {ready ? <button className="btn gold claim-rank" onClick={(e) => { earn(e.currentTarget, (s) => claimPatron(s, rank)); }}>{t('shop.claim')}</button> : <small>{PATRON_POINTS[i]}</small>}
              </li>
            );
          })}
        </ol>
        {perks.patronSpins > 0 && daily('patron', <><SpinIcon size={16} />{perks.patronSpins}</>)}
        {perks.level >= 2 && (
          <button className="btn teal wide" disabled={!canClaimPerk(save, 'chest', today)} onClick={(e) => claim(e.currentTarget, 'chest')}>{t('patron.weekly')}</button>
        )}
      </section>
    </>
  );
}
