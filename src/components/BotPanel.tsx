// Nhãn "Bot AI" đè trên bàn đồng đội, popover giải thích + 2 lệnh nhanh, và thẻ hướng dẫn Co-op lần đầu.
import type { AiDirective, AiProfileId } from '../game/types.ts';
import { t } from '../i18n/index.ts';
import { BotBadge } from '../ui/AllyPicker.tsx';

interface BotPanelProps {
  profile: AiProfileId;
  directive: AiDirective | null;
  open: boolean;
  playing: boolean;
  anchor: { left: number; top: number };
  onToggle: () => void;
  onDirective: (directive: AiDirective | null) => void;
}

export function BotPanel({ profile, directive, open, playing, anchor, onToggle, onDirective }: BotPanelProps) {
  return (
    <>
      <button className="bot-tag" style={anchor} onClick={onToggle} aria-expanded={open} data-back={open || undefined} data-directive={directive ?? 'auto'}>
        <BotBadge size={18} />
        <span>{t('fx.allyBoard', { name: t(`ai.${profile}`) })}</span>
        {directive && <i className={`bot-dot ${directive}`} />}
        <em aria-hidden>▾</em>
      </button>
      {open && (
        <div className="bot-pop" style={{ top: anchor.top + 16 }} role="dialog" aria-label={t('fx.allyBoard', { name: t(`ai.${profile}`) })}>
          <p>{t('ally.explain1')}</p>
          <p>{t('ally.explain2')}</p>
          <p className="bot-kind"><b>{t(`ai.${profile}`)}</b> · {t(`ally.${profile}.desc`)}</p>
          <div className="bot-orders">
            {(['economy', 'push'] as const).map((id) => (
              <button key={id} className={`bot-order ${id}${directive === id ? ' on' : ''}`} data-order={id} aria-pressed={directive === id}
                disabled={!playing} onClick={() => onDirective(directive === id ? null : id)}>
                <b>{t(`ally.${id}`)}</b><small>{t(`ally.${id}.desc`)}</small>
              </button>
            ))}
          </div>
          <small className="bot-auto">{t('ally.auto')}</small>
        </div>
      )}
    </>
  );
}

/** Thẻ mảnh giữa đảo: chỉ nút "Đã hiểu" nhận chạm, phần còn lại không chặn thao tác. */
export function CoopTip({ anchor, onDone }: { anchor: { left: number; top: number }; onDone: () => void }) {
  return (
    <div className="coop-tip" style={{ top: anchor.top }} role="status">
      <BotBadge size={24} />
      <p>{t('ally.coopTip')}</p>
      <button onClick={onDone}>{t('common.ok')}</button>
    </div>
  );
}
