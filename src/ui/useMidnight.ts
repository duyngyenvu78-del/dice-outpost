// Đếm ngược tới 0 giờ (giờ máy): lúc Chợ và Ưu Đãi Nhanh đổi hàng.
import { useEffect, useState } from 'react';
import { untilMidnight } from '../screens/tabs/ShopCards.tsx';

export function useMidnight(): number {
  const [left, setLeft] = useState(untilMidnight);
  useEffect(() => {
    const timer = window.setInterval(() => setLeft(untilMidnight()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return left;
}
