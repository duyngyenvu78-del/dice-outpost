// Ngăn kéo trong trận (tạm dừng / thắng / thua nằm ở ResultModals).
import type { ReactNode } from 'react';
import { t } from '../i18n/index.ts';

export function Sheet({ title, onClose, tabs, children }: { title: string; onClose: () => void; tabs?: ReactNode; children: ReactNode }) {
  return (
    <div className="veil sheet-veil" onClick={onClose}>
      <section className="sheet frame" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          {tabs ?? <h2>{title}</h2>}
          <button className="close" data-back onClick={onClose} aria-label={t('common.close')}>✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </section>
    </div>
  );
}
