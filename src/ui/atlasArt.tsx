// 5 Đảo Nổi của Bản Đồ Thiên Văn: tầng đá sâu 3 lớp · mặt đảo · công trình. Mỗi chặng một sắc biome, viền chàm-nâu mảnh.
import { STAGES } from '../render/palette.ts';

const line = { stroke: '#4a2f55', strokeWidth: 1.1, strokeLinejoin: 'round' as const };

interface Biome {
  /** 3 tầng đá: sáng · giữa · sâu. */
  rock: [string, string, string];
  top: [string, string];
  plaza: string;
  glow: string;
}

export const BIOMES: readonly Biome[] = [
  { rock: ['#d2a266', '#a87445', '#704a38'], top: ['#f6dc9c', '#d5a862'], plaza: '#fff0cc', glow: '#ffd98a' },
  { rock: ['#8fc6e6', '#5a8fc0', '#36598c'], top: ['#e4f8ff', '#a4d6ee'], plaza: '#f4fdff', glow: '#8fdcff' },
  { rock: ['#d09a55', '#a06c35', '#6b452c'], top: ['#f2cd78', '#c89040'], plaza: '#ffe9bd', glow: '#ffb63d' },
  { rock: ['#b595d6', '#8465ad', '#55407e'], top: ['#f0ddf8', '#c6a2de'], plaza: '#fbf0ff', glow: '#d59cff' },
  { rock: ['#da7a5c', '#ac4c46', '#702f41'], top: ['#f8b47c', '#d77452'], plaza: '#ffe0c0', glow: '#ff7a4a' },
];

const LANDMARKS = [
  // 1 · Tiền đồn sa thạch: cổng thành và hai tháp mái ngọc.
  <g {...line}>
    <path d="M23 58l2-27h11l2 27zM82 58l2-27h11l2 27z" fill="#f0d292" />
    <path d="M22 32l8.500-14L39 32zM81 32l8.500-14L98 32z" fill="#2fb7a8" />
    <path d="M42 58V31h7v5h7v-5h8v5h7v-5h7v27z" fill="#fbe8b8" />
    <path d="M53 58V48q7-10 14 0v10z" fill="#7a4a38" />
    <path d="M28 38h5v8h-5zM87 38h5v8h-5z" fill="#7a4a38" stroke="none" />
    <path d="M60 31V13l15 5-15 6" fill="#e0505a" />
  </g>,
  // 2 · Hồ băng lam: bậc nước và chùm pha lê.
  <g {...line}>
    <ellipse cx="60" cy="56" rx="32" ry="8.500" fill="#74ccf0" />
    <ellipse cx="57" cy="55" rx="20" ry="4" fill="#c9f1ff" stroke="none" />
    <path d="M47 54L39 31l10-13 8 17-2 19zM63 56l-5-34 9-15 10 19-6 30zM78 54l3-22 10-7 3 14-9 15z" fill="#d6f4ff" />
    <path d="M67 7l-1 49M49 18l1 36M91 25l-5 29" stroke="#6cc4ee" strokeWidth="1.300" fill="none" />
    <path d="M67 7l10 19-6 30zM49 18l8 17-2 19z" fill="#9ddcf7" stroke="none" />
    <ellipse cx="29" cy="57" rx="9" ry="3.500" fill="#e8fbff" />
  </g>,
  // 3 · Vườn đồng hổ phách: cây hổ phách và bánh răng đồng.
  <g {...line}>
    <path d="M34 58V38h6v20zM82 58V42h6v16z" fill="#8a5230" />
    <circle cx="37" cy="31" r="14" fill="#f5b03a" />
    <circle cx="85" cy="36" r="11" fill="#e8913a" />
    <path d="M60 14l5 6 8-2 2 8 8 3-4 7 4 8-8 2-2 9-8-3-5 7-5-7-8 3-2-9-8-2 4-8-4-7 8-3 2-8 8 2z" fill="#d39c50" />
    <circle cx="60" cy="36" r="10" fill="#ffe6ac" />
    <circle cx="60" cy="36" r="3.500" fill="#8a5230" />
    <path d="M31 26a9 9 0 017-5M81 31a7 7 0 015-3" stroke="#ffe3a0" strokeWidth="2" fill="none" />
  </g>,
  // 4 · Điện mây tím: đền cột và mây phấn.
  <g {...line}>
    <path d="M34 28L60 9l26 19z" fill="#b684e6" />
    <path d="M37 28h46v6H37zM41 34h7v22h-7zM56 34h8v22h-8zM72 34h7v22h-7z" fill="#f8ecf8" />
    <circle cx="60" cy="21" r="4" fill="#ffd96a" />
    <path d="M14 56q2-9 12-8 3-9 13-4 8 1 7 10 0 6-9 6H23q-9 1-9-4zM74 58q0-8 9-8 5-8 13-2 11 0 10 8 0 5-7 5H81q-7 0-7-3z" fill="#f1e2fc" />
  </g>,
  // 5 · Đài hoàng hôn: mặt trời lặn, bệ thờ và Xúc Xắc.
  <g {...line}>
    <circle cx="60" cy="32" r="24" fill="#ffa048" />
    <path d="M38 32h44M41 41h38M41 23h38" stroke="#ffd98a" strokeWidth="2.200" fill="none" />
    <path d="M38 58l5-12h34l5 12zM24 58l3-24h6l3 24zM84 58l3-24h6l3 24z" fill="#fbe2c8" />
    <path d="M47 26l13-8 13 8v15l-13 8-13-8z" fill="#fff8e8" />
    <path d="M47 26l13 7 13-7M60 33v16" fill="none" />
    <g fill="#d8343f" stroke="none"><circle cx="60" cy="26" r="2.600" /><circle cx="53" cy="36" r="2.200" /><circle cx="67" cy="36" r="2.200" /><circle cx="67" cy="43" r="2.200" /></g>
  </g>,
];

