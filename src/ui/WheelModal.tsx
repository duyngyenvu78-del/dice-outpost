// Bàn Quay Cổ Vật: 8 ô, nấc Vận May 10, công khai tỷ lệ.
import { SPIN_GEMS } from '../game/f2p.ts';
import { adapter } from '../adapters/platform.ts';
import { useEffect, useRef, useState } from 'react';
import { playShake } from '../audio/sfx.ts';
import { KeyIcon, RelicIcon, SpinIcon } from '../art/MetaIcons.tsx';
import { GameIcon } from '../components/Icon.tsx';
import type { RewardBundle } from '../game/meta.ts';
import { JACKPOT, LUCK_MAX, WHEEL, type WheelSlot } from '../game/outpost.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';
import type { LootHold } from './RewardFxProvider.tsx';
import { BundleCells } from './Rewards.tsx';

const COLORS = ['#f6c65b', '#2bbcae', '#c9805a', '#8fa6b8', '#8a55c9', '#f08a3c', '#3fbf8a', '#ffd21f'];
const STEP = 360 / WHEEL.length;
const SPIN_MS = 2600;

function SlotIcon({ slot }: { slot: WheelSlot }) {
  if (slot.kind === 'stoneKey') return <KeyIcon tier="stone" size={26} />;
  if (slot.kind === 'jadeKey') return <KeyIcon tier="jade" size={26} />;
  if (slot.kind === 'jackpot') return <KeyIcon tier="royal" size={30} />;
  if (slot.kind === 'relic') return <RelicIcon id="relic_ivory_crown" size={28} />;
  return <GameIcon name={slot.kind === 'coins' ? 'coin' : slot.kind === 'gems' ? 'stone' : 'shard'} size={26} />;
}

const point = (deg: number, r: number) => `${(100 + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(100 - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;

interface Props {
  save: SaveData;
  reduced: boolean;
  onSpin: () => { index: number; bundle: RewardBundle; hold: LootHold } | null;
  onBuy: () => void;
  onClose: () => void;
}

export function WheelModal({ save, reduced, onSpin, onBuy, onClose }: Props) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [won, setWon] = useState<{ index: number; bundle: RewardBundle } | null>(null);
  const timer = useRef(0);
  const pending = useRef<LootHold | null>(null);
  const wheel = useRef<HTMLDivElement>(null);
  // Đóng giữa lúc quay thì trả số ngay.
  useEffect(() => () => { window.clearTimeout(timer.current); pending.current?.release(); }, []);
  // Trong lúc bánh còn quay, nấc Vận May giữ số cũ để không lộ kết quả.
  const [shownLuck, setShownLuck] = useState(save.luck);
  useEffect(() => { if (!spinning) setShownLuck(save.luck); }, [save.luck, spinning]);

  function spin() {
    const result = onSpin();
    if (!result) return;
    pending.current = result.hold;
    playShake();
    setWon(null);
    setSpinning(true);
    // Đưa tâm ô trúng lên đúng kim ở đỉnh, cộng thêm 5 vòng.
    const target = (360 - (result.index * STEP + STEP / 2)) % 360;
    setAngle((a) => a + (reduced ? 0 : 1800) + ((target - (a % 360) + 360) % 360));
    timer.current = window.setTimeout(() => { setSpinning(false); setWon(result); result.hold.collect(wheel.current); }, reduced ? 50 : SPIN_MS);
  }

  return (
    <Dialog title={t('wheel.title')} onClose={onClose} className="wheel-modal">
      <div ref={wheel} className={`felt wheel-stage${won?.index === JACKPOT ? ' jackpot' : ''}`}>
        <i className="needle" />
        <div className="wheel-disc" style={{ transform: `rotate(${angle}deg)`, transitionDuration: `${reduced ? 0 : SPIN_MS}ms` }}>
          <svg viewBox="0 0 200 200" aria-hidden>
            <circle cx="100" cy="100" r="98" fill="#dbe2e7" stroke="#2a1b14" strokeWidth="3" />
            {WHEEL.map((_, i) => (
              <path key={i} d={`M100 100L${point(i * STEP, 91)}A91 91 0 0 1 ${point((i + 1) * STEP, 91)}Z`} fill={COLORS[i]} stroke="#2a1b14" strokeWidth="2" />
            ))}
            {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={point(i * 22.5, 94.5).split(' ')[0]} cy={point(i * 22.5, 94.5).split(' ')[1]} r="2.400" fill="#fff" stroke="#2a1b14" />)}
          </svg>
          {WHEEL.map((slot, i) => (
            <span key={i} className="wheel-slot" style={{ transform: `rotate(${i * STEP + STEP / 2}deg)` }}>
              <span><SlotIcon slot={slot} /><b>{slot.kind === 'jackpot' ? '★' : `×${slot.amount}`}</b></span>
            </span>
          ))}
        </div>
        <button className="hub" disabled={spinning || save.spins < 1} onClick={spin}>{t('wheel.spin')}</button>
      </div>
      <div className="luck">
        <span>{t('wheel.luck', { n: shownLuck })}</span>
        <span className="pips">{Array.from({ length: LUCK_MAX }, (_, i) => <i key={i} className={i < shownLuck ? 'on' : ''} />)}</span>
        <small>{t('wheel.guarantee')}</small>
      </div>
      <div className="felt got wheel-got" role="status">
        {won ? <>{won.index === JACKPOT && <b className="jackpot-text">{t('wheel.jackpot')}</b>}<BundleCells bundle={won.bundle} /></> : <small>{t('wheel.how')}</small>}
      </div>
      <button className="btn gold wide spin" disabled={spinning || save.spins < 1} onClick={spin}>
        {t('wheel.spin')}<span className="price"><SpinIcon size={20} />{save.spins}</span>
      </button>
      <button className="btn teal wide" disabled={!adapter.capabilities.iap && save.gems < SPIN_GEMS} onClick={onBuy}>
        {adapter.capabilities.iap ? t('wheel.buy') : <>{t('wheel.buyGems')}<span className="price"><GameIcon name="stone" size={18} />{SPIN_GEMS}</span></>}
      </button>
      <details className="odds-box">
        <summary>{t('wheel.odds')}</summary>
        <ul>{WHEEL.map((slot, i) => <li key={i}><SlotIcon slot={slot} /><span>{slot.kind === 'jackpot' ? t('wheel.jackpot') : `×${slot.amount}`}</span><b>{slot.weight}%</b></li>)}</ul>
      </details>
    </Dialog>
  );
}
