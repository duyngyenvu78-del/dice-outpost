// Nhiệm Vụ Ngày & Tuần, thanh Điểm Năng Động với 3 rương mini.
import { useState } from 'react';
import { Chest } from '../art/Chest.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { DAILY_MILESTONES, questDefs, questEntry, questsFor, type QuestMetric, type QuestScope, type RewardBundle } from '../game/meta.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import type { IconName } from '../render/icons.ts';
import type { SaveData } from '../storage.ts';
import type { Tab } from './BottomNav.tsx';
import { Dialog } from './Dialog.tsx';
import { FitText } from './FitText.tsx';
import { BundleCells, RewardChips } from './Rewards.tsx';

const ICON: Record<QuestMetric, IconName> = {
  matches: 'play', summons: 'die', merges: 'up', wave: 'compass', cardOrChest: 'cards',
  forged: 'anvil', bosses: 'skull', gambles: 'stone', chests: 'gift',
};
/** Nút ĐI nhảy tới nơi làm được nhiệm vụ. */
const TARGET: Partial<Record<QuestMetric, Tab>> = { cardOrChest: 'cards' };
const MINI = ['stone', 'jade', 'royal'] as const;

interface Props {
  save: SaveData;
  today: string;
  onClaim: (scope: QuestScope, id: string, source: Element) => RewardBundle | null;
  onMilestone: (points: number, source: Element) => RewardBundle | null;
  onGo: (tab: Tab) => void;
  onClose: () => void;
}

export function QuestsModal({ save, today, onClaim, onMilestone, onGo, onClose }: Props) {
  const [scope, setScope] = useState<QuestScope>('daily');
  const [got, setGot] = useState<RewardBundle | null>(null);
  const quests = questsFor(save.quests, today);
  const max = DAILY_MILESTONES.at(-1)!.points;
  const list = questDefs(scope).map((def) => {
    const entry = questEntry(quests, scope, def.id);
    const done = entry.value >= def.target;
    return { def, entry, done, order: entry.claimed ? 2 : done ? 0 : 1 };
  }).sort((a, b) => a.order - b.order);
  return (
    <Dialog title={t('quests.title')} onClose={onClose} className="quests">
      <div className="qtabs">
        {(['daily', 'weekly'] as const).map((s) => (
          <button key={s} className={`btn${scope === s ? ' on' : ''}`} onClick={() => setScope(s)}>{t(`quests.${s}`)}</button>
        ))}
      </div>
      {scope === 'daily' && (
        <div className="felt activity">
          <p><span>{t('quests.points')}</span><b>{quests.dailyPoints}/{max}</b></p>
          <div className="track">
            <span className="bar"><i style={{ width: `${(quests.dailyPoints / max) * 100}%` }} /></span>
            {DAILY_MILESTONES.map((m, i) => {
              const claimed = quests.claimedDailyMilestones.includes(m.points);
              const ready = !claimed && quests.dailyPoints >= m.points;
              return (
                <button key={m.points} className={`mile${ready ? ' ready' : ''}${claimed ? ' claimed' : ''}`} disabled={!ready}
                  style={{ left: `${(m.points / max) * 100}%` }} onClick={(e) => setGot(onMilestone(m.points, e.currentTarget))}>
                  <Chest tier={MINI[i]!} size={38} open={claimed} />
                  <small>{m.points}</small>
                </button>
              );
            })}
          </div>
          <div className="mile-rewards">
            {DAILY_MILESTONES.map((m) => <span key={m.points}><b>{m.points}</b><RewardChips coins={m.coins} gems={m.gems} shards={m.shards} spins={m.spins} size={14} /></span>)}
          </div>
        </div>
      )}
      {got && <div className="felt got" role="status" key={JSON.stringify(got)}><BundleCells bundle={got} /></div>}
      <ul className="qlist">
        {list.map(({ def, entry, done }) => (
          <li key={def.id} className={`quest${entry.claimed ? ' claimed' : done ? ' done' : ''}`}>
            <span className="qicon"><GameIcon name={ICON[def.metric]} size={30} /></span>
            <div>
              <b>{t(`quest.${def.id}` as MessageKey)}</b>
              <span className="bar gold"><i style={{ width: `${(entry.value / def.target) * 100}%` }} /><span>{entry.value}/{def.target}</span></span>
              <RewardChips coins={def.coins} gems={def.gems} shards={def.shards} spins={def.spins} />
            </div>
            {entry.claimed
              ? <span className="claimed-mark" title={t('quests.done')}><GameIcon name="check" size={34} /></span>
              : done
                ? <button className="btn gold act claim" onClick={(e) => setGot(onClaim(scope, def.id, e.currentTarget))}><FitText text={t('quests.claim')} /></button>
                : <button className="btn teal act" onClick={() => onGo(TARGET[def.metric] ?? 'home')}><FitText text={t('quests.go')} /></button>}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
