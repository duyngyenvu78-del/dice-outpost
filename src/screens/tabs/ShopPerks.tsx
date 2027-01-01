// Mục Đặc Quyền theo tầng: Thẻ Tuần/Tháng (2 cột) · Bỏ QC / Tăng Tốc · Thẻ Hoàng Gia · Vé Mùa · Quỹ 50 Đợt · Bậc Hội Viên (gấp gọn).
import { useState } from 'react';
import { adapter } from '../../adapters/platform.ts';
import { SpinIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import {
  CHARTER, MONTHLY, NOADS_DAILY_GEMS, PASS_PLUS_TIERS, PASS_TIERS, PATRON_POINTS, PATRON_REWARDS, WEEKLY, anyPatronClaimable, canClaimPatron, canClaimPerk, canPurchase,
  claimPatron, claimPerk, getProduct, hasPassPlus, monthlyDaysLeft, passMax, passTier, perksOf, weeklyDaysLeft, type DailyKind,
} from '../../game/shop.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { RewardChips } from '../../ui/Rewards.tsx';
import { SkinThumb, skinName } from '../../ui/SkinCards.tsx';
import { anyFundClaimable, fundProgress, hasFund } from '../../game/fund.ts';
import { GemUnlockButton, SpeedBoost } from './ShopFree.tsx';
import type { ShopProps } from './ShopTab.tsx';

const Lines = ({ keys }: { keys: MessageKey[] }) => <ul className="ticks">{keys.map((k) => <li key={k}>{t(k)}</li>)}</ul>;

function Value({ sku }: { sku: string }) {
  const value = getProduct(sku)!.value;
  return value ? <span className="value-badge">{t('pack.value', { n: value })}</span> : null;
}

export function PerksView(props: ShopProps) {
  const { save, today, now, earn, onBuySku, onPass, onUnlock, onFund } = props;
  const iap = adapter.capabilities.iap;
  const perks = perksOf(save, today);
  const next = PATRON_POINTS[perks.level];
  const [patron, setPatron] = useState(false);
  const claim = (source: Element, kind: DailyKind) => { earn(source, (s) => claimPerk(s, kind, today)); };

  const buy = (sku: string, extend = false) => {
    const price = iap ? adapter.getProductPrice(sku) : null;
    return price && (
      <button className="btn teal wide buy" disabled={!canPurchase(save, sku, today, now)} onClick={() => onBuySku(sku)}>
        {extend ? t('perk.extend', { price: price.label }) : price.label}
      </button>
    );
  };
  const daily = (kind: DailyKind, reward: React.ReactNode) => (
    <button className="btn gold wide claim-today" data-claim={kind} disabled={!canClaimPerk(save, kind, today)} onClick={(e) => claim(e.currentTarget, kind)}>
      {t(canClaimPerk(save, kind, today) ? 'perk.claimToday' : 'shop.claimed')}<span className="price">{reward}</span>
    </button>
  );
  const timed = (sku: 'weekly_pass' | 'monthly_vip', kind: 'weekly' | 'monthly') => {
    const active = kind === 'weekly' ? perks.weekly : perks.monthly;
    if (!iap && !active) return null;
    const rule = kind === 'weekly' ? WEEKLY : MONTHLY;
    return (
      <section className={`frame offer hero-card timed${active ? ' owned' : ''}`} data-sku={sku}>
        <Value sku={sku} />
        <h2>{t(`sku.${sku}`)}</h2>
        <p className="prices"><span><GameIcon name="stone" size={20} />+{rule.gemsNow}</span><span>{t('perk.days', { n: rule.days })}</span></p>
        <Lines keys={kind === 'weekly' ? ['weekly.daily', 'weekly.coins'] : ['monthly.daily', 'monthly.speed', 'monthly.coins', 'monthly.insurance', 'monthly.pip']} />
        {active && <>
          <span className="left">{t('perk.left', { n: kind === 'weekly' ? weeklyDaysLeft(save, today) : monthlyDaysLeft(save, today) })}</span>
          {kind === 'weekly' ? daily('weekly', <><GameIcon name="stone" size={14} />{WEEKLY.dailyGems}<SpinIcon size={14} />{WEEKLY.dailySpins}</>) : daily('monthly', <><GameIcon name="stone" size={14} />{MONTHLY.dailyGems}</>)}
        </>}
        {buy(sku, active)}
      </section>
    );
  };
  const fundReady = anyFundClaimable(save);

  return (
    <>
      {(iap || perks.weekly || perks.monthly) && <div className="timed-grid">{timed('weekly_pass', 'weekly')}{timed('monthly_vip', 'monthly')}</div>}

      {(iap || perks.noAds) && <section className={`frame offer wide-card${perks.noAds ? ' owned' : ''}`} data-sku="no_ads_vip">
        <h2><GameIcon name="video" size={26} />{t('sku.no_ads_vip')}</h2>
        <Lines keys={['noads.skip', 'noads.speed', 'noads.gems', 'noads.market', 'noads.trial', 'noads.frame']} />
        {perks.noAds ? daily('noads', <><GameIcon name="stone" size={16} />{NOADS_DAILY_GEMS}</>) : buy('no_ads_vip')}
      </section>}
      {!iap && <SpeedBoost {...props} />}

      {(iap || perks.charter) && <section className={`frame offer charter${perks.charter ? ' owned' : ''}`} data-sku="lifetime_charter">
        <Value sku="lifetime_charter" />
        <h2><SkinThumb id="frame_charter" size={40} />{t('sku.lifetime_charter')}</h2>
        <p className="prices"><span><GameIcon name="stone" size={24} />+{CHARTER.gemsNow}</span></p>
        <Lines keys={['charter.spins', 'charter.speed', 'charter.market', 'charter.trial', 'charter.frame']} />
        {perks.charter ? daily('charter', <><SpinIcon size={16} />{CHARTER.dailySpins}</>) : buy('lifetime_charter')}
      </section>}

      <section className={`frame offer banner season${perks.pass ? ' owned' : ''}`} data-sku="dice_pass">
        <h2><GameIcon name="clock" size={26} />{t('sku.dice_pass')}</h2>
        <span className="left">{t('pass.tier', { n: passTier(save), max: passMax(save) })}</span>
        <Lines keys={['pass.perkKeys', 'pass.perkSkins', 'pass.perkBonus']} />
        <button className="btn gold wide open-pass" onClick={onPass}>{t('pass.open', { n: passMax(save) })}</button>
        {!perks.pass && (iap ? buy('dice_pass') : <GemUnlockButton save={save} id="dice_pass" onUnlock={onUnlock} />)}
        <div className="plus-row" data-sku="dice_pass_plus">
          <SkinThumb id="frame_season" size={34} />
          <span><b>{t('sku.dice_pass_plus')}</b><small>{t('passplus.tiers')} ({PASS_TIERS} + {PASS_PLUS_TIERS})</small></span>
        </div>
        {hasPassPlus(save) ? <button className="btn wide" disabled>{t('pack.bought')}</button>
          : iap ? buy('dice_pass_plus') : <GemUnlockButton save={save} id="dice_pass_plus" onUnlock={onUnlock} />}
      </section>

      <section className={`frame offer banner fund${hasFund(save) ? ' owned' : ''}`} data-sku="wave_fund">
        <h2><GameIcon name="trophy" size={26} />{t('fund.title')}</h2>
        <span className="bar gold"><i style={{ width: `${Math.min(100, fundProgress(save, 'wave') * 2)}%` }} /><span>Wave {Math.min(50, save.bestWave)}/50</span></span>
        <button className="btn teal wide open-fund" onClick={onFund}>{t('fund.open')}{fundReady && <i className="dot" />}</button>
      </section>

      <section className="frame offer badge-box patron-box">
        <h2><GameIcon name="shield" size={22} />{t('patron.title', { n: perks.level })}</h2>
        <span className="bar gold"><i style={{ width: `${next ? (save.perkPoints / next) * 100 : 100}%` }} /><span>{next ? `${save.perkPoints}/${next}` : t('battle.max')}</span></span>
        {perks.patronSpins > 0 && daily('patron', <><SpinIcon size={16} />{perks.patronSpins}</>)}
        {perks.level >= 2 && (
          <button className="btn teal wide" disabled={!canClaimPerk(save, 'chest', today)} onClick={(e) => claim(e.currentTarget, 'chest')}>{t('patron.weekly')}</button>
        )}
        <button className="btn wide patron-toggle" aria-expanded={patron} onClick={() => setPatron(!patron)}>
          {t(patron ? 'patron.hide' : 'patron.show')} {patron ? '▴' : '›'}{!patron && anyPatronClaimable(save) && <i className="dot" />}
        </button>
        {patron && <>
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
        </>}
      </section>
    </>
  );
}
