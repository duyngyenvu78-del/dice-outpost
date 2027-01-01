// Quỹ Tiền Đồn: nhánh Miễn Phí song song Quỹ Hoàng Gia.
import { useEffect, useRef } from 'react';
import { GameIcon } from '../components/Icon.tsx';
import { FUND_SKU, anyFundClaimable, canClaimFund, fundKey, fundProgress, fundSteps, hasFund, type FundStep } from '../game/fund.ts';
import { getProduct } from '../game/shop.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { RewardChips } from './Rewards.tsx';
import { money } from './SkinCards.tsx';

interface Props {
  save: SaveData;
  onClaim: (source: Element, only?: { id: string; paid: boolean }) => void;
  onBuy: () => void;
  onClose: () => void;
}

const label = (s: FundStep) => t(`fund.${s.kind}`, { n: s.target });

export function FundModal({ save, onClaim, onBuy, onClose }: Props) {
  const royal = hasFund(save);
  const steps = fundSteps(save);
  const list = useRef<HTMLOListElement>(null);
  // Mở ra là thấy ngay mốc đầu tiên còn nhận được.
  useEffect(() => { list.current?.querySelector('.ready')?.closest('li')?.scrollIntoView({ block: 'center' }); }, []);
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
        {steps.map((s) => (
          <li key={s.id} data-step={s.id} className={fundProgress(save, s.kind) >= s.target ? 'reached' : ''}>
            <h4>{s.kind === 'clears' ? '∞ ' : ''}{label(s)}</h4>
            {cell(s, false)}{cell(s, true)}
          </li>
        ))}
      </ol>
      <div className="pass-foot">
        <button className="btn teal wide" disabled={!anyFundClaimable(save)} onClick={(e) => onClaim(e.currentTarget)}>{t('fund.claimAll')}</button>
        {!royal && <button className="btn gold wide" onClick={onBuy}>{t('fund.unlock', { price: money(getProduct(FUND_SKU)!.price) })}</button>}
      </div>
    </Dialog>
  );
}
