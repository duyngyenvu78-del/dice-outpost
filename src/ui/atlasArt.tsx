// 5 Đảo Nổi của Bản Đồ Thiên Văn: 3 lớp (đáy đá · mặt đảo · công trình), mỗi chặng một biome.
import { STAGES } from '../render/palette.ts';

const INK = '#1a1430';
const line = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round' as const };

const LANDMARKS = [
  // 1 · Tiền đồn sa thạch: cổng thành và hai cột đá.
  <g {...line}>
    <path d="M22 58L26 30l5-7 5 7 3 28zM81 58l3-28 5-7 5 7 4 28z" fill="#e8c98a" />
    <path d="M43 58V31h7v6h7v-6h6v6h7v-6h7v27z" fill="#f6dfa8" />
    <path d="M53 58V48q7-9 14 0v10z" fill="#27c3b4" />
    <path d="M60 31V14l14 5-14 6" fill="#d8343f" />
  </g>,
  // 2 · Hồ băng lam: bậc thang nước và chùm pha lê.
  <g {...line}>
    <ellipse cx="60" cy="56" rx="30" ry="8" fill="#7fd6f5" />
    <path d="M48 54L40 30l10-12 7 16-2 20zM62 56l-4-34 9-14 9 18-6 30zM78 54l3-22 10-7 2 14-8 15z" fill="#d8f6ff" />
    <path d="M67 8l-2 44M50 18l2 36" stroke="#5fc8f5" strokeWidth="1.6" fill="none" />
    <ellipse cx="33" cy="58" rx="9" ry="3.500" fill="#bfeaff" />
  </g>,
  // 3 · Vườn đồng hổ phách: cây lá hổ phách và bánh răng đồng.
  <g {...line}>
    <path d="M34 58V38h6v20zM82 58V42h6v16z" fill="#7a4a28" />
    <circle cx="37" cy="30" r="14" fill="#f0a52a" />
    <circle cx="85" cy="35" r="11" fill="#d9822a" />
    <path d="M60 14l5 6 8-2 2 8 8 3-4 7 4 8-8 2-2 9-8-3-5 7-5-7-8 3-2-9-8-2 4-8-4-7 8-3 2-8 8 2z" fill="#c98a3e" />
    <circle cx="60" cy="36" r="10" fill="#ffe2a0" />
    <circle cx="60" cy="36" r="3.500" fill="#7a4a28" />
  </g>,
  // 4 · Điện đá mây tím: đền cột và mây.
  <g {...line}>
    <path d="M34 28L60 10l26 18z" fill="#c08cf0" />
    <path d="M37 28h46v6H37zM41 34h7v22h-7zM56 34h8v22h-8zM72 34h7v22h-7z" fill="#f1e9dd" />
    <circle cx="60" cy="21" r="4" fill="#ffd45a" />
    <path d="M14 56q2-9 12-8 3-9 13-4 8 1 7 10 0 6-9 6H23q-9 1-9-4zM74 58q0-8 9-8 5-8 13-2 11 0 10 8 0 5-7 5H81q-7 0-7-3z" fill="#e8defa" />
  </g>,
  // 5 · Đài hoàng hôn: mặt trời lặn, bệ thờ và Xúc Xắc.
  <g {...line}>
    <circle cx="60" cy="32" r="24" fill="#ff9040" />
    <path d="M38 32h44M41 41h38M41 23h38" stroke="#ffd27a" strokeWidth="2.400" fill="none" />
    <path d="M38 58l5-12h34l5 12zM24 58l3-24h6l3 24zM84 58l3-24h6l3 24z" fill="#f6ddc0" />
    <path d="M47 26l13-8 13 8v15l-13 8-13-8z" fill="#fff6e2" />
    <path d="M47 26l13 7 13-7M60 33v16" fill="none" />
    <g fill="#d8343f" stroke="none"><circle cx="60" cy="26" r="2.600" /><circle cx="53" cy="36" r="2.200" /><circle cx="67" cy="36" r="2.200" /><circle cx="67" cy="43" r="2.200" /></g>
  </g>,
];

export function IsleArt({ stage }: { stage: number }) {
  const theme = STAGES[stage - 1]!;
  return (
    <svg viewBox="0 0 120 110" aria-hidden>
      <ellipse cx="60" cy="106" rx="30" ry="4" fill="#000" opacity="0.28" />
      <g {...line}>
        <path d="M10 64Q14 82 30 86L38 98l8-7 12 14 9-13 11 8 7-14q16-5 25-22z" fill={theme.roadDeep} />
        <path d="M22 72l14 8M58 84l2 13M84 74l-8 12" stroke={theme.groundDeep} strokeWidth="3" fill="none" />
        <ellipse cx="60" cy="64" rx="52" ry="17" fill={theme.groundDeep} />
        <ellipse cx="60" cy="59" rx="52" ry="16" fill={theme.ground} />
        <ellipse cx="60" cy="59" rx="40" ry="11" fill={theme.stone} stroke="#d9ad4c" strokeWidth="1.600" />
      </g>
      {LANDMARKS[stage - 1]}
    </svg>
  );
}
