// CTA Ngọc Lục Bảo đầu kim cương: viền và mặt nút là SVG tĩnh, vệt sáng bị cắt bằng <clipPath>.
// Không dùng filter / clip-path CSS quanh phần động: Chrome GPU Linux dễ để lại bóng ma đè ra ngoài nút.
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

const TIP = 20;
const LEDGE = 5;

const hex = (w: number, h: number, inset: number, tip: number) =>
  `${tip},${inset} ${w - tip},${inset} ${w - inset},${h / 2} ${w - tip},${h - inset} ${tip},${h - inset} ${inset},${h / 2}`;

export function CtaButton({ className, onClick, children }: { className: string; onClick: () => void; children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const id = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <button ref={ref} className={`cta ${className}`} onClick={onClick}>
      {w > 0 && (
        <svg className="cta-skin" width={w} height={h + LEDGE} viewBox={`0 0 ${w} ${h + LEDGE}`} aria-hidden style={{ '--w': `${w}px` } as CSSProperties}>
          <defs>
            <linearGradient id={`${id}rim`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3c0" /><stop offset="0.45" stopColor="#f4c753" /><stop offset="1" stopColor="#a87a1e" /></linearGradient>
            <linearGradient id={`${id}face`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2fe3a8" /><stop offset="0.42" stopColor="#17c48d" /><stop offset="0.58" stopColor="#0b8a6b" /><stop offset="1" stopColor="#087058" /></linearGradient>
            <linearGradient id={`${id}glint`}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <clipPath id={`${id}clip`}><polygon points={hex(w, h, 3, TIP + 1)} /></clipPath>
          </defs>
          <polygon points={hex(w, h, 0, TIP)} transform={`translate(0 ${LEDGE})`} fill="#052822" />
          <polygon points={hex(w, h, 0, TIP)} fill={`url(#${id}rim)`} />
          <polygon points={hex(w, h, 3, TIP + 1)} fill={`url(#${id}face)`} />
          <g clipPath={`url(#${id}clip)`}>
            <g className="cta-sheen"><path d={`M${h / 2} 0h46l${-h / 2} ${h}h-46z`} fill={`url(#${id}glint)`} /></g>
          </g>
        </svg>
      )}
      {children}
    </button>
  );
}
