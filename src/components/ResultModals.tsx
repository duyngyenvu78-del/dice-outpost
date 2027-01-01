// Thắng / Thua / Tạm dừng trên cùng một vỏ đá sa thạch vát cạnh, viền đồng bạc, 4 đinh tán.
import { SpeedPicker } from './SpeedPicker.tsx';
import { useState, type ReactNode } from 'react';
import { KeyIcon } from '../art/MetaIcons.tsx';
import type { RewardBundle, Settlement } from '../game/meta.ts';
import type { LoseReason } from '../game/types.ts';
import { WAVE_COUNT } from '../game/waves.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { FitText } from '../ui/FitText.tsx';
import { useRewardFx } from '../ui/RewardFxProvider.tsx';
import { RewardChips, ShardIcon, useCountUp } from '../ui/Rewards.tsx';
import { GameIcon } from './Icon.tsx';

function Slab({ kind, label, crown, children }: { kind: 'win' | 'lose' | 'pause'; label: string; crown?: ReactNode; children: ReactNode }) {
  return (
    <div className={`veil result-veil ${kind}`}>
      <div className="slab-wrap">
        {crown}
        <section className="slab" role="dialog" aria-modal="true" aria-label={label}>
          {['tl', 'tr', 'bl', 'br'].map((c) => <i key={c} className={`rivet ${c}`} />)}
          {children}
        </section>
      </div>
    </div>
  );
}

