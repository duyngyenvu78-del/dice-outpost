// Vẽ danh sách Shape của skin thành SVG (cùng nguồn với canvas).
import { STROKE, type Gradient, type Shape } from '../render/skins.ts';
import { INK } from '../render/palette.ts';

const gradientId = (g: Gradient) => `sg-${g.join('-').replace(/[^\w-]/g, '')}`;

export function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  const gradients = new Map<string, Gradient>();
  for (const s of shapes) if (Array.isArray(s.f)) gradients.set(gradientId(s.f), s.f);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        {[...gradients].map(([id, [top, bottom, y0, y1]]) => (
          <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y0} x2="0" y2={y1}>
            <stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} />
          </linearGradient>
        ))}
      </defs>
      {shapes.map((s, i) => (
        <path key={i} d={s.d} opacity={s.o} fill={Array.isArray(s.f) ? `url(#${gradientId(s.f)})` : s.f ?? 'none'}
          stroke={s.s ?? (s.f ? INK : 'none')} strokeWidth={s.w ?? STROKE} />
      ))}
    </g>
  );
}
