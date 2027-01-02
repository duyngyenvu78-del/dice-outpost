// Thẻ skin lẻ và thẻ Bộ Đồ, dùng chung cho Cửa Hàng và Tủ Đồ.
import { adapter } from '../adapters/platform.ts';
import { useEffect, useRef } from 'react';
import { ActorCanvas, type View } from '../art/ActorCanvas.tsx';
import { AvatarFrame } from '../art/AvatarFrame.tsx';
import { BigDie } from '../art/BigDie.tsx';
import { Pip, PipHead } from '../art/Pip.tsx';
import { GameIcon } from '../components/Icon.tsx';
import {
  BUNDLES, SKINS, activeLoadout, bundlePrice, canUse, getSkin, isComboFullyEquipped, isComboUsable, isWorn, owns, VIP_MASCOT,
  type SkinDef, type SkinSlot, skinGemPrice,
} from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { paintBoardPatch } from '../render/background.ts';
import { STAGES } from '../render/palette.ts';
import { fxStyle, paintParticle } from '../render/skins.ts';
import { drawUnit } from '../render/unitArt.ts';
import { bundleGemPrice } from '../game/f2p.ts';
import { FitText } from './FitText.tsx';
import { SkinShardIcon } from '../art/SkinShard.tsx';
import { eventPrice, type DailySave } from '../meta/daily.ts';

export const skinName = (id: string): string => t(`skin.${id}` as MessageKey);

function Swatch({ id, slot, size }: { id: string; slot: 'board' | 'fx'; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const px = size * 2;
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    c.clearRect(0, 0, px, px);
    if (slot === 'board') {
      c.scale(px / 2.4, px / 2.4);
      c.translate(0, 0.45);
      paintBoardPatch(c, STAGES[0]!, id, 2);
      return;
    }
    const style = fxStyle(id);
    const color = style.color ?? '#5cf0dc';
    c.fillStyle = '#17323f';
    c.beginPath();
    c.roundRect(0, 0, px, px, px * 0.2);
    c.fill();
    c.translate(px / 2, px / 2);
    c.strokeStyle = color;
    c.lineWidth = px * 0.035;
    c.beginPath();
    c.arc(0, 0, px * 0.3, 0, Math.PI * 2);
    c.stroke();
    paintParticle(c, style.shape, 0, 0, px * (style.shape === 'square' ? 0.24 : 0.17), color, -0.6);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3;
      const r = px * (i % 2 ? 0.38 : 0.28);
      paintParticle(c, style.shape, Math.cos(a) * r, Math.sin(a) * r, px * (style.shape === 'square' ? 0.08 : 0.06), style.accent, a);
    }
  }, [id, slot, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden />;
}

export const MYTH_VIEW: View = [-60, -74, 120, 124];

export function SkinThumb({ id, size = 64 }: { id: string; size?: number }) {
  const slot = getSkin(id)!.slot;
  if (slot === 'dice') return <BigDie size={size} skin={id} />;
  if (slot === 'mascot') return <Pip size={size} skin={id} />;
  if (slot === 'mythic') return <ActorCanvas id={id} draw={(c, pose) => drawUnit(c, id, pose)} view={MYTH_VIEW} width={size * 1.08} height={size * 1.06} />;
  if (slot === 'frame') return <AvatarFrame id={id} size={size * 0.86}><PipHead size={size * 0.66} /></AvatarFrame>;
  return <Swatch id={id} slot={slot} size={size} />;
}

export interface SkinActions {
  /** Xem trước ngay trên sân khấu, kể cả khi chưa mua. */
  onPreview: (ids: string[]) => void;
  onEquip: (id: string) => void;
  onBuy: (id: string) => void;
  onTrial: (id: string) => void;
  onCombo: (bundleId: string) => void;
  onBuyCombo: (bundleId: string) => void;
}

interface GridProps extends SkinActions {
  save: DailySave;
  today: string;
  slot: SkinSlot;
  filter?: OwnFilter;
}

export type OwnFilter = 'all' | 'missing' | 'owned';
const matches = (filter: OwnFilter, usable: boolean): boolean => filter === 'all' || (filter === 'owned') === usable;

/** Giá Đá của skin lẻ, gạch giá gốc khi đang khuyến mãi. */
function GemPrice({ def, today }: { def: SkinDef; today: string }) {
  const price = skinGemPrice(def.id, today);
  return <><GameIcon name="stone" size={15} />{price < def.price && <s>{def.price}</s>}{price}</>;
}

/** Chữ chỉ đường mở khóa cho món không bán (hoặc còn cách khác ngoài Đá). */
function sourceLine(def: SkinDef): string | null {
  if (def.unlockSource === 'event') return t('skin.fromEvent');
  if (def.unlockSource === 'pass') return t('skin.fromPass', { n: 20 });
  if (def.unlockSource === 'badge') return t('skin.fromBadge', { n: 6 });
  if (def.unlockSource === 'patron') return t('skin.fromBadge', { n: 8 });
  if (def.unlockSource === 'charter') return t('skin.fromCharter');
  if (def.unlockSource === 'season') return t('skin.fromSeason');
  if (def.unlockSource === 'collector') return t('skin.fromCollector', { n: 150 });
  if (def.unlockSource === 'pass_or_gems') return t('skin.fromPass', { n: 10 });
  if (def.id === VIP_MASCOT && adapter.capabilities.iap) return t('skin.fromVip');
  return null;
}

