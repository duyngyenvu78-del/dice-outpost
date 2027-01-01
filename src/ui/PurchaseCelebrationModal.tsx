// Ăn mừng giao dịch lớn: hộp niêm phong rơi → lắc → vỡ niêm → quà bật theo cung → thu về TopBar.
import { useEffect, useRef, useState } from 'react';
import { playItemPop, playRoyalFanfare, playSealCrack, playShake, playClick } from '../audio/sfx.ts';
import { t } from '../i18n/index.ts';
import type { Loadout } from '../game/shop.ts';
import type { Flight, Point } from './FlyingLootLayer.tsx';
import { LootIcon, lootName } from './LootIcon.tsx';
import type { LootItem, PackTier } from './loot.ts';
import { useCountUp } from './Rewards.tsx';
import { SkinPreviewStage } from './SkinPreviewStage.tsx';

export interface CelebratePayload {
  title: string;
  tier: PackTier;
  items: LootItem[];
  /** Đặc quyền vừa mở khóa (đã dịch). */
  perks?: string[];
  /** Có skin: bản xem trước Chibi + nút mặc. */
  preview?: { loadout: Loadout; focus: string[]; combo: boolean; onEquip: () => void };
  /** Số nhịp phải gõ để vỡ niêm; 0 = tự vỡ. */
  taps?: number;
}

const BOX_MS = 560;

function Card({ item, index, reduced }: { item: LootItem; index: number; reduced: boolean }) {
  const value = useCountUp(item.amount, reduced, 900);
  return (
    <li className={`loot r-${item.rarity}`} data-loot={index} style={{ ['--d' as string]: `${0.12 + index * 0.08}s` }}>
      <LootIcon item={item} size={item.kind === 'skin' ? 46 : 40} />
      {item.kind !== 'skin' && <b>+{value}</b>}
      <small>{lootName(item)}</small>
    </li>
  );
}

function Seal({ tier }: { tier: PackTier }) {
  return (
    <span className={`seal-box ${tier}`}>
      <i className="flap" />
      <i className="ribbon-v" />
      <i className="wax"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="currentColor" /></svg></i>
      <i className="crack c1" /><i className="crack c2" /><i className="crack c3" />
    </span>
  );
}

const Confetti = () => (
  <span className="fx-confetti" aria-hidden>{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</span>
);

interface Props {
  payload: CelebratePayload;
  reduced: boolean;
  /** Bấm NHẬN: trả vị trí từng thẻ để phóng hạt về TopBar. */
  onCollect: (flights: Flight[]) => void;
  onSpark: (at: Point) => void;
}

export function PurchaseCelebrationModal({ payload, reduced, onCollect, onSpark }: Props) {
  const { title, tier, items, perks = [], preview, taps = 0 } = payload;
  const [phase, setPhase] = useState<'box' | 'open' | 'leaving'>(reduced ? 'open' : 'box');
  const [cracks, setCracks] = useState(0);
  const [equipped, setEquipped] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const done = useRef(false);

  function burst() {
    setPhase((p) => (p === 'box' ? 'open' : p));
  }

  useEffect(() => {
    if (phase !== 'box') return;
    playShake();
    if (taps) return;
    const timer = window.setTimeout(burst, BOX_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'open') return;
    if (!reduced) playSealCrack();
    if (tier === 'royal' || preview?.combo) playRoyalFanfare();
    items.slice(0, 8).forEach((item, i) => playItemPop(item.rarity, 0.18 + i * 0.08));
    cta.current?.focus({ preventScroll: true });
  }, [phase === 'open']);

  function tap() {
    if (phase !== 'box') return;
    if (!taps) return burst();
    const n = cracks + 1;
    setCracks(n);
    if (n >= taps) burst();
    else playShake();
  }

  function collect() {
    if (done.current) return;
    done.current = true;
    playClick();
    const flights = items.map((item, i): Flight => {
      const el = root.current?.querySelector(`[data-loot="${i}"]`) ?? cta.current!;
      const r = el.getBoundingClientRect();
      return { item, from: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
    });
    setPhase('leaving');
    onCollect(flights);
  }

  function equip(button: HTMLElement) {
    if (equipped) return;
    setEquipped(true);
    preview!.onEquip();
    playSealCrack();
    const r = button.getBoundingClientRect();
    onSpark({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }

  return (
    <div ref={root} className={`fx-veil ${tier} ${phase}${reduced ? ' calm' : ''}`} role="dialog" aria-modal="true" aria-label={title} data-phase={phase} data-back onClick={tap}>
      <i className="spot" />
      <div className="fx-stage">
        <h2>{title}</h2>
        {phase === 'box' ? (
          <>
            <button key={cracks} className={`seal-drop${taps ? ' waiting' : ''} k${cracks}`} aria-label={t(taps ? 'fx.tapToCrack' : 'fx.tapToSkip')}>
              <Seal tier={tier} />
            </button>
            <p className="fx-hint">{t(taps ? 'fx.tapToCrack' : 'fx.tapToSkip')}</p>
            {taps > 0 && <span className="fx-pips">{Array.from({ length: taps }, (_, i) => <i key={i} className={i < cracks ? 'on' : ''} />)}</span>}
          </>
        ) : (
          <>
            <div className="fx-body">
              {!reduced && <><i className="shockwave" /><Confetti /></>}
              <i className="fx-rays" />
              {preview && <SkinPreviewStage loadout={preview.loadout} reduced={reduced} focus={preview.focus} />}
              {items.length > 0 ? (
                <ul className={`loot-arc${items.length > 4 ? ' many' : ''}`}>
                  {items.map((item, i) => <Card key={i} item={item} index={i} reduced={reduced} />)}
                </ul>
              ) : <span className="fx-emblem"><Seal tier={tier} /></span>}
              {perks.length > 0 && (
                <div className="fx-perks">
                  <b>{t('fx.perksUnlocked')}</b>
                  <ul>{perks.map((perk, i) => <li key={perk} style={{ ['--d' as string]: `${0.45 + i * 0.12}s` }}><i>✓</i>{perk}</li>)}</ul>
                </div>
              )}
            </div>
            <div className="fx-actions">
              {preview && (
                <button className="btn teal wide fx-equip" disabled={equipped} onClick={(e) => equip(e.currentTarget)}>
                  {equipped ? `✓ ${t('skin.equipped')}` : t(preview.combo ? 'fx.equipBundleNow' : 'fx.equipNow')}
                </button>
              )}
              <button ref={cta} className="btn gold wide fx-collect" data-back onClick={collect}>{t('fx.claimAwesome')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
