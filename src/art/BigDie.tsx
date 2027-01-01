// Xúc Xắc Ngà Đỏ khổng lồ, 3 mặt nổi khối. Khung vẽ 100×100.
const INK = '#2a1b14';

export function DieArt() {
  return (
    <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
      <defs>
        <linearGradient id="dieTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#f3e2bb" /></linearGradient>
        <linearGradient id="dieFront" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6e2" /><stop offset="1" stopColor="#dcc08a" /></linearGradient>
        <linearGradient id="dieSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ef5560" /><stop offset="1" stopColor="#85121f" /></linearGradient>
      </defs>
      <path d="M12 28L50 8l40 18-37 22z" fill="url(#dieTop)" />
      <path d="M53 48l37-22v44L53 94z" fill="url(#dieSide)" />
      <path d="M12 28l41 20v46L12 72z" fill="url(#dieFront)" />
      <g fill="#d8343f" strokeWidth="1.6">
        <ellipse cx="51" cy="27" rx="9" ry="5.5" />
        {[[22, 43], [43, 53], [32.5, 60], [22, 66], [43, 78]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4.6" ry="5.4" />)}
      </g>
      <g fill="#fff3d6" strokeWidth="1.4">
        {[[62, 53], [71, 59], [81, 44]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="3.8" ry="5" />)}
      </g>
      <path d="M17 31l17 8M19 27l24-13" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

export function BigDie({ size = 100, className }: { size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden><DieArt /></svg>;
}
