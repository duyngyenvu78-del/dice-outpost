// Tiếp Tế, Tăng Tốc Phiên (quảng cáo; nơi khóa quảng cáo thì phát miễn phí / chỉ bán bằng Đá) và mở nhánh bằng Đá.
import { adapter } from '../../adapters/platform.ts';
import { KeyIcon } from '../../art/MetaIcons.tsx';
import { GameIcon } from '../../components/Icon.tsx';
import {
  BOOST_GEMS, SUPPLY, SUPPLY_IDS, boostLeft, boostSpeed, canUnlock, claimSupply, startBoost, supplyLeft, supplyWait, unlockPrice,
  type GemUnlock, type SupplyId,
} from '../../game/f2p.ts';
import type { ShopSave } from '../../game/shop.ts';
import { t, type MessageKey } from '../../i18n/index.ts';
import { formatCountdown } from '../../meta/progress.ts';
import type { ShopProps } from './ShopTab.tsx';

const ICON: Record<SupplyId, React.ReactNode> = {
  gems: <GameIcon name="stone" size={30} />, coins: <GameIcon name="coin" size={30} />, key: <KeyIcon tier="jade" size={30} />,
};

export function AdSupply({ save, today, now, earn, rewarded }: ShopProps) {
  const wait = supplyWait(save, now);
  const free = adapter.capabilities.freeRewards;
  return (
    <section className="frame offer supply">
      <h2><GameIcon name={free ? 'gift' : 'video'} size={26} />{t(free ? 'supply.free' : 'dailyAdSupply')}</h2>
      {wait > 0 && <span className="left">{t('supply.wait', { time: formatCountdown(wait) })}</span>}
      <ul className="supply-list">
        {SUPPLY_IDS.map((id) => {
          const left = supplyLeft(save, id, today);
          return (
            <li key={id}>
              <span className="reward">{ICON[id]}<b>+{SUPPLY[id].amount}</b></span>
              <small>{t('supply.left', { n: left })}</small>
              <button className="btn gold" data-supply={id} disabled={!left || wait > 0} onClick={(e) => {
                const source = e.currentTarget;
                void rewarded(`supply_${id}`).then((ok) => { if (ok) earn(source, (s) => claimSupply(s, id, today, Date.now())); });
              }}>
                {free ? t('shop.claim') : <><GameIcon name="video" size={18} />{t('watchAd')}</>}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function SpeedBoost({ save, now, run, rewarded }: ShopProps) {
  const active = boostSpeed(save, now);
  return (
    <section className="frame offer boost">
      <h2><GameIcon name="clock" size={26} />{t('boost.title')}</h2>
      <p className="note-line">{t('boost.desc')}</p>
      {active > 0 && <span className="left">{t('boost.active', { n: active, time: formatCountdown(boostLeft(save, now)) })}</span>}
      {([2, 3] as const).map((speed) => (
        <div className="boost-row" key={speed}>
          {!adapter.capabilities.freeRewards && <button className="btn gold" data-boost={speed} disabled={speed < active} onClick={() => {
            void rewarded('speed_boost').then((ok) => { if (ok) run((s) => startBoost(s, speed, Date.now(), true)); });
          }}>
            <GameIcon name="video" size={18} />{t('watchAdBoost', { n: speed })}
          </button>}
          <button className="btn teal" data-boost-gems={speed} disabled={speed < active || save.gems < BOOST_GEMS[speed]}
            onClick={() => { run((s) => startBoost(s, speed, Date.now(), false)); }}>
            {adapter.capabilities.freeRewards && `×${speed} · `}<GameIcon name="stone" size={16} />{BOOST_GEMS[speed]}
          </button>
        </div>
      ))}
    </section>
  );
}

/** Nút mở nhánh trả phí bằng Đá; tự ẩn khi đã mở. */
export function GemUnlockButton({ save, id, onUnlock, label = 'buyWithGems' }: { save: ShopSave; id: GemUnlock; onUnlock: (id: GemUnlock) => void; label?: MessageKey }) {
  if (!canUnlock(save, id)) return null;
  const price = unlockPrice(save, id);
  return (
    <button className="btn gold wide gem-unlock" data-unlock={id} disabled={save.gems < price} onClick={() => onUnlock(id)}>
      {t(label)}<span className="price"><GameIcon name="stone" size={18} />{price}</span>
    </button>
  );
}
