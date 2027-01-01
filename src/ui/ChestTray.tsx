// Khay Kho Rương lót nỉ xanh chàm: ô trống · sẵn sàng · chờ kích hoạt · đang mở.
import { useState } from 'react';
import { Chest } from '../art/Chest.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { t } from '../i18n/index.ts';
import { CHESTS, chestState, formatCountdown } from '../meta/chests.ts';
import type { Chest as ChestData, ChestTier } from '../storage.ts';

const DURATION = { stone: 'chest.15m', jade: 'chest.1h', royal: 'chest.3h' } as const;

interface Props {
  chests: (ChestData | null)[];
  now: number;
  onOpen: (index: number) => void;
  onStart: (index: number) => void;
  onEmpty: () => void;
}

export function ChestTray({ chests, now, onOpen, onStart, onEmpty }: Props) {
  const [help, setHelp] = useState(false);
  const name = (tier: ChestTier) => t(`chest.${tier}`);
  return (
    <section className="tray-box">
      <header>
        <h2>{t('chest.title')}</h2>
        <span className="count">{chests.filter(Boolean).length}/{chests.length}</span>
        <button className="help" aria-label={t('chest.help')} aria-expanded={help} onClick={() => setHelp((v) => !v)}>?</button>
        {help && <p className="bubble" role="tooltip" onClick={() => setHelp(false)}>{t('chest.info')}</p>}
      </header>
      <div className="slots">
        {chests.map((chest, i) => {
          if (!chest) {
            return (
              <button key={i} className="slot empty" onClick={onEmpty}>
                <Chest tier="stone" size={52} />
                <small>{t('chest.empty')}</small>
              </button>
            );
          }
          const state = chestState(chest, now);
          const left = chest.unlockAt - now;
          return (
            <button key={i} className={`slot ${state}`} aria-label={name(chest.tier)}
              onClick={() => (state === 'ready' ? onOpen(i) : state === 'locked' ? onStart(i) : undefined)}>
              <Chest tier={chest.tier} size={60} />
              {state === 'ready' && <><span className="open">{t('chest.open')}</span><i className="spark" /><i className="spark" /><i className="spark" /></>}
              {state === 'locked' && <small><GameIcon name="clock" size={15} />{t(DURATION[chest.tier])}</small>}
              {state === 'unlocking' && (
                <>
                  <span className="bar gold"><i style={{ width: `${100 - Math.min(100, (left / CHESTS[chest.tier].duration) * 100)}%` }} /></span>
                  <small>{formatCountdown(left)}</small>
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