function Ribbon({ text, tone }: { text: string; tone: 'win' | 'lose' | 'pause' }) {
  const [light, deep] = tone === 'win' ? ['#2a4f8f', '#10233f'] : tone === 'lose' ? ['#8a4a66', '#33213f'] : ['#1fa9b8', '#0b5e73'];
  return (
    <div className="rbn">
      <svg viewBox="0 0 320 66" preserveAspectRatio="none" aria-hidden>
        <defs><linearGradient id={`rbn-${tone}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={deep} /></linearGradient></defs>
        <path d="M2 22h34v30H2l10-15zM318 22h-34v30h34l-10-15z" fill={deep} stroke="#b8872a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M34 6h252l14 14v26l-14 14H34L20 46V20z" fill={`url(#rbn-${tone})`} stroke="#f4c753" strokeWidth="3" strokeLinejoin="round" />
        <path d="M38 11h244l11 11v22l-11 11H38L27 44V22z" fill="none" stroke="#f4c753" strokeOpacity="0.6" strokeWidth="1" />
        <path d="M20 26l7 7-7 7-7-7zM300 26l7 7-7 7-7-7z" fill="#fff0bd" stroke="#b8872a" strokeWidth="1.500" />
      </svg>
      <h2><FitText text={text} /></h2>
    </div>
  );
}

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function KeyCell({ settlement }: { settlement: Settlement }) {
  if (!settlement.key) return null;
  return (
    <div className="cell">
      <span className="art"><KeyIcon tier={settlement.key} size={46} /></span>
      <small><FitText text={t('result.inTray')} /></small>
    </div>
  );
}

/** Vé Quay nhặt được và thưởng sự kiện tuần. */
function Extras({ settlement, event }: { settlement: Settlement; event: RewardBundle | null }) {
  return (
    <>
      {settlement.rewards.spins > 0 && <p className="result-extra"><RewardChips spins={settlement.rewards.spins} size={22} /><span>{t('res.spins')}</span></p>}
      {event && <p className="result-extra event"><b>{t('event.reward')}</b><RewardChips coins={event.coins} spins={event.spins} keys={event.keys} size={20} /></p>}
    </>
  );
}

/** Khay nỉ xanh chàm: Xu, Đá, Mảnh, Chìa. */
function RewardTray({ settlement, reduced }: { settlement: Settlement; reduced: boolean }) {
  const { rewards, tripled } = settlement;
  const coins = useCountUp((rewards.baseCoins + rewards.bonusCoins) * (tripled ? 3 : 1), reduced);
  const gems = useCountUp(rewards.gems, reduced);
  const shards = Object.entries(rewards.shards).sort((a, b) => b[1] - a[1]);
  const total = shards.reduce((n, [, v]) => n + v, 0);
  const shardCount = useCountUp(total, reduced);
  return (
    <div className="reward-tray">
      <div className={`cell${tripled ? ' boosted' : ''}`}><span className="art"><GameIcon name="coin" size={44} /></span><b>+{coins}</b></div>
      <div className="cell"><span className="art"><GameIcon name="stone" size={44} /></span><b>+{gems}</b></div>
      {shards[0] && <div className="cell"><span className="art"><ShardIcon id={shards[0][0]} size={46} /></span><b>+{shardCount}</b></div>}
      <KeyCell settlement={settlement} />
    </div>
  );
}

interface WinProps {
  settlement: Settlement;
  eventReward: RewardBundle | null;
  time: number;
  forged: number;
  bossKills: number;
  reducedMotion: boolean;
  /** Trả về số Xu vừa cộng thêm (0 = không xem được quảng cáo). */
  onTriple?: () => Promise<number>;
  onRestart: () => void;
  onExit: () => void;
}

export function WinModal({ settlement, eventReward, time, forged, bossKills, reducedMotion, onTriple, onRestart, onExit }: WinProps) {
  const [busy, setBusy] = useState(false);
  const fx = useRewardFx();
  const { rewards, tripled } = settlement;
  const triple = 3 * (rewards.baseCoins + rewards.bonusCoins);
  const crown = (
    <div className="crown">
      <i className="sunburst" />
      <span className="confetti" aria-hidden>{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</span>
      <span className="stars" aria-label={`${rewards.stars}/3`}>
        {[1, 2, 3].map((n) => <span key={n} className={n <= rewards.stars ? 'on' : ''} style={{ animationDelay: `${n * 0.22}s` }}><GameIcon name="star" size={n === 2 ? 66 : 52} /></span>)}
      </span>
    </div>
  );
  return (
    <Slab kind="win" label={t('result.win')} crown={crown}>
      <Ribbon tone="win" text={t('result.win')} />
      <p className="wave-line">WAVE {WAVE_COUNT}</p>
      <RewardTray settlement={settlement} reduced={reducedMotion} />
      <Extras settlement={settlement} event={eventReward} />
      <div className="stat-chips">
        <span title={t('result.time')}><GameIcon name="clock" size={18} /><FitText text={`${t('result.time')} ${clock(time)}`} /></span>
        <span><GameIcon name="anvil" size={18} /><FitText text={`${t('rarity.mythic')} ${forged}`} /></span>
        <span><GameIcon name="skull" size={18} /><FitText text={`${t('result.bosses')} ${bossKills}`} /></span>
      </div>
      {onTriple && (tripled ? (
        <button className="btn teal wide x3 got" disabled><GameIcon name="check" size={28} />{t('result.tripled')}</button>
      ) : (
        <button className="btn wide x3" disabled={busy} onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setBusy(true);
          void onTriple()
            .then((coins) => { if (coins > 0) fx.burstQuickReward([{ kind: 'coins', amount: coins, rarity: 'common' }], rect); })
            .finally(() => setBusy(false));
        }}>
          <GameIcon name="video" size={30} />×3 · +{triple}<GameIcon name="coin" size={28} />
        </button>
      ))}
      <div className="result-actions two">
        <button className="btn home" data-back onClick={onExit}><GameIcon name="home" size={26} /><FitText text={t('result.home')} /></button>
        <button className="btn again" onClick={onRestart}><GameIcon name="die" size={26} /><FitText text={t('result.again')} /></button>
      </div>
    </Slab>
  );
}

interface LoseProps {
  settlement: Settlement;
  eventReward: RewardBundle | null;
  wave: number;
  reason: LoseReason;
  bossPercent: number | null;
  nearMiss: boolean;
  canRevive: boolean;
  /** Nơi khóa quảng cáo: hồi sinh miễn phí (vẫn 1 lần mỗi trận). */
  freeRevive: boolean;
  reducedMotion: boolean;
  onRevive: () => void;
  onRestart: () => void;
  onCards: () => void;
  onExit: () => void;
}

export function LoseModal({ settlement, eventReward, wave, reason, bossPercent, nearMiss, canRevive, freeRevive, reducedMotion, onRevive, onRestart, onCards, onExit }: LoseProps) {
  const tips: [MessageKey, 'cards' | 'anvil' | 'up'][] = [['result.tipCards', 'cards'], ['result.tipRecipe', 'anvil'], ['result.tipMove', 'up']];
  const [tip, tipIcon] = tips[wave % tips.length]!;
  const crown = <div className="crown badge-crown"><GameIcon name={nearMiss ? 'shield' : 'crackdie'} size={76} /></div>;
  return (
    <Slab kind="lose" label={t('result.lose')} crown={crown}>
      <Ribbon tone="lose" text={t('result.lose')} />
      {nearMiss && <p className="near">{t('result.near')}</p>}
      <div className="progress">
        <span className="bar trough"><i style={{ width: `${(wave / WAVE_COUNT) * 100}%` }} /><span>WAVE {wave} / {WAVE_COUNT}</span></span>
        {bossPercent !== null && (
          <span className="bar trough hp"><GameIcon name="skull" size={22} /><i style={{ width: `${bossPercent}%` }} /><span>{t('result.bossHp', { n: bossPercent })}</span></span>
        )}
        <small>{t(reason === 'overrun' ? 'battle.overrun' : 'battle.timeout')}</small>
      </div>
      <RewardTray settlement={settlement} reduced={reducedMotion} />
      <Extras settlement={settlement} event={eventReward} />
      <p className="tip-line"><GameIcon name={tipIcon} size={22} /><span>{t(tip)}</span></p>
      {canRevive && (
        <button className="btn wide revive" onClick={onRevive}>
          <GameIcon name="shield" size={30} /><span>{t('battle.revive')}</span>{!freeRevive && <GameIcon name="video" size={28} />}
        </button>
      )}
      <div className="result-actions three">
        <button className="btn home" data-back onClick={onExit}><GameIcon name="home" size={24} /><FitText text={t('result.home')} /></button>
        <button className="btn teal" onClick={onCards}><GameIcon name="cards" size={24} /><FitText text={t('result.cards')} /></button>
        <button className="btn again" onClick={onRestart}><GameIcon name="die" size={24} /><FitText text={t('result.again')} /></button>
      </div>
    </Slab>
  );
}

interface PauseProps {
  speed: 1 | 2 | 3;
  allowed: readonly (1 | 2 | 3)[];
  sound: boolean;
  reducedMotion: boolean;
  onSpeed: (speed: 1 | 2 | 3) => void;
  onSound: () => void;
  onMotion: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function PauseModal({ speed, allowed, sound, reducedMotion, onSpeed, onSound, onMotion, onResume, onRestart, onExit }: PauseProps) {
  return (
    <Slab kind="pause" label={t('battle.pause')}>
      <Ribbon tone="pause" text={t('battle.paused')} />
      <div className="felt pause-chips">
        <button className={`btn${sound ? ' on' : ''}`} role="switch" aria-checked={sound} onClick={onSound}>
          <GameIcon name={sound ? 'sound' : 'mute'} size={24} /><FitText text={t('common.sound')} />
        </button>
        <button className={`btn${reducedMotion ? ' on' : ''}`} role="switch" aria-checked={reducedMotion} onClick={onMotion}>
          <GameIcon name="clock" size={24} /><FitText text={t('settings.motion')} />
        </button>
        <SpeedPicker speed={speed} allowed={allowed} onSpeed={onSpeed} />
      </div>
      <button className="btn wide again resume" data-back onClick={onResume}><GameIcon name="play" size={26} />{t('battle.resume')}</button>
      <div className="result-actions two">
        <button className="btn home" onClick={onExit}><GameIcon name="home" size={24} /><FitText text={t('result.home')} /></button>
        <button className="btn teal" onClick={onRestart}><GameIcon name="die" size={24} /><FitText text={t('result.again')} /></button>
      </div>
      <p className="hint">{t('battle.pauseHint')}</p>
    </Slab>
  );
}
