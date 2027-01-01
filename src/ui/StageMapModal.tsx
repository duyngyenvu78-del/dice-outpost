// Bản Đồ Quỹ Đạo Thiên Văn: 5 Đảo Nổi trên quỹ đạo cong + Bảng Soi Chiến Thuật, và Hồ Sơ Boss.
// Dựng qua portal vào body để PC được dùng cả bề ngang, không bị bó trong khung điện thoại.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ActorCanvas, type View } from '../art/ActorCanvas.tsx';
import { KeyIcon } from '../art/MetaIcons.tsx';
import { Pip } from '../art/Pip.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { KEY_TIERS } from '../game/meta.ts';
import { BOSS_DOSSIER, STAGE_REWARDS, bossState, canClaimStage, isGateBoss, stageWaves, type BossEntry, type StageSave } from '../game/stages.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { STAGE_COUNT, currentStage, stageStatus } from '../meta/progress.ts';
import { STAGES } from '../render/palette.ts';
import { drawEnemy, enemySprite } from '../render/unitArt.ts';
import { IsleArt } from './atlasArt.tsx';
import type { AiProfileId } from '../game/types.ts';
import { AllyPill } from './AllyPicker.tsx';
import { CtaButton } from './CtaButton.tsx';
import { ShardIcon } from './Rewards.tsx';

export type AtlasView = 'orbit' | 'bosses';

/** Tâm đảo theo % khung bản đồ; điểm cuối là đích Wave 50. */
const NODES: [number, number][] = [[10, 68], [29.5, 34], [50, 66], [70, 32], [88, 60], [96, 14]];
const FOE_VIEW: View = [-62, -78, 124, 130];

const urls = new Map<string, string>();
function foeUrl(id: string, kind: string): string {
  let url = urls.get(id);
  if (!url) urls.set(id, (url = enemySprite(id, kind, 96).toDataURL()));
  return url;
}

const Foe = ({ boss, size }: { boss: BossEntry; size: number }) => (
  <ActorCanvas id={boss.id} draw={(c, pose) => drawEnemy(c, boss.id, boss.kind, pose)} view={FOE_VIEW} width={size} height={size * 1.05} animate label={t(`enemy.${boss.id}` as MessageKey)} />
);

/** Điểm trên đoạn đường cong giữa 2 đảo (cùng công thức với path SVG). */
function onSegment(i: number, k: number): [number, number] {
  const [x0, y0] = NODES[i]!;
  const [x1, y1] = NODES[i + 1]!;
  const mid = (x0 + x1) / 2;
  const u = 1 - k;
  return [u ** 3 * x0 + 3 * u * k * mid + k ** 3 * x1, (u ** 3 + 3 * u * u * k) * y0 + (3 * u * k * k + k ** 3) * y1];
}
const segment = (i: number): string => {
  const [x0, y0] = NODES[i]!;
  const [x1, y1] = NODES[i + 1]!;
  const mid = (x0 + x1) / 2;
  return `M${x0} ${y0}C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}`;
};

interface Props {
  save: StageSave & { selectedAiProfile: AiProfileId };
  onAiProfile: (id: AiProfileId) => void;
  /** Skin Pip đang mặc. */
  mascot: string;
  initialView?: AtlasView;
  onClaim: (source: Element, stage: number) => void;
  onSortie: () => void;
  onClose: () => void;
}

