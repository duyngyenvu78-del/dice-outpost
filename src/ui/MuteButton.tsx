// Nút loa tắt / bật nhanh toàn bộ âm thanh (cả nhạc nền lẫn hiệu ứng).
import { GameIcon } from '../components/Icon.tsx';
import { t } from '../i18n/index.ts';

export function MuteButton({ silent, onToggle, className, size = 24 }: { silent: boolean; onToggle: () => void; className: string; size?: number }) {
  return (
    <button className={className} onClick={onToggle} aria-label={t('common.sound')} aria-pressed={!silent}>
      <GameIcon name={silent ? 'mute' : 'sound'} size={size} />
    </button>
  );
}
