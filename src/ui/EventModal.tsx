// Sự Kiện Hằng Ngày: chủ đề hôm nay, đếm ngược tới 0 giờ, chuỗi mốc nhiệm vụ, lịch tuần và thưởng tuần của trận sự kiện.
import { adapter } from '../adapters/platform.ts';
import { SkinShardIcon } from '../art/SkinShard.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { EVENT_GOALS } from '../game/events.ts';
import { addDays, eventGoalsClaimed } from '../game/shop.ts';
import { t } from '../i18n/index.ts';
import { THEMES, missionsFor, themeFor, weekday, type ThemeId } from '../meta/daily.ts';
import { formatCountdown } from '../meta/progress.ts';
import type { IconName } from '../render/icons.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import { RewardChips } from './Rewards.tsx';
import { useMidnight } from './useMidnight.ts';

export const THEME_ICON: Record<ThemeId, IconName> = { lucky: 'die', merge: 'up', boss: 'skull', gold: 'coin', forge: 'anvil', coop: 'shield', festival: 'gift' };

interface Props {
  save: SaveData;
  today: string;
  /** Không truyền `index` = nhận tất cả. */
  onClaim: (source: Element, index?: number) => void;
  onDouble: (index: number) => void;
  onPlay: () => void;
  onExchange: () => void;
  onClose: () => void;
}

/** Thứ viết tắt theo ngôn ngữ đang chọn (2024-01-01 là Thứ Hai). */
const dayName = (index: number): string =>
  new Intl.DateTimeFormat(document.documentElement.lang || 'en', { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + index)));

export function EventModal({ save, today, onClaim, onDouble, onPlay, onExchange, onClose }: Props) {
  const theme = themeFor(today);
  const left = useMidnight();
  const missions = missionsFor(save, today);
  const ready = missions.filter((v) => v.ready).length;
  const now = weekday(today);
  const weekly = eventGoalsClaimed(save, today);
  const ads = !adapter.capabilities.freeRewards;
  return (
    <Dialog title={t('ev.title')} onClose={onClose} className="event-modal">
      <div className={`felt event-hero ${theme.id}`} data-theme={theme.id}>
        <span className="rain" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i}><GameIcon name={THEME_ICON[theme.id]} size={20 + (i % 3) * 6} /></i>)}</span>
        <GameIcon name={THEME_ICON[theme.id]} size={56} />
        <h3>{t(`ev.theme.${theme.id}.name`)}</h3>
        <p>{t(`ev.theme.${theme.id}.desc`)}</p>
        <span className="left">{t('ev.resets', { time: formatCountdown(left) })}</span>
      </div>

      <button className="event-wallet" onClick={onExchange}>
        <SkinShardIcon size={24} /><b>{save.skinShards}</b><span>{t('ev.exchange')}</span><i aria-hidden>›</i>
      </button>

      <ol className="missions">
        {missions.map((v) => (
          <li key={v.index} className={v.claimed ? 'done' : v.ready ? 'ready' : ''} data-mission={v.index}>
            <div className="info">
              <b>{t(`ev.m.${v.metric}`, { n: v.target })}</b>
              <span className="bar gold"><i style={{ width: `${(v.value / v.target) * 100}%` }} /><span>{v.value}/{v.target}</span></span>
              <span className="chips"><span title={t('res.skinShards')}><SkinShardIcon size={17} />+{v.shards}</span></span>
              <RewardChips coins={v.coins} gems={v.gems} spins={v.spins} keys={v.keys} size={17} />
            </div>
            {v.claimed ? (
              ads && !v.doubled
                ? <button className="btn" data-double={v.index} onClick={() => onDouble(v.index)}><GameIcon name="video" size={16} />×2<SkinShardIcon size={16} /></button>
                : <span className="mission-got"><GameIcon name="check" size={26} /><small>{t('ev.claimed')}</small></span>
            ) : <button className="btn gold" disabled={!v.ready} onClick={(e) => onClaim(e.currentTarget, v.index)}>{t('ev.claim')}</button>}
          </li>
        ))}
      </ol>
      {ready >= 2 && <button className="btn gold wide claim-all" onClick={(e) => onClaim(e.currentTarget)}>{t('ev.claimAll')} ({ready})</button>}

      <h4 className="event-sub">{t('ev.week')}</h4>
      <ol className="week-strip">
        {THEMES.map((item, i) => {
          const state = i === now ? 'now' : i < now ? 'past' : 'soon';
          const label = t(state === 'now' ? 'ev.today' : state === 'past' ? 'ev.past' : 'ev.soon');
          return (
            <li key={item.id} className={`${state} ${item.id}`} title={t(`ev.theme.${item.id}.name`)} aria-label={`${dayName(i)}: ${t(`ev.theme.${item.id}.name`)} (${label})`}>
              <small>{dayName(i)}</small>
              <GameIcon name={THEME_ICON[item.id]} size={24} />
              <i aria-hidden>{state === 'past' ? '✓' : state === 'now' ? '★' : '·'}</i>
            </li>
          );
        })}
      </ol>
      <p className="note">{t('ev.tomorrow', { name: t(`ev.theme.${themeFor(addDays(today, 1)).id}.name`) })}</p>

      <h4 className="event-sub">{t('ev.weekly')}</h4>
      <p className="note">{t(`event.${theme.battle}.desc`)}</p>
      <ul className="event-goals">
        {EVENT_GOALS[theme.battle].map((g) => (
          <li key={g.wave} className={weekly.includes(g.wave) ? 'done' : ''}>
            <b>{t('event.goal', { n: g.wave })}</b>
            <RewardChips coins={g.coins} spins={g.spins} keys={{ jade: g.jadeKeys }} size={20} />
            {weekly.includes(g.wave) && <GameIcon name="check" size={24} />}
          </li>
        ))}
      </ul>
      <button className="btn gold wide play-event" onClick={onPlay}><GameIcon name="die" size={26} />{t('event.play')}</button>
    </Dialog>
  );
}
