// PC / màn ngang (>= 1024px): Sảnh đổi sang bố cục 3 khu.
import { useEffect, useState } from 'react';

const query = () => window.matchMedia('(min-width: 1024px)');

export function useWide(): boolean {
  const [wide, setWide] = useState(() => query().matches);
  useEffect(() => {
    const media = query();
    const change = () => setWide(media.matches);
    media.addEventListener('change', change);
    change();
    return () => media.removeEventListener('change', change);
  }, []);
  return wide;
}
