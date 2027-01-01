// Quỹ Tiến Trình 50 Đợt: 10 mốc Wave, 2 cột Miễn Phí | Hoàng Gia gắn với bestWave; thêm mốc Chuỗi Thắng và Vô Tận.
import { adapter } from '../adapters/platform.ts';
import { useEffect, useRef } from 'react';
import { GameIcon } from '../components/Icon.tsx';
import { FUND_SKU, anyFundClaimable, canClaimFund, fundKey, fundProgress, fundSteps, hasFund, type FundStep } from '../game/fund.ts';
import { GemUnlockButton } from '../screens/tabs/ShopFree.tsx';
import type { GemUnlock } from '../game/f2p.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { RewardChips } from './Rewards.tsx';

interface Props {
  save: SaveData;
  onClaim: (source: Element, only?: { id: string; paid: boolean }) => void;
  onBuy: () => void;
  onUnlock: (id: GemUnlock) => void;
  onClose: () => void;
}

const label = (s: FundStep) => t(`fund.${s.kind}`, { n: s.target });

export function WaveFundModal({ save, onClaim, onBuy, onUnlock, onClose }: Props) {
  const royal = hasFund(save);
  const price = adapter.capabilities.iap ? adapter.getProductPrice(FUND_SKU)?.label : undefined;
  const steps = fundSteps(save);
  const list = useRef<HTMLOListElement>(null);
  // Mở ra là thấy ngay mốc đầu tiên còn nhận được.
  // Chỉ cuộn danh sách: scrollIntoView sẽ đẩy luôn cả khung app (overflow hidden) trên màn thấp.
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector('.ready')?.closest('li');
    if (box && row) box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight - row.clientHeight) / 2;
  }, []);
  const total = steps.filter((s) => s.kind !== 'clears').reduce((n, s) => n + s.paid.gems, 0);
  const cell = (s: FundStep, paid: boolean) => {
    const reward = paid ? s.paid : s.free;
    const claimed = save.fundClaimed.includes(fundKey(s.id, paid));
    const ready = canClaimFund(save, s, paid);
    return (
      <button className={`pass-cell${paid ? ' gold' : ''}${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}${paid && !royal ? ' locked' : ''}`}
        disabled={!ready} onClick={(e) => onClaim(e.currentTarget, { id: s.id, paid })}>
        <RewardChips coins={reward.coins} gems={reward.gems} spins={reward.spins} keys={reward.keys} relics={reward.relics} size={18} />
        {ready && <strong>{t('shop.claim')}</strong>}
        {claimed && <i className="mark">✓</i>}
        {paid && !royal && <i className="mark"><GameIcon name="lock" size={16} /></i>}
      </button>
    );
  };
  return (
    <Dialog title={t('fund.title')} onClose={onClose} className="pass-modal fund-modal">
      <div className="felt pass-head">
        <p><span>{t('res.record')}</span><b>Wave {save.bestWave}</b></p>
        <small>{t('fund.total', { n: total })}</small>
      </div>
      <div className="pass-cols fund-cols"><span>{t('fund.free')}</span><span>{t('fund.royal')}</span></div>
      <ol className="pass-list fund-list" ref={list}>
        {steps.map((s, i) => (
          <li key={s.id} data-step={s.id} className={`${fundProgress(save, s.kind) >= s.target ? 'reached' : ''}${s.kind !== 'wave' && steps[i - 1]?.kind === 'wave' ? ' extra' : ''}`}>
            {s.kind !== 'wave' && steps[i - 1]?.kind === 'wave' && <h3>{t('fund.extra')}</h3>}
            <h4>{s.kind === 'clears' ? '∞ ' : ''}{label(s)}</h4>
            {cell(s, false)}{cell(s, true)}
          </li>
        ))}
      </ol>
      <div className="pass-foot">
        <button className="btn teal wide" disabled={!anyFundClaimable(save)} onClick={(e) => onClaim(e.currentTarget)}>{t('fund.claimAll')}</button>
        {!royal && price && <button className="btn gold wide" onClick={onBuy}>{t('fund.unlock', { price })}</button>}
        {!royal && !adapter.capabilities.iap && <GemUnlockButton save={save} id="wave_fund" onUnlock={onUnlock} label="fund.unlockGems" />}
      </div>
    </Dialog>
  );
}
