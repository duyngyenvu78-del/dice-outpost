// Bố cục Sảnh theo cỡ màn: PC 3 khu (>= 1024px), điện thoại dọc gọn (<= 600px).
import { useEffect, useState } from 'react';

function useMedia(text: string): boolean {
  const [on, setOn] = useState(() => window.matchMedia(text).matches);
  useEffect(() => {
    const media = window.matchMedia(text);
    const change = () => setOn(media.matches);
    media.addEventListener('change', change);
    change();
    return () => media.removeEventListener('change', change);
  }, [text]);
  return on;
}

export const useWide = (): boolean => useMedia('(min-width: 1024px)');

/** Điện thoại cầm dọc: Sảnh dùng 2 cột nút nổi, đáy chỉ còn XUẤT TRẬN và Bottom Nav. */
export const useCompact = (): boolean => useMedia('(max-width: 600px) and (orientation: portrait)');
