// Sự Kiện Xoay Tuần: luật tuần này, mốc thưởng, xem trước tuần sau.
import { GameIcon } from '../components/Icon.tsx';
import { EVENT_GOALS, EVENT_IDS, eventDaysLeft, eventFor, type EventId } from '../game/events.ts';
import { addDays, eventGoalsClaimed } from '../game/shop.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { RewardChips } from './Rewards.tsx';

const ART: Record<EventId, 'die' | 'skull' | 'coin'> = { dice_rain: 'die', boss_rush: 'skull', golden_fair: 'coin' };

export function EventModal({ save, today, onPlay, onClose }: { save: SaveData; today: string; onPlay: () => void; onClose: () => void }) {
  const id = eventFor(today);
  const claimed = eventGoalsClaimed(save, today);
  const next = EVENT_IDS[(EVENT_IDS.indexOf(id) + 1) % EVENT_IDS.length]!;
  return (
    <Dialog title={t('event.title')} onClose={onClose} className="event-modal">
      <div className={`felt event-hero ${id}`}>
        <span className="rain" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i}><GameIcon name={ART[id]} size={20 + (i % 3) * 6} /></i>)}</span>
        <GameIcon name={ART[id]} size={70} />
        <h3>{t(`event.${id}.name`)}</h3>
        <p>{t(`event.${id}.desc`)}</p>
        <span className="left">{t('event.left', { n: eventDaysLeft(today) })}</span>
      </div>
      <ul className="event-goals">
        {EVENT_GOALS[id].map((g) => (
          <li key={g.wave} className={claimed.includes(g.wave) ? 'done' : ''}>
            <b>{t('event.goal', { n: g.wave })}</b>
            <RewardChips coins={g.coins} spins={g.spins} keys={{ jade: g.jadeKeys }} size={20} />
            {claimed.includes(g.wave) && <GameIcon name="check" size={24} />}
          </li>
        ))}
      </ul>
      <button className="btn gold wide play-event" onClick={onPlay}><GameIcon name="die" size={26} />{t('event.play')}</button>
      <p className="note">{t('event.next', { name: t(`event.${next}.name`), date: addDays(today, eventDaysLeft(today)) })}</p>
    </Dialog>
  );
}
