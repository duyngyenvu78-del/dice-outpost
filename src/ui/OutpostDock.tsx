// 3 trạm độc quyền của Trạm Gác: Bàn Quay Cổ Vật · Ống Tiết Kiệm · Kho Ấn Tức Thì.
import { PiggyStation, VaultStation, WheelStation } from '../art/MetaIcons.tsx';
import { piggyFill } from '../game/outpost.ts';
import { keyCount } from '../game/meta.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { FitText } from './FitText.tsx';

export function OutpostDock({ save, compact = false, onWheel, onPiggy, onVault }: { save: SaveData; compact?: boolean; onWheel: () => void; onPiggy: () => void; onVault: () => void }) {
  const fill = piggyFill(save);
  const keys = keyCount(save);
  // Điện thoại dọc: 3 nút icon nổi ở mép trái, thay cho 3 thẻ lớn.
  if (compact) {
    return (
      <nav className="rail tools">
        <button className="tool wheel" onClick={onWheel} aria-label={t('dock.wheel')}>
          <WheelStation />
          {save.spins > 0 && <i className="badge">{save.spins}</i>}
          <FitText text={t('dock.wheel')} />
          <span className="bar" aria-hidden><i style={{ width: `${save.luck * 10}%` }} /></span>
        </button>
        <button className="tool piggy" onClick={onPiggy} aria-label={t('dock.piggy')}>
          <PiggyStation fill={fill} />
          <FitText text={fill >= 1 ? t('dock.full') : `${Math.floor(fill * 100)}%`} />
          <span className="bar" aria-hidden><i style={{ width: `${fill * 100}%` }} /></span>
        </button>
        <button className="tool vault" onClick={onVault} aria-label={t('dock.vault')}>
          <VaultStation lit={keys > 0} />
          {keys > 0 && <i className="badge">{keys}</i>}
          <FitText text={t('dock.vault')} />
        </button>
      </nav>
    );
  }
  return (
    <section className="dock">
      <button className={`station wheel${save.spins > 0 ? ' live' : ''}`} onClick={onWheel}>
        <WheelStation />
        {save.spins > 0 && <i className="badge">{save.spins}</i>}
        <FitText text={t('dock.wheel')} />
        <small className="meter"><i style={{ width: `${save.luck * 10}%` }} /><span>{save.luck}/10</span></small>
      </button>
      <button className={`station piggy${fill >= 1 ? ' live full' : ''}`} onClick={onPiggy}>
        <PiggyStation fill={fill} />
        <FitText text={t('dock.piggy')} />
        <small className="meter"><i style={{ width: `${fill * 100}%` }} /><span>{fill >= 1 ? t('dock.full') : `${Math.floor(fill * 100)}%`}</span></small>
      </button>
      <button className={`station vault${keys > 0 ? ' live' : ''}`} onClick={onVault}>
        <VaultStation lit={keys > 0} />
        {keys > 0 && <i className="badge">{keys}</i>}
        <FitText text={t('dock.vault')} />
        <small className="meter plain"><span>{t('dock.instant')}</span></small>
      </button>
    </section>
  );
}