export function IsleArt({ stage }: { stage: number }) {
  const biome = BIOMES[stage - 1]!;
  const theme = STAGES[stage - 1]!;
  const [light, mid, deep] = biome.rock;
  return (
    <svg viewBox="0 0 120 120" aria-hidden>
      <defs>
        <radialGradient id={`isle-aura-${stage}`}>
          <stop offset="0" stopColor={biome.glow} stopOpacity="0.42" />
          <stop offset="1" stopColor={biome.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`isle-top-${stage}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={biome.top[0]} />
          <stop offset="1" stopColor={biome.top[1]} />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="60" rx="60" ry="56" fill={`url(#isle-aura-${stage})`} />
      <g fill="#02061a">
        <ellipse cx="60" cy="116" rx="36" ry="4" opacity="0.16" />
        <ellipse cx="60" cy="116" rx="26" ry="3" opacity="0.18" />
        <ellipse cx="60" cy="116" rx="15" ry="2" opacity="0.22" />
      </g>
      <g {...line}>
        <path d="M9 63q5 20 22 25l6 12 9-6 12 20 11-17 11 7 8-17q17-7 23-24z" fill={deep} />
        <path d="M9 63q6 15 23 19l8 9 8-5 11 13 11-10 10 4 7-12q18-6 24-18z" fill={mid} />
        <path d="M9 62q8 11 24 14l10 7 9-4 10 8 11-6 9 2 8-8q17-5 21-13z" fill={light} />
        <path d="M31 88l4-9M70 98l2-10M88 80l-5 8M51 103l3-8" stroke={light} strokeWidth="1.600" fill="none" opacity="0.7" />
        <ellipse cx="60" cy="63" rx="52" ry="17" fill={theme.groundDeep} />
        <ellipse cx="60" cy="59" rx="52" ry="16" fill={`url(#isle-top-${stage})`} />
        <ellipse cx="60" cy="59" rx="40" ry="11" fill={biome.plaza} stroke="#d9ad4c" strokeWidth="1.300" />
      </g>
      {LANDMARKS[stage - 1]}
    </svg>
  );
}
