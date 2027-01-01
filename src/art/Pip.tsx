// Pip: Cú Đồng Hồ thám hiểm đội mũ đồng bạc (linh vật riêng của game). Khung vẽ 120×140.
const INK = '#2a1b14';

export function PipArt({ raised = false }: { raised?: boolean }) {
  return (
    <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <radialGradient id="pipBody" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#c99a66" /><stop offset="0.6" stopColor="#95633c" /><stop offset="1" stopColor="#6a4026" /></radialGradient>
        <linearGradient id="pipHat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdfefe" /><stop offset="0.5" stopColor="#c3cfd8" /><stop offset="1" stopColor="#7d8a95" /></linearGradient>
        <radialGradient id="pipBelly" cx="0.5" cy="0.25" r="0.8"><stop offset="0" stopColor="#fff6e2" /><stop offset="1" stopColor="#e2c48e" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="134" rx="36" ry="5" fill="rgb(20 10 5 / 0.3)" stroke="none" />
      <path d="M44 124l-7 9h8l3-4 2 4h7l-5-10zM76 124l7 9h-8l-3-4-2 4h-7l5-10z" fill="#f0a030" />
      <path d="M60 32C33 32 22 55 22 82c0 30 16 46 38 46s38-16 38-46c0-27-11-50-38-50z" fill="url(#pipBody)" />
      <ellipse cx="60" cy="101" rx="23" ry="24" fill="url(#pipBelly)" />
      <path d="M50 95q4 5 8 0M64 95q4 5 8 0M57 107q4 5 8 0" fill="none" stroke="#b58a55" strokeWidth="2" />
      {/* Cánh: giơ cao khi triệu hồi */}
      {raised
        ? <><path d="M26 76C8 66 4 40 14 22c4 10 8 13 12 14 6 10 10 22 10 34z" fill="#7d4f30" /><path d="M94 76c18-10 22-36 12-54-4 10-8 13-12 14-6 10-10 22-10 34z" fill="#7d4f30" /></>
        : <><path d="M25 70c-12 14-13 36-4 48 2-7 5-9 8-9 5-10 5-26 2-40z" fill="#7d4f30" /><path d="M95 70c12 14 13 36 4 48-2-7-5-9-8-9-5-10-5-26-2-40z" fill="#7d4f30" /></>}
      {/* Dây đeo và đồng hồ quả quýt */}
      <path d="M32 78Q58 100 84 108" fill="none" stroke="#1f8f8a" strokeWidth="6" />
      <circle cx="84" cy="109" r="9" fill="url(#pipHat)" /><path d="M84 104v5l4 2" fill="none" strokeWidth="2" />
      {/* Mắt mặt đồng hồ */}
      <circle cx="45" cy="64" r="16" fill="#e9a92c" /><circle cx="75" cy="64" r="16" fill="#e9a92c" />
      <circle cx="45" cy="64" r="11.5" fill="#fffaf0" /><circle cx="75" cy="64" r="11.5" fill="#fffaf0" />
      <circle cx="47" cy="65" r="6.5" fill={INK} stroke="none" /><circle cx="73" cy="65" r="6.5" fill={INK} stroke="none" />
      <circle cx="45" cy="62" r="2.4" fill="#fff" stroke="none" /><circle cx="71" cy="62" r="2.4" fill="#fff" stroke="none" />
      <path d="M60 71l-7 7 7 10 7-10z" fill="#ffc53d" />
      {/* Mũ thám hiểm đồng bạc */}
      <path d="M32 44C32 22 44 12 60 12s28 10 28 32z" fill="url(#pipHat)" />
      <path d="M18 46c10-8 74-8 84 0-6 8-78 8-84 0z" fill="url(#pipHat)" />
      <path d="M33 37q27-7 54 0" fill="none" stroke="#a8620a" strokeWidth="5" />
      <circle cx="60" cy="28" r="7" fill="#ffc53d" /><circle cx="60" cy="28" r="2.5" fill="#1f8f8a" />
      <path d="M42 26q4-8 12-10" fill="none" stroke="#fff" strokeWidth="3" />
    </g>
  );
}

export function Pip({ size = 120, label }: { size?: number; label?: string }) {
  return (
    <svg width={size} height={size * 1.17} viewBox="0 0 120 140" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <PipArt />
    </svg>
  );
}
