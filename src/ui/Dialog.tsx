// Hộp thoại đá sa thạch – đồng bạc dùng chung cho sảnh.
import type { ReactNode } from 'react';
import { t } from '../i18n/index.ts';

export function Dialog({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  return (
    <div className="veil" onClick={onClose}>
      <section className={`dialog frame ${className}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header><h2>{title}</h2><button className="close" data-back onClick={onClose} aria-label={t('common.close')}>✕</button></header>
        {children}
      </section>
    </div>
  );
}
