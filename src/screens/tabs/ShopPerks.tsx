// Mục Đặc Quyền: Huy Hiệu Gác Đêm, Thẻ Tháng, Bỏ QC, Vé Mùa.
import { GameIcon } from '../../components/Icon.tsx';
import {
  BADGE_POINTS, MONTHLY, NOADS_DAILY_GEMS, PASS_TIERS, canClaimPerk, claimPerk, getProduct, monthlyDaysLeft, passTier, perksOf, type DailyKind,
} from '../../game/shop.ts';
import { mulberry32 } from '../../game/rng.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { money } from '../../ui/SkinCards.tsx';
import type { ShopProps } from './ShopTab.tsx';

const Lines = ({ keys }: { keys: MessageKey[] }) => <ul className="ticks">{keys.map((k) => <li key={k}>{t(k)}</li>)}</ul>;

export function PerksView({ save, today, run, say, onBuySku, onPass }: ShopProps) {
  const perks = perksOf(save, today);
  const next = BADGE_POINTS[perks.level];
  const days = monthlyDaysLeft(save, today);
  const claim = (kind: DailyKind) => {
    const got = run((s) => claimPerk(s, kind, today, mulberry32(Date.now() >>> 0)));
    if (got) say(t('shop.got'));
  };
  const price = (sku: string) => money(getProduct(sku)!.price);
  return (
    <>
      <section className="frame offer badge-box">
        <h2><GameIcon name="shield" size={22} />{t('badge.title', { n: perks.level })}</h2>
        <span className="bar gold"><i style={{ width: `${next ? (save.perkPoints / next) * 100 : 100}%` }} /><span>{next ? `${save.perkPoints}/${next}` : t('battle.max')}</span></span>
        <small>{t('badge.how')}</small>
        <ol className="badge-list">
          {BADGE_POINTS.map((points, i) => (
            <li key={points} className={perks.level > i ? 'on' : ''}>
              <b>{perks.level > i ? '✓' : i + 1}</b>
              <span>{t(`badge.${i + 1}` as MessageKey)}</span>
              <small>{points}</small>
            </li>
          ))}
        </ol>
        {perks.dailyKeys > 0 && (
          <button className="btn gold wide" disabled={!canClaimPerk(save, 'keys', today)} onClick={() => claim('keys')}>
            <GameIcon name="key" size={18} />{t('badge.dailyKeys', { n: perks.dailyKeys })}
          </button>
        )}
        {perks.level >= 2 && (
          <button className="btn teal wide" disabled={!canClaimPerk(save, 'weekly', today)} onClick={() => claim('weekly')}>{t('badge.weekly')}</button>
        )}
      </section>

      <section className={`frame offer hero-card${perks.monthly ? ' owned' : ''}`} data-sku="monthly_vip">
        <h2><GameIcon name="calendar" size={26} />{t('sku.monthly_vip')}</h2>
        <p className="prices"><span><GameIcon name="stone" size={24} />+{MONTHLY.gemsNow}</span><span><GameIcon name="key" size={24} />+{MONTHLY.keysNow}</span></p>
        <Lines keys={['monthly.daily', 'monthly.queue', 'monthly.speed', 'monthly.coins', 'monthly.insurance', 'monthly.pip']} />
        {perks.monthly && (
          <>
            <span className="left">{t('perk.left', { n: days })}</span>
            <button className="btn gold wide claim-today" disabled={!canClaimPerk(save, 'monthly', today)} onClick={() => claim('monthly')}>
              {t(canClaimPerk(save, 'monthly', today) ? 'perk.claimToday' : 'shop.claimed')}
              <span className="price"><GameIcon name="stone" size={16} />{MONTHLY.dailyGems}<GameIcon name="coin" size={16} />{MONTHLY.dailyCoins}</span>
            </button>
          </>
        )}
        <button className="btn teal wide buy" onClick={() => onBuySku('monthly_vip')}>
          {t(perks.monthly ? 'perk.extend' : 'shop.buyFor', { price: price('monthly_vip') })}
        </button>
      </section>

      <section className={`frame offer${perks.noAds ? ' owned' : ''}`} data-sku="no_ads_vip">
        <h2><GameIcon name="video" size={26} />{t('sku.no_ads_vip')}</h2>
        <Lines keys={['noads.skip', 'noads.speed', 'noads.gems', 'noads.chest', 'noads.market', 'noads.trial', 'noads.frame']} />
        {perks.noAds ? (
          <button className="btn gold wide" disabled={!canClaimPerk(save, 'noads', today)} onClick={() => claim('noads')}>
            {t(canClaimPerk(save, 'noads', today) ? 'perk.claimToday' : 'shop.claimed')}<span className="price"><GameIcon name="stone" size={16} />{NOADS_DAILY_GEMS}</span>
          </button>
        ) : <button className="btn teal wide buy" onClick={() => onBuySku('no_ads_vip')}>{t('shop.buyFor', { price: price('no_ads_vip') })}</button>}
      </section>

      <section className={`frame offer${perks.pass ? ' owned' : ''}`} data-sku="dice_pass">
        <h2><GameIcon name="clock" size={26} />{t('sku.dice_pass')}</h2>
        <Lines keys={['pass.perkKeys', 'pass.perkSkins', 'pass.perkBonus']} />
        <span className="left">{t('pass.tier', { n: passTier(save.passXp), max: PASS_TIERS })}</span>
        <button className="btn gold wide open-pass" onClick={onPass}>{t('pass.open')}</button>
      </section>
    </>
  );
}