export function StageMapModal({ save, mascot, initialView = 'orbit', onClaim, onSortie, onClose, onAiProfile }: Props) {
  const current = currentStage(save.bestWave, save.totalClears);
  const [view, setView] = useState<AtlasView>(initialView);
  const [picked, setPicked] = useState(current);
  const pick = (stage: number) => { setPicked(stage); setView('orbit'); };

  return createPortal(
    <div className="veil atlas-veil" onClick={onClose}>
      <section className="atlas" role="dialog" aria-modal="true" aria-label={t('map.title')} onClick={(e) => e.stopPropagation()}>
        <header className="atlas-head">
          <h2>{t('map.title')}</h2>
          <button className="close" onClick={onClose} aria-label={t('common.close')}>✕</button>
          <span className="atlas-chip">{t('map.progress', { n: Math.min(50, save.bestWave) })}</span>
          <div className="atlas-switch" role="tablist">
            {(['orbit', 'bosses'] as const).map((id) => (
              <button key={id} role="tab" aria-selected={view === id} data-view={id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{t(`map.${id}`)}</button>
            ))}
          </div>
        </header>
        {view === 'orbit' ? (
          <div className="atlas-body">
            <Orbit save={save} mascot={mascot} picked={picked} current={current} onPick={setPicked} />
            <Inspector save={save} stage={picked} onClaim={onClaim} onSortie={onSortie} onAiProfile={onAiProfile} />
          </div>
        ) : <Dossier save={save} onPick={pick} />}
      </section>
    </div>,
    document.body,
  );
}

function Orbit({ save, mascot, picked, current, onPick }: { save: StageSave; mascot: string; picked: number; current: number; onPick: (stage: number) => void }) {
  const done = save.bestWave - stageWaves(current)[0] + 1;
  const status = (stage: number) => stageStatus(stage, save.bestWave, save.totalClears);
  return (
    <div className="orbit">
      <svg className="orbit-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: STAGE_COUNT }, (_, i) => (
          <path key={i} d={segment(i)} className={status(i + 1) === 'cleared' ? 'lit' : status(i + 1) === 'current' ? 'now' : ''} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      {status(current) === 'current' && Array.from({ length: 10 }, (_, i) => {
        const [x, y] = onSegment(current - 1, 0.24 + (i * 0.52) / 9);
        return <i key={i} className={`wave-dot${i < done ? ' on' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} />;
      })}
      <span className={`finish${save.totalClears > 0 ? ' on' : ''}`} style={{ left: `${NODES[5]![0]}%`, top: `${NODES[5]![1]}%` }}>50</span>
      {NODES.slice(0, STAGE_COUNT).map(([x, y], i) => {
        const stage = i + 1;
        const state = status(stage);
        return (
          <button key={stage} className={`isle-node ${state}${picked === stage ? ' picked' : ''}`} data-stage={stage} aria-pressed={picked === stage}
            aria-label={`${t('lobby.stage', { n: stage })} · ${t(`stage.${stage}` as MessageKey)} · ${t(`map.${state}`)}`}
            style={{ left: `${x}%`, top: `${y}%` }} onClick={() => onPick(stage)}>
            <span className="art"><IsleArt stage={stage} /></span>
            {picked === stage && (
              <svg className="compass" viewBox="-50 -50 100 100" aria-hidden>
                <circle r="46" fill="none" stroke="#d9ad4c" strokeWidth="2.400" />
                <circle r="41" fill="none" stroke="#f4c753" strokeWidth="3.500" strokeDasharray="1.2 5.24" />
                {[0, 90, 180, 270].map((a) => <path key={a} d="M0-50l3.500 6-3.500 6-3.500-6z" fill="#fff0b8" transform={`rotate(${a})`} />)}
              </svg>
            )}
            {canClaimStage(save, stage) ? <i className="mark gift"><GameIcon name="gift" size={22} /></i> : state === 'cleared' && <i className="mark won" />}
            {state === 'locked' && <i className="mark lock"><GameIcon name="lock" size={16} /></i>}
            {state === 'current' && <><i className="halo" /><span className="rider"><Pip size={44} skin={mascot} animate /></span></>}
            <b className="num">{stage}</b>
          </button>
        );
      })}
    </div>
  );
}

function Inspector({ save, stage, onClaim, onSortie, onAiProfile }: { save: Props['save']; stage: number; onClaim: Props['onClaim']; onSortie: () => void; onAiProfile: Props['onAiProfile'] }) {
  const [a, b] = stageWaves(stage);
  const theme = STAGES[stage - 1]!;
  const foes = BOSS_DOSSIER.filter((x) => x.stage === stage);
  const boss = foes.find((x) => x.kind === 'boss')!;
  const reward = STAGE_REWARDS[stage - 1]!;
  const claimed = save.claimedStageMilestones.includes(stage);
  const ready = canClaimStage(save, stage);
  return (
    <aside className="inspector" data-inspect={stage}>
      <header style={{ borderImageSource: `linear-gradient(90deg, ${theme.accent}, ${theme.slotDeep})` }}>
        <h3>{t('lobby.stage', { n: stage })} · {t(`stage.${stage}` as MessageKey)}</h3>
        <small>{t('map.waves', { a, b })}</small>
      </header>
      <ol className="wave-track" aria-label={t('map.track')}>
        {Array.from({ length: 10 }, (_, i) => {
          const wave = a + i;
          const foe = foes.find((x) => x.wave === wave);
          return (
            <li key={wave} className={`${save.bestWave >= wave ? 'on' : ''}${foe ? ` ${foe.kind}` : ''}`}>
              {foe ? <img src={foeUrl(foe.id, foe.kind)} alt={t(`enemy.${foe.id}` as MessageKey)} /> : <i />}
              <small>{wave}</small>
            </li>
          );
        })}
      </ol>
      <div className="boss-box">
        <span className="boss-stage" style={{ background: `radial-gradient(circle, ${theme.accent}, ${theme.slotDeep} 75%)` }}><Foe boss={boss} size={76} /></span>
        <div>
          <b>{t(`enemy.${boss.id}` as MessageKey)}</b>
          <span className="limit"><small>{t('map.limit')}</small><span className="meter"><i style={{ width: `${(boss.limit / 60) * 100}%` }} /></span><strong>{boss.limit}s</strong></span>
          <p>{t(`boss.counter.${boss.counter}`)}</p>
        </div>
      </div>
      <div className={`stage-reward${ready ? ' ready' : ''}`}>
        <small>{t('map.reward')}</small>
        <span className="stage-loot">
          <span><GameIcon name="coin" size={26} />{reward.coins}</span>
          <span><GameIcon name="stone" size={26} />{reward.gems}</span>
          {KEY_TIERS.map((tier) => (reward.keys[tier] ? <span key={tier}><KeyIcon tier={tier} size={26} />{reward.keys[tier]}</span> : null))}
          {Object.entries(reward.shards).map(([id, n]) => <span key={id}><ShardIcon id={id} size={26} />{n}</span>)}
        </span>
        {claimed ? <span className="done">✓ {t('map.claimed')}</span>
          : ready ? <button className="btn gold claim-stage" onClick={(e) => onClaim(e.currentTarget, stage)}>{t('map.claim')}</button>
            : <span className="need-wave">{t('map.reach', { n: b })}</span>}
      </div>
      <div className="bot-row"><AllyPill value={save.selectedAiProfile} onPick={onAiProfile} /></div>
      <div className="cta-wrap"><CtaButton className="sortie" onClick={onSortie}>{t('lobby.sortie')}</CtaButton></div>
      <p className="atlas-note">{t('map.note')}</p>
    </aside>
  );
}

function Dossier({ save, onPick }: { save: StageSave; onPick: (stage: number) => void }) {
  return (
    <div className="dossier">
      {(['boss', 'miniboss'] as const).map((kind) => (
        <section key={kind}>
          <h3>{t(`map.${kind}`)}</h3>
          <ul>
            {BOSS_DOSSIER.filter((x) => x.kind === kind).map((boss) => {
              const state = bossState(save, boss.wave);
              return (
                <li key={boss.id}>
                  <button className={`foe-card ${state}`} data-boss={boss.id} onClick={() => onPick(boss.stage)}>
                    <span className="portrait" style={{ background: `radial-gradient(circle, ${STAGES[boss.stage - 1]!.accent}, ${STAGES[boss.stage - 1]!.slotDeep} 78%)` }}><Foe boss={boss} size={84} /></span>
                    <b>{t(`enemy.${boss.id}` as MessageKey)}</b>
                    <small>{t('lobby.stage', { n: boss.stage })} · W{boss.wave}</small>
                    <span className="hp" aria-label={`${t('map.hp')} ${boss.bars}/5`}>
                      {t('map.hp')} {Array.from({ length: 5 }, (_, i) => <i key={i} className={i < boss.bars ? 'on' : ''} />)}
                    </span>
                    <small className="limit-line"><GameIcon name="clock" size={13} />{boss.limit ? `${boss.limit}s` : t('map.noLimit')}</small>
                    <p>{t(`boss.trait.${boss.id}` as MessageKey)}{isGateBoss(boss.wave) ? ` ${t('boss.gate')}` : ''}</p>
                    <em>{t(`boss.state.${state}`)}</em>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
