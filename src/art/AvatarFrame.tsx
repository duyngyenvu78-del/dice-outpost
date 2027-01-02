// 6 khung Avatar: mỗi khung một dáng viền riêng (khối đá, bát giác, đinh giáp, pha lê, sừng rồng, quỹ đạo).
import type { ReactNode } from 'react';

const INK = '#2c221d';

function ring(fill: string, r = 40, width = 9) {
  return (
    <>
      <circle cx="50" cy="50" r={r} fill="none" stroke={INK} strokeWidth={width + 5} />
      <circle cx="50" cy="50" r={r} fill="none" stroke={fill} strokeWidth={width} />
      <path d={`M${50 - r} 46A${r} ${r} 0 0 1 46 ${50 - r}`} fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth={width * 0.3} strokeLinecap="round" />
    </>
  );
}

const gem = (x: number, y: number, r: number, color: string) => (
  <path d={`M${x} ${y - r}L${x + r * 0.8} ${y}L${x} ${y + r}L${x - r * 0.8} ${y}Z`} fill={color} stroke={INK} strokeWidth="2" />
);

const ART: Record<string, ReactNode> = {
  frame_sandstone: (
    <>
      {ring('#e4c88c')}
      {Array.from({ length: 8 }, (_, i) => <path key={i} d="M50 5.500v9" stroke="#8d6a3d" strokeWidth="2" transform={`rotate(${i * 45 + 22} 50 50)`} />)}
      {gem(50, 91, 8, '#2fc4b4')}
    </>
  ),
  frame_jade: (
    <>
      <path d="M32 6H68L94 32V68L68 94H32L6 68V32Z M50 13a37 37 0 1 0 0.100 0Z" fill="#3fbf8a" fillRule="evenodd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M33 10L11 32" stroke="#d6ffe8" strokeWidth="3" strokeLinecap="round" />
      {[[50, 8], [92, 50], [50, 92], [8, 50]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="#ffd45a" stroke={INK} strokeWidth="2.200" />)}
    </>
  ),
  frame_silver: (
    <>
      {[0, 90, 180, 270].map((a) => <path key={a} d="M50-8L60 11H40Z" fill="#eef5fc" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" transform={`rotate(${a + 45} 50 50)`} />)}
      {ring('#c3d2e2', 40, 11)}
      {Array.from({ length: 8 }, (_, i) => <circle key={i} cx="50" cy="10" r="2.600" fill="#fff" stroke={INK} strokeWidth="1.400" transform={`rotate(${i * 45} 50 50)`} />)}
      {gem(50, 90, 8, '#5b8fe0')}
    </>
  ),
  frame_aurora: (
    <>
      <defs><linearGradient id="aurora" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6dffc0" /><stop offset="0.5" stopColor="#5fc8f5" /><stop offset="1" stopColor="#b06bff" /></linearGradient></defs>
      {[[-62, 1], [-30, 1.35], [0, 1.7], [30, 1.35], [62, 1]].map(([a, k]) => (
        <path key={a} d={`M50 ${14 - 20 * k!}L57 14L50 22L43 14Z`} fill="url(#aurora)" stroke={INK} strokeWidth="2.200" strokeLinejoin="round" transform={`rotate(${a} 50 50)`} />
      ))}
      {ring('url(#aurora)')}
      {gem(50, 91, 10, '#d8fbff')}
    </>
  ),
  frame_dragon: (
    <>
      {[1, -1].map((side) => (
        <g key={side} transform={side < 0 ? 'translate(100 0) scale(-1 1)' : undefined} fill="#ffc93c" stroke={INK} strokeWidth="2.500" strokeLinejoin="round">
          <path d="M62 12Q74-12 98-8Q84-1 88 10Q76 6 70 18Z" fill="#fff0bc" />
          <path d="M84 40Q104 24 110 30Q100 40 108 48Q98 50 104 64Q94 60 88 66Z" fill="#e4483f" />
        </g>
      ))}
      {ring('#ffc93c', 40, 11)}
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M46 11q4 5 8 0" fill="none" stroke="#a8620a" strokeWidth="1.600" transform={`rotate(${i * 30 + 15} 50 50)`} />)}
      {gem(50, 9, 10, '#ff4a5a')}
      <path d="M38 90L50 104L62 90L50 94Z" fill="#ffc93c" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
    </>
  ),
  frame_galaxy: (
    <>
      {ring('#3d2f8a', 40, 11)}
      {[[20, 20, 2], [80, 22, 1.5], [86, 70, 2.2], [22, 80, 1.6], [50, 9, 1.8], [10, 48, 1.4]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" />)}
      <ellipse cx="50" cy="50" rx="56" ry="17" fill="none" stroke="#ffd76a" strokeWidth="3.500" strokeDasharray="104 74 60 0" transform="rotate(-24 50 50)" />
      <circle cx="98" cy="25" r="8" fill="#8ff0ff" stroke={INK} strokeWidth="2.200" />
      <path d="M12 0Q14 10 24 12Q14 14 12 24Q10 14 0 12Q10 10 12 0Z" fill="#fff4b0" stroke={INK} strokeWidth="1.500" />
      <circle cx="12" cy="78" r="5" fill="#ff8ad8" stroke={INK} strokeWidth="2" />
    </>
  ),
};

// 3 khung độc quyền: Hoàng Kim (Thẻ Hoàng Gia), Mùa (Vé Cao Cấp), Hội Viên (Bậc 8).
ART.frame_charter = (
  <>
    {Array.from({ length: 16 }, (_, i) => <path key={i} d="M50-6l5 14H45z" fill="#fff0a8" stroke={INK} strokeWidth="2" strokeLinejoin="round" transform={`rotate(${i * 22.5} 50 50)`} />)}
    {ring('#ffc53d', 40, 12)}
    <path d="M36 12l-3-16 10 8 7-12 7 12 10-8-3 16z" fill="#ffd45a" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
    {gem(50, 91, 9, '#ff4a5a')}
  </>
);
ART.frame_season = (
  <>
    {ring('#244a63', 40, 12)}
    {ring('#5fe6d4', 40, 4)}
    {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M50-2l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" fill="#ffe08a" stroke={INK} strokeWidth="1.800" strokeLinejoin="round" transform={`rotate(${a} 50 50)`} />)}
  </>
);
ART.frame_patron = (
  <>
    {[1, -1].map((side) => (
      <g key={side} transform={side < 0 ? 'translate(100 0) scale(-1 1)' : undefined} fill="#3fbf8a" stroke={INK} strokeWidth="2.200">
        {[20, 45, 70, 95].map((a) => <path key={a} d="M50 96q12-2 16 8q-12 4-16-8z" transform={`rotate(${-a} 50 50)`} />)}
      </g>
    ))}
    {ring('#e6ecf2', 40, 10)}
    {gem(50, 9, 11, '#b06bff')}
    {gem(50, 91, 9, '#ffc53d')}
  </>
);

ART.frame_citadel_royal = (
  <>
    {/* Khung bát giác cẩm thạch, cột vàng 4 góc và đỉnh vòm Trạm Gác. */}
    <path d="M30 4H70L96 30V70L70 96H30L4 70V30Z M50 12a38 38 0 1 0 0.100 0Z" fill="#f4f1ec" fillRule="evenodd" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    <path d="M33 10L12 31M88 68L68 88" stroke="#a9b4cc" strokeWidth="2" strokeLinecap="round" />
    <circle cx="50" cy="50" r="38" fill="none" stroke="#f4c753" strokeWidth="4" />
    {[[17, 17], [83, 17], [17, 83], [83, 83]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#1a3760" stroke="#f4c753" strokeWidth="3" />)}
    <path d="M36 9L40-6L46 3L50-10L54 3L60-6L64 9Z" fill="#ffd45a" stroke={INK} strokeWidth="2.200" strokeLinejoin="round" />
    {gem(50, 91, 10, '#25d29c')}
  </>
);

// Khung Lễ Hội (đổi bằng Mảnh Skin): dây cờ đuôi nheo, đèn lồng và pháo giấy.
ART.frame_festival = (
  <>
    {ring('#c8356a', 40, 11)}
    {ring('#ffd45a', 40, 3)}
    {['#ffd45a', '#4ac6f5', '#6dffa0', '#ff8ad8', '#ffd45a'].map((c, i) => (
      <path key={i} d="M44 2H56L50 18Z" fill={c} stroke={INK} strokeWidth="2" strokeLinejoin="round" transform={`rotate(${(i - 2) * 30} 50 50)`} />
    ))}
    {[8, 92].map((x) => (
      <g key={x} stroke={INK} strokeWidth="2">
        <path d={`M${x} 56V64`} fill="none" />
        <ellipse cx={x} cy="73" rx="9" ry="11" fill="#ff5a4a" />
        <path d={`M${x - 5} 63h10M${x - 5} 83h10`} stroke="#ffd45a" strokeWidth="4" />
      </g>
    ))}
    {gem(50, 91, 10, '#ffe27a')}
  </>
);

export const FRAME_IDS = Object.keys(ART);

export function AvatarFrame({ id = 'frame_sandstone', size = 40, children }: { id?: string; size?: number; children?: ReactNode }) {
  return (
    <span className="avatar-frame" style={{ width: size, height: size }}>
      <span className="face">{children}</span>
      <svg viewBox="0 0 100 100" aria-hidden>{ART[id] ?? ART.frame_sandstone}</svg>
    </span>
  );
}
