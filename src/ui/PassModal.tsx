// Vé Mùa Đồng Hồ: 30 mốc (+10 bản Cao Cấp), nhánh Miễn Phí + Nhánh Vàng, Nhận Tất Cả.
import { adapter } from '../adapters/platform.ts';
import { GameIcon } from '../components/Icon.tsx';
import {
  PASS_STEP, anyPassClaimable, canClaimPass, hasPass, hasPassPlus, passKey, passMax, passReward, passTier, type PassReward, type ShopSave,
} from '../game/shop.ts';
import { t } from '../i18n/index.ts';
import { Dialog } from './Dialog.tsx';
import { SkinThumb, skinName } from './SkinCards.tsx';
import { GemUnlockButton } from '../screens/tabs/ShopFree.tsx';
import type { GemUnlock } from '../game/f2p.ts';
import { KeyIcon, SpinIcon } from '../art/MetaIcons.tsx';
import { KEY_TIERS } from '../game/meta.ts';

interface Props {
  save: ShopSave;
  onClaim: (source: Element, only?: { tier: number; gold: boolean }) => void;
  onBuy: (sku: string) => void;
  onUnlock: (id: GemUnlock) => void;
  onClose: () => void;
}

function Reward({ reward }: { reward: PassReward }) {
  if (reward.skin) return <><SkinThumb id={reward.skin} size={34} /><small>{skinName(reward.skin)}</small></>;
  if (reward.keys) return <>{KEY_TIERS.map((tier) => (reward.keys![tier] ? <span key={tier}><KeyIcon tier={tier} size={30} /><b>×{reward.keys![tier]}</b></span> : null))}</>;
  if (reward.spins) return <><SpinIcon size={30} /><b>×{reward.spins}</b></>;
  if (reward.shards) return <><GameIcon name="shard" size={30} /><b>×{reward.shards.amount}</b><small>{t(`rarity.${reward.shards.rarity}`)}</small></>;
  return <><GameIcon name={reward.gems ? 'stone' : 'coin'} size={30} /><b>+{reward.gems ?? reward.coins}</b></>;
}

export function PassModal({ save, onClaim, onBuy, onUnlock, onClose }: Props) {
  const tier = passTier(save);
  const max = passMax(save);
  const gold = hasPass(save);
  const iap = adapter.capabilities.iap;
  const passPrice = iap ? adapter.getProductPrice('dice_pass')?.label : undefined;
  const plusPrice = iap ? adapter.getProductPrice('dice_pass_plus')?.label : undefined;
  const cell = (n: number, isGold: boolean) => {
    const claimed = save.passClaimed.includes(passKey(n, isGold));
    const ready = canClaimPass(save, n, isGold);
    return (
      <button className={`pass-cell${isGold ? ' gold' : ''}${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}${isGold && !gold ? ' locked' : ''}`}
        disabled={!ready} onClick={(e) => onClaim(e.currentTarget, { tier: n, gold: isGold })}>
        <Reward reward={passReward(n, isGold)} />
        {claimed && <i className="mark">✓</i>}
        {isGold && !gold && <i className="mark"><GameIcon name="lock" size={16} /></i>}
      </button>
    );
  };
  return (
    <Dialog title={t('pass.title')} onClose={onClose} className="pass-modal">
      <div className="felt pass-head">
        <p><span>{t('pass.tier', { n: tier, max })}</span><b>{Math.min(save.passXp, max * PASS_STEP)}/{max * PASS_STEP}</b></p>
        <span className="bar gold"><i style={{ width: `${tier >= max ? 100 : save.passXp % PASS_STEP}%` }} /></span>
        <small>{t('pass.how')}</small>
      </div>
      <div className="pass-cols"><span>{t('pass.free')}</span><span /><span>{t('pass.gold')}</span></div>
      <ol className="pass-list">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <li key={n} data-tier={n} className={n <= tier ? 'reached' : ''}>
            {cell(n, false)}<span className="num">{n}</span>{cell(n, true)}
          </li>
        ))}
      </ol>
      <div className="pass-foot">
        <button className="btn teal wide" disabled={!anyPassClaimable(save)} onClick={(e) => onClaim(e.currentTarget)}>{t('pass.claimAll')}</button>
        {!gold && passPrice && <button className="btn gold wide" onClick={() => onBuy('dice_pass')}>{t('pass.unlock', { price: passPrice })}</button>}
        {!hasPassPlus(save) && plusPrice && <button className="btn wide plus-buy" onClick={() => onBuy('dice_pass_plus')}>{t('sku.dice_pass_plus')} · {plusPrice}</button>}
        {!iap && !gold && <GemUnlockButton save={save} id="dice_pass" onUnlock={onUnlock} label="pass.unlockGems" />}
      </div>
    </Dialog>
  );
}
