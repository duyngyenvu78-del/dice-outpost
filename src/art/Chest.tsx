// 3 bậc rương Đá Sa Thạch – Ngọc Lam – Đồng Bạc, vẽ 3 lớp (bóng, khối viền đậm, ánh).
import type { ChestTier } from '../storage.ts';

const INK = '#2a1b14';
export type ChestArt = ChestTier | 'silver' | 'mythic';
const TONES: Record<ChestArt, { light: string; body: string; deep: string; band: string; bandDeep: string; gem: string }> = {
  stone: { light: '#f7e6bb', body: '#d3ac6c', deep: '#96703c', band: '#b9773a', bandDeep: '#7a4a1f', gem: '#27c3b4' },
  jade: { light: '#a5f3e4', body: '#22a99b', deep: '#0d605c', band: '#eef3f6', bandDeep: '#7d8a95', gem: '#5fc8f5' },
  silver: { light: '#ffffff', body: '#b9c6d2', deep: '#65737f', band: '#d9a05a', bandDeep: '#7a4a1f', gem: '#5fc8f5' },
  mythic: { light: '#d9b8ff', body: '#7a3fc0', deep: '#3a1566', band: '#ffe08a', bandDeep: '#b27509', gem: '#ff5a66' },
  royal: { light: '#ff8f95', body: '#c92c3a', deep: '#761120', band: '#ffe08a', bandDeep: '#b27509', gem: '#fff6e2' },
};

export function Chest({ tier, size = 64, open = false }: { tier: ChestArt; size?: number; open?: boolean }) {
  const t = TONES[tier];
  const body = `chest-${tier}`;
  const band = `band-${tier}`;
  return (
    <svg className="chest-art" width={size} height={size * 0.88} viewBox="0 0 100 88" aria-hidden>
      <defs>
        <linearGradient id={body} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.light} /><stop offset="0.35" stopColor={t.body} /><stop offset="1" stopColor={t.deep} /></linearGradient>
        <linearGradient id={band} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={t.band} /><stop offset="1" stopColor={t.bandDeep} /></linearGradient>
      </defs>
      <ellipse cx="50" cy="82" rx="44" ry="5" fill="rgb(0 0 0 / 0.35)" />
      {open && <ellipse className="chest-glow" cx="50" cy="38" rx="42" ry="16" fill="#fff3b0" />}
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M10 40h80v36q0 5-5 5H15q-5 0-5-5z" fill={`url(#${body})`} />
        <path d="M20 42h10v39H20zM70 42h10v39H70z" fill={`url(#${band})`} />
        {open && <path d="M12 40h76v7H12z" fill="#3a1d0e" />}
        <g transform={open ? 'translate(0 -20) rotate(-7 50 30)' : undefined}>
          <path d={tier === 'royal' || tier === 'mythic' ? 'M8 42V26Q14 8 32 12L50 4l18 8q18-4 24 14v16z' : tier === 'jade' || tier === 'silver' ? 'M8 42V28Q10 8 50 8t42 20v14z' : 'M8 42V24q0-12 14-12h56q14 0 14 12v18z'} fill={`url(#${body})`} />
          <path d="M20 14h10v28H20zM70 14h10v28H70z" fill={`url(#${band})`} />
          <path d="M8 37h84v10H8z" fill={`url(#${band})`} />
          {(tier === 'royal' || tier === 'mythic') && <path d="M40 14l-3-12 8 6 5-7 5 7 8-6-3 12z" fill={`url(#${band})`} />}
        </g>
        <rect x="39" y={open ? 44 : 33} width="22" height="24" rx="6" fill={`url(#${band})`} />
        <path d={`M50 ${open ? 49 : 38}l6 7-6 8-6-8z`} fill={t.gem} strokeWidth="2" />
      </g>
      {!open && <path d="M13 26q2-9 12-9M36 18q14-5 28-1M13 55v18" fill="none" stroke="rgb(255 255 255 / 0.65)" strokeWidth="3.5" strokeLinecap="round" />}
    </svg>
  );
}
