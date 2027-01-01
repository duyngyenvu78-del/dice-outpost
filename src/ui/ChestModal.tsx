// Rương đang khóa / đang đếm giờ: thưởng dự kiến, bắt đầu mở, tua nhanh, mở ngay bằng Đá.
import { Chest } from '../art/Chest.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { CHESTS, chestState, formatCountdown, instantUnlockCostGems, isUnlockBusy } from '../game/meta.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';

import { Dialog } from './Dialog.tsx';

export const DURATION_KEY = { stone: 'chest.15m', jade: 'chest.1h', royal: 'chest.3h' } as const;

interface Props {
  save: SaveData;
  index: number;
  now: number;
  onStart: () => void;
  onSpeedUp: () => void;
  onInstant: () => void;
  onOpen: () => void;
  /** Hệ số thời gian mở (đặc quyền). */
  factor: number;
  onKey: () => void;
  onClose: () => void;
}

export function ChestModal({ save, index, now, onStart, onSpeedUp, onInstant, onOpen, onClose, factor, onKey }: Props) {
  const chest = save.chests[index];
  if (!chest) return null;
  const def = CHESTS[chest.tier];
  const state = chestState(chest, now);
  const left = chest.unlockAt - now;
  const cost = instantUnlockCostGems(chest, now, factor);
  const duration = def.duration * factor;
  const shards = def.packs.reduce<[number, number]>((sum, p) => [sum[0] + p.amount[0], sum[1] + p.amount[1]], [0, 0]);
  const busy = state === 'locked' && isUnlockBusy(save, now);
  return (
    <Dialog title={t(`chest.${chest.tier}`)} onClose={onClose} className="chest-modal">
      <div className="felt chest-stage"><Chest tier={chest.tier} size={128} /></div>
      <h3>{t('chest.expected')}</h3>
      <div className="felt cells">
        <span className="cell"><GameIcon name="coin" size={40} /><b>{def.coins.join('–')}</b></span>
        <span className="cell"><GameIcon name="stone" size={40} /><b>{def.gems.join('–')}</b></span>
        <span className="cell"><GameIcon name="shard" size={40} /><b>{shards.join('–')}</b></span>
      </div>
      {chest.tier === 'royal' && <p className="note sure">{t('chest.sure')}</p>}
      {state === 'unlocking' && (
        <div className="countdown">
          <small>{t('chest.unlocking')}</small>
          <span className="bar gold"><i style={{ width: `${100 - Math.min(100, (left / duration) * 100)}%` }} /><span>{formatCountdown(left)}</span></span>
        </div>
      )}
      {state === 'ready' && <button className="btn gold wide" onClick={onOpen}>{t('chest.open')}</button>}
      {state === 'locked' && (
        <button className="btn gold wide" disabled={busy} onClick={onStart}>
          <GameIcon name="clock" size={22} />{t('chest.startTime', { time: factor < 1 ? formatCountdown(duration) : t(DURATION_KEY[chest.tier]) })}
        </button>
      )}
      {busy && <p className="hint">{t('chest.busy')}</p>}
      {state === 'unlocking' && (
        <button className="btn gold wide" onClick={onSpeedUp}><GameIcon name="video" size={24} />{t('chest.speed')}</button>
      )}
      {state !== 'ready' && (
        <button className="btn teal wide" disabled={save.gems < cost} onClick={onInstant}>
          {t('chest.now')}<span className="price"><GameIcon name="stone" size={20} />{cost}</span>
        </button>
      )}
      {state !== 'ready' && save.goldenKeys > 0 && (
        <button className="btn use-key" onClick={onKey}><GameIcon name="key" size={22} />{t('chest.useKey', { n: save.goldenKeys })}</button>
      )}
    </Dialog>
  );
}
