// Bản Đồ Quỹ Đạo Thiên Văn: 5 Đảo Nổi trên quỹ đạo cong + Bảng Soi Chiến Thuật, và Hồ Sơ Boss.
// Dựng qua portal vào body để PC được dùng cả bề ngang, không bị bó trong khung điện thoại.
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ActorCanvas, type View } from '../art/ActorCanvas.tsx';
import { KeyIcon } from '../art/MetaIcons.tsx';
import { Pip } from '../art/Pip.tsx';
import { StarSky } from '../art/StarSky.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { KEY_TIERS } from '../game/meta.ts';
import { BOSS_DOSSIER, STAGE_REWARDS, bossState, canClaimStage, isGateBoss, stageWaves, type BossEntry, type StageSave } from '../game/stages.ts';
import { getEnemy } from '../game/waves.ts';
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

/** Vị trí đảo theo tỉ lệ vùng an toàn: chữ S uốn qua 5 chặng. */
const NODES: [number, number][] = [[0, 0.86], [0.24, 0.16], [0.5, 0.74], [0.75, 0.06], [1, 0.54]];
const FOE_VIEW: View = [-62, -78, 124, 130];
/** 3 loại quái tiêu biểu của mỗi chặng (đều nằm trong bảng wave của chặng đó). */
const STAGE_MOBS: readonly (readonly string[])[] = [
  ['sand_crawler', 'dune_hopper', 'brass_sentry'],
  ['dune_hopper', 'glass_swarm', 'brass_sentry'],
  ['sand_crawler', 'clay_brute', 'brass_sentry'],
  ['glass_swarm', 'clay_brute', 'brass_sentry'],
  ['dune_hopper', 'clay_brute', 'brass_sentry'],
];

const urls = new Map<string, string>();
export function foeUrl(id: string, kind: string): string {
  let url = urls.get(id);
  if (!url) urls.set(id, (url = enemySprite(id, kind, 96).toDataURL()));
  return url;
}

const Foe = ({ boss, size }: { boss: BossEntry; size: number }) => (
  <ActorCanvas id={boss.id} draw={(c, pose) => drawEnemy(c, boss.id, boss.kind, pose)} view={FOE_VIEW} width={size} height={size * 1.05} animate label={t(`enemy.${boss.id}` as MessageKey)} />
);

type Point = [number, number];

