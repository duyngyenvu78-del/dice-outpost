// Chữ luôn nằm đúng 1 dòng: tự thu cỡ khi bản dịch dài hơn khung.
import { useLayoutEffect, useRef } from 'react';

export function FitText({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      el.style.fontSize = '';
      if (el.scrollWidth > el.clientWidth) {
        el.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(el).fontSize) * (el.clientWidth / el.scrollWidth) * 10) / 10 - 0.1}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement!);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [text]);
  return <span ref={ref} className={`fit ${className}`}>{text}</span>;
}
