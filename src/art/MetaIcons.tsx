// Hình vẽ của lớp Meta: 3 trạm OutpostDock, Chìa Ấn, Vé Quay và 12 Bùa Cổ Vật.
import type { ReactNode } from 'react';
import type { ChestTier } from '../game/meta.ts';

const INK = '#2a1b14';

const KEY_TONE: Record<ChestTier, [string, string]> = { stone: ['#f7e6bb', '#b0874a'], jade: ['#a5f3e4', '#12877c'], royal: ['#ffd0d3', '#c92c3a'] };

export function KeyIcon({ tier, size = 24 }: { tier: ChestTier; size?: number }) {
  const [light, body] = KEY_TONE[tier];
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M20 22h8v18l-4 4-4-4v-3h-5v-6h5z" fill={body} />
        <path d="M24 3l13 7v9l-13 8-13-8v-9z" fill={body} />
        <path d="M24 9l7 4v3l-7 5-7-5v-3z" fill={light} />
        {tier === 'royal' && <path d="M15 8l-2-6 6 3 5-4 5 4 6-3-2 6z" fill="#ffd45a" />}
      </g>
    </svg>
  );
}

export function SpinIcon({ size = 24 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="21" fill="#dbe2e7" stroke={INK} strokeWidth="3" />
      {['#ffc53d', '#1fa99c', '#d8343f', '#6a5acd', '#ffc53d', '#1fa99c'].map((color, i) => (
        <path key={i} d="M24 24L24 7A17 17 0 0 1 38.700 15.500Z" fill={color} transform={`rotate(${i * 60} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="6" fill="#fff6e2" stroke={INK} strokeWidth="2.500" />
      <path d="M24 2l5 9H19z" fill="#d8343f" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
    </svg>
  );
}

const SEGMENTS = ['#ffc53d', '#1fa99c', '#f2709c', '#dbe2e7', '#6a5acd', '#ff8a3d', '#3fbf8a', '#d8343f'];

/** Trạm 1: bánh xe trên giá đồng. */
export function WheelStation({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d="M22 44L14 61h36l-8-17z" fill="#b9773a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <g className="spin-slow" style={{ transformOrigin: '32px 30px' }}>
        <circle cx="32" cy="30" r="26" fill="#dbe2e7" stroke={INK} strokeWidth="3" />
        {SEGMENTS.map((color, i) => <path key={color} d="M32 30L32 8A22 22 0 0 1 47.560 14.440Z" fill={color} stroke={INK} strokeWidth="1.200" transform={`rotate(${i * 45} 32 30)`} />)}
      </g>
      <circle cx="32" cy="30" r="7" fill="#ffe08a" stroke={INK} strokeWidth="2.500" />
      <path d="M32 0l6 11H26z" fill="#fff6e2" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
    </svg>
  );
}

/** Trạm 2: heo đá pha lê, mực pha lê dâng theo `fill` (0..1). */
export function PiggyStation({ fill, size = 54 }: { fill: number; size?: number }) {
  const body = 'M10 36q0-19 23-19 12 0 18 7l7-2v18l-6 2q-3 7-9 10v8h-9v-5H24v5h-9v-9q-5-6-5-15z';
  const level = 60 - fill * 44;
  return (
    <svg className={fill >= 1 ? 'piggy-full' : ''} width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs><clipPath id="piggy-body"><path d={body} /></clipPath></defs>
      <path d={body} fill="#4b6f86" />
      <g clipPath="url(#piggy-body)">
        <path d={`M0 ${level}q8-4 16 0t16 0t16 0t16 0V64H0z`} fill={fill >= 1 ? '#ffd45a' : '#5fe6d4'} />
        <path d="M14 44l6-10 5 10-5 8zM38 48l5-8 5 8-5 6z" fill="#fff" opacity="0.55" />
      </g>
      <path d={body} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 19l-2-9 11 6z" fill="#7d97ab" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
      <rect x="26" y="20" width="14" height="4" rx="2" fill={INK} />
      <circle cx="46" cy="33" r="2.600" fill={INK} />
      <path d="M31 2l6 7-6 8-6-8z" fill="#d8fbff" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

/** Trạm 3: cổng ấn đá, viên ngọc giữa sáng khi có chìa. */
export function VaultStation({ lit, size = 54 }: { lit: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d="M7 61V28Q8 5 32 5t25 23v33z" fill="#c9a66b" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M15 61V30q1-17 17-17t17 17v31z" fill="#244a63" stroke={INK} strokeWidth="2.500" />
      <path d="M32 13v48" stroke={INK} strokeWidth="2.500" />
      <circle cx="32" cy="37" r="12" fill="#dbe2e7" stroke={INK} strokeWidth="3" />
      <path d="M32 29l6 8-6 9-6-9z" fill={lit ? '#5fe6d4' : '#6d7b86'} stroke={INK} strokeWidth="2" className={lit ? 'gem-pulse' : ''} />
      {[[11, 30], [53, 30], [11, 50], [53, 50]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.600" fill="#fff6e2" stroke={INK} strokeWidth="1.500" />)}
    </svg>
  );
}

const GLYPHS: Record<string, ReactNode> = {
  relic_rust_coin: <><circle cx="24" cy="24" r="12" fill="#d59a4e" /><path d="M20 20h8v8h-8z" fill="#7a4a1f" /></>,
  relic_stone_bell: <><path d="M14 33q3-3 3-11a7 8 0 0 1 14 0q0 8 3 11z" fill="#c3ccd4" /><circle cx="24" cy="36" r="3" fill="#7d8a95" /></>,
  relic_merchant_lens: <><circle cx="21" cy="21" r="9" fill="#a5f3e4" /><path d="M28 28l9 9" strokeWidth="5" /></>,
  relic_silver_die: <><rect x="13" y="13" width="22" height="22" rx="5" fill="#eef5fc" />{[[19, 19], [29, 19], [24, 24], [19, 29], [29, 29]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.800" fill={INK} stroke="none" />)}</>,
  relic_owl_feather: <><path d="M35 11Q14 15 15 33q14 2 20-22z" fill="#fff6e2" /><path d="M12 38L30 18" fill="none" /></>,
  relic_eagle_eye: <><path d="M9 24q15-16 30 0-15 16-30 0z" fill="#fff6e2" /><circle cx="24" cy="24" r="6" fill="#ffab2e" /><circle cx="24" cy="24" r="2.500" fill={INK} /></>,
  relic_forge_seal: <><path d="M13 20h22v7h-8l3 9H18l3-9h-8z" fill="#c3ccd4" /><path d="M24 7l5 7-5 4-5-4z" fill="#ff8a3d" /></>,
  relic_long_spring: <><path d="M15 12h18M15 18l18 5-18 5 18 5-18 4" fill="none" strokeWidth="3.500" /></>,
  relic_ally_gear: <><path d="M20 9h8l1 5 5-1 4 7-4 4 4 4-4 7-5-1-1 5h-8l-1-5-5 1-4-7 4-4-4-4 4-7 5 1z" fill="#5fc8f5" /><circle cx="24" cy="24" r="5" fill="#fff6e2" /></>,
  relic_lucky_cup: <><path d="M15 11h18v8q0 10-9 10t-9-10z" fill="#ffd45a" /><path d="M15 14H9q0 9 8 9M33 14h6q0 9-8 9M24 29v7M17 38h14" fill="none" /></>,
  relic_bastion_pulse: <><circle cx="24" cy="24" r="15" fill="none" /><circle cx="24" cy="24" r="9" fill="none" /><path d="M24 17l6 4v8l-6 4-6-4v-8z" fill="#ff7b7f" /></>,
  relic_ivory_crown: <><path d="M11 34l2-20 7 8 4-12 4 12 7-8 2 20z" fill="#fff6e2" /><circle cx="24" cy="29" r="3" fill="#d8343f" /></>,
};

export function RelicIcon({ id, size = 40, rarity = 'rare' }: { id: string; size?: number; rarity?: 'rare' | 'epic' }) {
  return (
    <svg className="icon relic-icon" width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path d="M24 2l19 11v22L24 46 5 35V13z" fill={rarity === 'epic' ? '#8a55c9' : '#1c8fa8'} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M24 6l15.500 9v18L24 42 8.500 33V15z" fill={rarity === 'epic' ? '#ecd7ff' : '#c9f6ff'} stroke={INK} strokeWidth="1.500" />
      <g stroke={INK} strokeWidth="2.200" strokeLinejoin="round" strokeLinecap="round">{GLYPHS[id]}</g>
    </svg>
  );
}