/** Đường cong Catmull-Rom liền mạch qua các đảo: mỗi đoạn là 1 lệnh C của cùng một dải. */
function curve(points: Point[]): string[] {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]!;
  return points.slice(0, -1).map((p1, i) => {
    const p0 = at(i - 1), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `M${p1[0]} ${p1[1]}C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  });
}

/** Bố cục theo cỡ khung thật: chừa lề để vòng la bàn, Pip và cờ Wave 50 không chạm cạnh. */
function layout(w: number, h: number) {
  const size = Math.round(Math.max(62, Math.min(176, w * 0.19, h * 0.3)));
  const padX = Math.max(72, size * 0.62 + 14);
  const padTop = Math.max(72, size * 0.62 + 30);
  const padBottom = Math.max(h < 340 ? 58 : 72, size * 0.62 + 18);
  const points = NODES.map(([x, y]): Point => [
    Math.round(padX + x * Math.max(0, w - padX * 2)),
    Math.round(padTop + y * Math.max(0, h - padTop - padBottom)),
  ]);
  return { size, points };
}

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
          <button className="close" data-back onClick={onClose} aria-label={t('common.close')}>✕</button>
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
  const box = useRef<HTMLDivElement>(null);
  const [[w, h], setBox] = useState<Point>([0, 0]);
  const [dots, setDots] = useState<Point[]>([]);
  const active = useRef<SVGPathElement>(null);
  const done = Math.max(0, save.bestWave - stageWaves(current)[0] + 1);
  const status = (stage: number) => stageStatus(stage, save.bestWave, save.totalClears);
  const inProgress = status(current) === 'current';
  /** Đoạn mang tiến độ: từ đảo đang chinh phục tới đảo kế; chặng cuối dùng đoạn dẫn vào nó. */
  const live = Math.min(current - 1, STAGE_COUNT - 2);

  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setBox([el.clientWidth, el.clientHeight]);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { size, points } = layout(w, h);
  const paths = curve(points);

  useLayoutEffect(() => {
    const path = active.current;
    if (!path || !w) return setDots([]);
    const length = path.getTotalLength();
    setDots(Array.from({ length: 10 }, (_, i) => {
      const p = path.getPointAtLength(length * (0.27 + (i * 0.46) / 9));
      return [p.x, p.y];
    }));
  }, [w, h, live, inProgress]);

  return (
    <div className="orbit" ref={box}>
      <StarSky seed={21} />
      {w > 0 && (
        <>
          <svg className="orbit-path" width={w} height={h} aria-hidden>
            <path className="ribbon" d={paths.join('')} />
            {paths.map((d, i) => {
              const state = status(i + 1);
              return <path key={i} ref={inProgress && i === live ? active : undefined} d={d} className={state === 'cleared' ? 'lit' : i === live && inProgress ? 'now' : 'ahead'} />;
            })}
            {inProgress && (
              <circle className="comet" r="3.500">
                <animateMotion dur="3.6s" repeatCount="indefinite" path={paths[live]} />
              </circle>
            )}
          </svg>
          {inProgress && dots.map(([x, y], i) => <i key={i} className={`wave-dot${i < done ? ' on' : ''}`} style={{ left: x, top: y }} />)}
          {points.map(([x, y], i) => {
            const stage = i + 1;
            const state = status(stage);
            return (
              <button key={stage} className={`isle-node ${state}${picked === stage ? ' picked' : ''}`} data-stage={stage} aria-pressed={picked === stage}
                aria-label={`${t('lobby.stage', { n: stage })} · ${t(`stage.${stage}` as MessageKey)} · ${t(`map.${state}`)}`}
                style={{ left: x, top: y, width: size }} onClick={() => onPick(stage)}>
                {picked === stage && (
                  <svg className="compass" viewBox="-50 -50 100 100" aria-hidden>
                    <circle r="46" fill="none" stroke="#d9ad4c" strokeWidth="1.600" />
                    <circle r="42.500" fill="none" stroke="#f4c753" strokeWidth="2.600" strokeDasharray="1 5.670" />
                    {[0, 90, 180, 270].map((a) => <path key={a} d="M0-50l3 5-3 5-3-5z" fill="#fff0b8" transform={`rotate(${a})`} />)}
                  </svg>
                )}
                <span className="art"><IsleArt stage={stage} /></span>
                {state === 'locked' && <><i className="mist" /><i className="mark lock"><GameIcon name="lock" size={13} /></i></>}
                {canClaimStage(save, stage) ? <i className="mark gift"><GameIcon name="gift" size={22} /></i> : state === 'cleared' && <i className="mark won" />}
                {state === 'current' && <><i className="halo" /><span className="rider"><Pip size={44} skin={mascot} animate /></span></>}
                {stage === STAGE_COUNT && <span className={`flag50${save.totalClears > 0 ? ' on' : ''}`}>{t('map.wave', { n: 50 })}</span>}
                <b className="num">{stage}</b>
              </button>
            );
          })}
        </>
      )}
    </div>
  );
}

function Inspector({ save, stage, onClaim, onSortie, onAiProfile }: { save: Props['save']; stage: number; onClaim: Props['onClaim']; onSortie: () => void; onAiProfile: Props['onAiProfile'] }) {
  const [a, b] = stageWaves(stage);
  const theme = STAGES[stage - 1]!;
  const foes = BOSS_DOSSIER.filter((x) => x.stage === stage);
  const reward = STAGE_REWARDS[stage - 1]!;
  const claimed = save.claimedStageMilestones.includes(stage);
  const ready = canClaimStage(save, stage);
  return (
    <aside className="inspector" data-inspect={stage}>
      <section className="ins-card ins-head">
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
      </section>
      <div className="foe-pair">
        {foes.map((foe) => (
          <section className={`ins-card leader ${foe.kind}`} key={foe.id} data-leader={foe.kind}>
            <small className="foe-kind">{t(foe.kind === 'boss' ? 'map.bossOne' : 'map.miniOne')} · {t('map.wave', { n: foe.wave })}</small>
            <span className="boss-stage" style={{ background: `radial-gradient(circle, ${theme.accent}, ${theme.slotDeep} 75%)` }}><Foe boss={foe} size={64} /></span>
            <b>{t(`enemy.${foe.id}` as MessageKey)}</b>
            <span className="limit">
              {foe.limit ? <><small>{t('map.limit')}</small><span className="meter"><i style={{ width: `${(foe.limit / 60) * 100}%` }} /></span><strong>{foe.limit}s</strong></> : <small>{t('map.noLimit')}</small>}
            </span>
            <p>{t(`boss.counter.${foe.counter}`)}</p>
          </section>
        ))}
      </div>
      <section className="ins-card mobs">
        <small className="cap">{t('map.mobs')}</small>
        <ul>
          {STAGE_MOBS[stage - 1]!.map((id) => {
            const kind = getEnemy(id).kind;
            return <li key={id}><img src={foeUrl(id, kind)} alt="" /><span>{t(`enemy.${id}` as MessageKey)}</span></li>;
          })}
        </ul>
        <p>{t(`stage.note.${stage}` as MessageKey)}</p>
      </section>
      <section className={`ins-card stage-reward${ready ? ' ready' : ''}`}>
        <small className="cap">{t('map.reward')}</small>
        <span className="stage-loot">
          <span><GameIcon name="coin" size={28} />{reward.coins}</span>
          <span><GameIcon name="stone" size={28} />{reward.gems}</span>
          {KEY_TIERS.map((tier) => (reward.keys[tier] ? <span key={tier}><KeyIcon tier={tier} size={28} />{reward.keys[tier]}</span> : null))}
          {Object.entries(reward.shards).map(([id, n]) => <span key={id}><ShardIcon id={id} size={28} />{n}</span>)}
        </span>
        <div className="reward-state">
          {claimed ? <span className="done">✓ {t('map.claimed')}</span>
            : ready ? <button className="btn gold claim-stage" onClick={(e) => onClaim(e.currentTarget, stage)}>{t('map.claim')}</button>
              : <span className="need-wave">{t('map.reach', { n: b })}</span>}
        </div>
      </section>
      <div className="ins-launch">
        <div className="bot-row"><AllyPill value={save.selectedAiProfile} onPick={onAiProfile} /></div>
        <div className="cta-wrap"><CtaButton className="sortie" onClick={onSortie}>{t('lobby.sortie')}</CtaButton></div>
        <p className="atlas-note">{t('map.note')}</p>
      </div>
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
