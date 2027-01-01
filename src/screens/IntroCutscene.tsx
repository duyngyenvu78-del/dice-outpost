// 3 khung mở đầu, có Bỏ qua. Dùng cả cho lần đầu và "Xem lại mở đầu" trong Cài đặt.
import { useState } from 'react';
import { DieArt } from '../art/BigDie.tsx';
import { pipUrl } from '../art/Pip.tsx';
import { Scene } from '../art/Scene.tsx';
import { t } from '../i18n/index.ts';
import { unitIconUrl } from '../render/unitArt.ts';

const INK = '#2a1b14';
const BLOBS = [[34, 196, 1.1], [64, 238, 0.9], [200, 214, 1.15], [176, 252, 0.85], [214, 160, 0.75], [28, 148, 0.7], [118, 262, 1]] as const;

function Siege() {
  return (
    <svg className="scene" viewBox="0 0 240 300" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <defs><linearGradient id="gloom" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="300"><stop offset="0" stopColor="#1a1f3c" /><stop offset="0.6" stopColor="#4a4f6a" /><stop offset="1" stopColor="#23303a" /></linearGradient></defs>
      <rect x="-200" y="-200" width="640" height="700" fill="url(#gloom)" />
      <g fill="#aeb6c8" opacity="0.25" className="fog"><ellipse cx="40" cy="90" rx="80" ry="18" /><ellipse cx="200" cy="126" rx="90" ry="20" /></g>
      <ellipse cx="120" cy="200" rx="100" ry="56" fill="none" stroke="#9c7b4c" strokeWidth="18" />
      <ellipse cx="120" cy="200" rx="100" ry="56" fill="none" stroke="#dcc593" strokeWidth="3" strokeDasharray="6 9" />
      {/* Trạm Gác nhỏ ở giữa */}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <path d="M88 214v-60h64v60z" fill="#d9b876" />
        <path d="M82 154v-18h14v8h12v-8h24v8h12v-8h14v18z" fill="#f3e4bd" />
        <path d="M108 214v-20a12 12 0 0124 0v20z" fill="#5a4430" />
        <g transform="translate(101 92) scale(0.38)"><DieArt /></g>
      </g>
      {BLOBS.map(([x, y, s]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className="lurk">
            <path d="M-20 12q-4-30 20-30t20 30q-6-5-10 2-5-6-10 0-5-6-10 0-5-7-10-2z" fill="#6b6f7d" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
            <circle cx="-7" cy="-3" r="3.6" fill="#ff5a66" /><circle cx="7" cy="-3" r="3.6" fill="#ff5a66" />
          </g>
        </g>
      ))}
      <g fill="#aeb6c8" opacity="0.22" className="fog"><ellipse cx="60" cy="276" rx="110" ry="22" /><ellipse cx="210" cy="288" rx="80" ry="18" /></g>
    </svg>
  );
}

function Summon() {
  return (
    <svg className="scene" viewBox="0 0 240 300" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <defs><radialGradient id="burst" gradientUnits="userSpaceOnUse" cx="120" cy="108" r="230"><stop offset="0" stopColor="#fff6c8" /><stop offset="0.3" stopColor="#ffb01f" /><stop offset="0.65" stopColor="#1f8f9a" /><stop offset="1" stopColor="#14263a" /></radialGradient></defs>
      <rect x="-200" y="-200" width="640" height="700" fill="url(#burst)" />
      <g fill="#fff4c2" opacity="0.28" className="rays" style={{ transformOrigin: '120px 108px' }}>
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M120 108l-13-190h26z" transform={`rotate(${i * 30} 120 108)`} />)}
      </g>
      {['myth_tempest_rook', 'myth_glacier_king', 'myth_solar_alchemist', 'myth_dice_sovereign'].map((id, i) => (
        <image key={id} className="bob" href={unitIconUrl(id)} x={[4, 14, 170, 180][i]} y={[132, 42, 42, 132][i]} width="56" height="56" />
      ))}
      <path d="M-200 272l200-10q120-30 240 0l200 10v230h-640z" fill="#d9b876" stroke={INK} strokeWidth="3" />
      <image href={pipUrl('pip_explorer', true)} x="48" y="128" width="144" height="155" />
      <g className="bob"><g transform="translate(83 66) scale(0.75)"><DieArt /></g></g>
    </svg>
  );
}

export function IntroCutscene({ onDone }: { onDone: () => void }) {
  const [frame, setFrame] = useState(0);
  const last = frame === 2;
  return (
    <div className="intro">
      <div key={frame} className="frame-art">
        {frame === 0 ? <div className="calm"><Scene mascot={false} /></div> : frame === 1 ? <Siege /> : <Summon />}
      </div>
      <button className="skip" data-back onClick={onDone}>{t('common.skip')} ›</button>
      <footer className="scrim">
        <p key={frame}>{t(`intro.${(frame + 1) as 1 | 2 | 3}`)}</p>
        <span className="steps" aria-hidden>{[0, 1, 2].map((i) => <i key={i} className={i === frame ? 'on' : ''} />)}</span>
        <button className="btn play" onClick={() => (last ? onDone() : setFrame(frame + 1))}>{t(last ? 'intro.enter' : 'common.next')}</button>
      </footer>
    </div>
  );
}