export function SkinGrid({ save, today, slot, filter = 'all', only, onPreview, onEquip, onBuy, onTrial }: GridProps & { only?: string[] }) {
  const loadout = activeLoadout(save, today);
  // Đồ dùng được lên đầu.
  // Skin chỉ bán kèm gói tiền thật thì không bày ở nơi không bán được.
  const list = SKINS.filter((s) => (only ? only.includes(s.id) : s.slot === slot) && (adapter.capabilities.iap || s.unlockSource !== 'charter' || owns(save, s.id)) && matches(filter, canUse(save, s.id, today)))
    .sort((a, b) => Number(canUse(save, b.id, today)) - Number(canUse(save, a.id, today)));
  return (
    <ul className="skin-grid">
      {list.length === 0 && <li className="note empty">{t(filter === 'owned' ? 'skin.noneOwned' : 'skin.noneMissing')}</li>}
      {list.map((def) => {
        const usable = canUse(save, def.id, today);
        const on = isWorn(loadout, def.id);
        const trial = save.trialSkin === def.id;
        const source = usable ? null : sourceLine(def);
        const shards = eventPrice(def.id);
        const price = skinGemPrice(def.id, today);
        // Một nhãn góc thôi: giảm giá, độc quyền sự kiện, hoặc đã có.
        const badge = !usable && price < def.price ? ['sale', `-${Math.round((1 - price / def.price) * 100)}%`]
          : shards && !usable ? ['event', t('badge.event')]
            : usable && def.unlockSource !== 'default' ? ['owned', '✓'] : null;
        return (
          <li key={def.id} className={`skin-card k-${def.rarity}${on ? ' on' : ''}`} data-skin={def.id}>
            {badge && <i className={`corner-tag ${badge[0]}`} title={badge[0] === 'owned' ? t('badge.owned') : undefined}>{badge[1]}</i>}
            <button className="thumb" onClick={() => onPreview([def.id])} aria-label={skinName(def.id)}><SkinThumb id={def.id} /></button>
            <b><span>{skinName(def.id)}</span></b>
            <p className="lore">{t(`lore.${def.id}` as MessageKey)}</p>
            <em>{t(`rarity.${def.rarity}`)}</em>
            {usable && !owns(save, def.id) && <small>{t('skin.borrowed')}</small>}
            {source && <small>{source}</small>}
            {on ? <span className="worn">✓ <FitText text={t(trial ? 'skin.trying' : 'skin.equipped')} /></span>
              : usable ? <button className="btn teal" onClick={() => onEquip(def.id)}><FitText text={t('skin.equip')} /></button> : null}
            {/* Đang mượn theo Thẻ Tháng vẫn mua đứt được. */}
            {usable && !owns(save, def.id) && def.price > 0 && (
              <button className="btn gold buy" disabled={save.gems < skinGemPrice(def.id, today)} onClick={() => onBuy(def.id)}><GemPrice def={def} today={today} /></button>
            )}
            {!on && !usable && (
                  <>
                    {def.price > 0 && (
                      <button className="btn gold buy" disabled={save.gems < skinGemPrice(def.id, today)} onClick={() => onBuy(def.id)}>
                        <GemPrice def={def} today={today} />
                      </button>
                    )}
                    {shards > 0 && (
                      <button className="btn gold buy" data-exchange={def.id} disabled={save.skinShards < shards} onClick={() => onBuy(def.id)}>
                        <SkinShardIcon size={15} />{shards}
                      </button>
                    )}
                    <button className="btn trial" onClick={() => onTrial(def.id)}><FitText text={t('skin.trial')} /></button>
                  </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ComboList({ save, today, filter = 'all', onPreview, onCombo, onBuyCombo }: Omit<GridProps, 'slot'>) {
  const list = BUNDLES.filter((b) => matches(filter, isComboUsable(save, b.id, today)))
    .sort((a, b) => Number(isComboUsable(save, b.id, today)) - Number(isComboUsable(save, a.id, today)));
  return (
    <ul className="combo-list">
      {list.map((bundle) => {
        const usable = isComboUsable(save, bundle.id, today);
        const worn = isComboFullyEquipped(save, bundle.id, today);
        const iap = adapter.capabilities.iap;
        const price = iap ? bundlePrice(save, bundle.id) : bundleGemPrice(save, bundle.id, today);
        const label = iap && price > 0 ? adapter.getProductPrice(bundle.id, price)?.label : undefined;
        return (
          <li key={bundle.id} className={`combo frame${worn ? ' on' : ''}`} data-bundle={bundle.id}>
            <header><b>{t(`bundle.${bundle.id}` as MessageKey)}</b><span className="off">−{bundle.discount}%</span></header>
            <button className="felt items" onClick={() => onPreview(bundle.skins)} aria-label={t('skin.preview')}>
              {bundle.skins.map((id) => (
                <span key={id} className={owns(save, id) ? 'have' : ''}>
                  <SkinThumb id={id} size={50} />
                  {owns(save, id) && <i>✓</i>}
                </span>
              ))}
              {bundle.keys > 0 && <span className="keys"><GameIcon name="key" size={34} /><small>×{bundle.keys}</small></span>}
            </button>
            {worn ? <span className="worn wide">✓ {t('combo.worn')}</span>
              : <button className="btn teal wide wear" disabled={!usable} onClick={() => onCombo(bundle.id)}>{t('combo.wear')}</button>}
            {label && <button className="btn gold wide buy" onClick={() => onBuyCombo(bundle.id)}>{t('shop.buyFor', { price: label })}</button>}
            {!iap && price > 0 && (
              <button className="btn gold wide buy gem-buy" disabled={save.gems < price} onClick={() => onBuyCombo(bundle.id)}>
                {t('buyWithGems')}<span className="price"><GameIcon name="stone" size={18} />{price}</span>
              </button>
            )}
          </li>
        );
      })}
      {list.length === 0 && <li className="note">{t(filter === 'owned' ? 'skin.noneOwned' : 'skin.noneMissing')}</li>}
    </ul>
  );
}
