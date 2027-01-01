// Đăng Nhập 7 Ngày: 6 ô gọn + 1 ô lớn cho ngày 7.
import { useState } from 'react';
import { Chest } from '../art/Chest.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { LOGIN_REWARDS, canClaimLogin, loginClaimedDays, nextLoginDay, type LoginClaim, type LoginReward } from '../game/meta.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { BundleCells } from './Rewards.tsx';

function DayItems({ reward, size }: { reward: LoginReward; size: number }) {
  return (
    <span className="items">
      {reward.chest && <span><Chest tier={reward.chest} size={size + 8} /></span>}
      {reward.coins && <span><GameIcon name="coin" size={size} />{reward.coins}</span>}
      {reward.gems && <span><GameIcon name="stone" size={size} />{reward.gems}</span>}
      {reward.shards && <span className={`r-${reward.shards.rarities.at(-1)}`}><GameIcon name="shard" size={size} />{reward.shards.amount}<i className="pip" /></span>}
    </span>
  );
}

export function LoginRewardModal({ save, today, onClaim, onClose }: { save: SaveData; today: string; onClaim: () => LoginClaim | null; onClose: () => void }) {
  const [claim, setClaim] = useState<LoginClaim | null>(null);
  const streak = save.loginStreak;
  const ready = canClaimLogin(streak, today);
  const claimed = loginClaimedDays(streak, today);
  const next = nextLoginDay(streak);
  return (
    <Dialog title={t('login.title')} onClose={onClose} className="login">
      <ol className="felt days">
        {LOGIN_REWARDS.map((reward, i) => {
          const day = i + 1;
          const state = day <= claimed ? 'done' : ready && day === next ? 'today' : '';
          return (
            <li key={day} className={`day ${state}${day === 7 ? ' hero' : ''}`}>
              <small>{t('login.day', { n: day })}</small>
              <DayItems reward={reward} size={day === 7 ? 30 : 24} />
              {state === 'done' && <span className="tick"><GameIcon name="check" size={28} /></span>}
            </li>
          );
        })}
      </ol>
      {claim && (
        <div className="felt got" role="status">
          <BundleCells bundle={claim.bundle} chest={claim.openedChest ? null : claim.award.chest} />
          {claim.openedChest && <p className="note">{t('login.full')}</p>}
        </div>
      )}
      {ready
        ? <button className="btn gold wide claim" onClick={() => setClaim(onClaim())}><GameIcon name="gift" size={26} />{t('login.claim')}</button>
        : <button className="btn wide" disabled><GameIcon name="check" size={24} />{t('login.tomorrow')}</button>}
    </Dialog>
  );
}
