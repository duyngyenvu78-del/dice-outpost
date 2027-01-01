// Chọn tính cách Bot AI trước trận: pill nhỏ ở Sảnh / Bản Đồ và popover 3 thẻ.
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { UnitIcon } from '../components/Icon.tsx';
import type { AiProfileId } from '../game/types.ts';
import { t } from '../i18n/index.ts';
import { Dialog } from './Dialog.tsx';
import './ally.css';

export const AI_ART: Record<AiProfileId, string> = { balanced: 'tin_halberd', miner: 'copper_digger', support: 'frost_prism' };

/** Huy hiệu Bot 3 lớp: bánh răng vàng · lõi sapphire · mặt máy. */
export function BotBadge({ size = 20 }: { size?: number }) {
  return (
    <svg className="bot-badge" width={size} height={size} viewBox="-12 -12 24 24" aria-hidden>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <rect key={a} x="-2.2" y="-11.5" width="4.4" height="5" fill="#f4c753" transform={`rotate(${a})`} />)}
      <circle r="8.6" fill="#f4c753" />
      <circle r="6.9" fill="#1a3760" stroke="#fff0b8" strokeWidth="0.8" />
      <rect x="-4.6" y="-3.2" width="9.2" height="6.8" rx="1.8" fill="#f8f4eb" />
      <circle cx="-2" cy="-0.4" r="1.3" fill="#0b8a8a" />
      <circle cx="2" cy="-0.4" r="1.3" fill="#0b8a8a" />
      <rect x="-2" y="1.8" width="4" height="0.9" fill="#1a3760" />
    </svg>
  );
}

export function AllyPickerPopover({ value, onPick, onClose }: { value: AiProfileId; onPick: (id: AiProfileId) => void; onClose: () => void }) {
  return createPortal(
    <div className="ally-portal">
      <Dialog title={t('ally.pickTitle')} onClose={onClose} className="ally-picker">
        {(['balanced', 'miner', 'support'] as const).map((id) => (
          <button key={id} className={`ally-card${value === id ? ' on' : ''}`} data-ally={id} aria-pressed={value === id}
            onClick={() => { onPick(id); onClose(); }}>
            <span className="art"><UnitIcon id={AI_ART[id]} size={40} /></span>
            <span className="txt"><b>{t(`ai.${id}`)}</b><small>{t(`ally.${id}.desc`)}</small></span>
            <i aria-hidden>{value === id ? '✓' : ''}</i>
          </button>
        ))}
        <p className="ally-note">{t('ally.explain1')} {t('ally.explain2')}</p>
      </Dialog>
    </div>,
    document.body,
  );
}

export function AllyPill({ value, onPick }: { value: AiProfileId; onPick: (id: AiProfileId) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="ally-pill" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <BotBadge size={22} /><span>{t('ally.pill', { name: t(`ai.${value}`) })}</span><i aria-hidden>▾</i>
      </button>
      {open && <AllyPickerPopover value={value} onPick={onPick} onClose={() => setOpen(false)} />}
    </>
  );
}
