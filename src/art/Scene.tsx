// Diorama Trạm Gác: vòm cổng sa thạch, trời ngọc lam, cờ, đèn lồng, bệ xúc xắc và Pip.
// Chạm vào `data-slot` (dice / mascot) để mở Tủ Đồ đúng tab.
import { useEffect, useRef, useState } from 'react';
import { drawPip } from '../render/pipArt.ts';
import { ActorCanvas } from './ActorCanvas.tsx';
import { DieArt } from './BigDie.tsx';
import { PIP_VIEW } from './Pip.tsx';

const INK = '#2a1b14';

interface SceneProps {
  align?: 'xMidYMid' | 'xMidYMax';
  /** Ẩn Pip (khung mở đầu 1). */
  mascot?: boolean;
  /** Tia sáng chéo và bụi sáng cho bìa. */
  poster?: boolean;
  mascotLabel?: string;
  dice?: string;
  pip?: string;
  /** Có thì xúc xắc và Pip chạm được, nhún nhẹ khi chạm. */
  onPick?: (slot: 'dice' | 'mascot') => void;
}

const Flag = ({ x, color, flip }: { x: number; color: string; flip?: boolean }) => (
  <g transform={`translate(${x} 34)${flip ? ' scale(-1 1)' : ''}`}>
    <path d="M0 40V-26" stroke="#7a4a1f" strokeWidth="4" strokeLinecap="round" />
    <path className="flag" d="M0-26q16-6 34 2l-9 9 9 10q-18-8-34 0z" fill={color} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    <circle cy="-28" r="4" fill="#ffc53d" stroke={INK} strokeWidth="2" />
  </g>
);

const Lantern = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 150)`} stroke={INK} strokeWidth="2.2">
    <circle r="22" fill="url(#lamp)" stroke="none" />
    <path d="M0-20v8" fill="none" />
    <path d="M-7-12h14l3 16-4 7H-6l-4-7z" fill="#ffd76a" />
    <path d="M-8-12h16v-5H-8zM-7 11h14v5H-7z" fill="#a8620a" />
  </g>
);

export function Scene({ align = 'xMidYMax', mascot = true, poster = false, mascotLabel, dice, pip, onPick }: SceneProps) {
  const [nudged, setNudged] = useState('');
  const touch = (slot: 'dice' | 'mascot') => (onPick ? {
    className: `touch${nudged === slot ? ' nudge' : ''}`,
    onClick: () => {
      setNudged(slot);
      window.setTimeout(() => { setNudged(''); onPick(slot); }, 220);
    },
  } : {});
  // Pip vẽ bằng canvas phủ lên đúng chỗ của nó trong khung 240×300.
  const wrap = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ k: 0, x: 0, y: 0 });
  useEffect(() => {
    const el = wrap.current!;
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      const k = Math.min(w / 240, h / 300);
      setFit({ k, x: (w - 240 * k) / 2, y: (h - 300 * k) * (align === 'xMidYMid' ? 0.5 : 1) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [align]);
  const skin = pip ?? 'pip_explorer';
  const PIP_SCALE = 1.25;
  return (
    <div className="scene-wrap" ref={wrap}>
    <svg className="scene" viewBox="0 0 240 300" preserveAspectRatio={`${align} meet`} aria-hidden={mascotLabel ? undefined : true}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f8f9a" /><stop offset="0.55" stopColor="#7fd6c8" /><stop offset="1" stopColor="#ffe2a6" /></linearGradient>
        <linearGradient id="arch" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbecc4" /><stop offset="0.6" stopColor="#d9b876" /><stop offset="1" stopColor="#a98a58" /></linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6cf98" /><stop offset="1" stopColor="#9c7b4c" /></linearGradient>
        <radialGradient id="lamp"><stop offset="0" stopColor="rgb(255 205 90 / 0.8)" /><stop offset="1" stopColor="rgb(255 205 90 / 0)" /></radialGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="rgb(255 240 180 / 0.95)" /><stop offset="0.55" stopColor="rgb(255 190 80 / 0.4)" /><stop offset="1" stopColor="rgb(255 190 80 / 0)" /></radialGradient>
      </defs>
      {/* Bầu trời trong vòm */}
      <path d="M32 244V120a88 88 0 01176 0v124z" fill="url(#sky)" />
      <circle cx="160" cy="88" r="17" fill="#fff3c4" />
      <path d="M32 206l24-30h22l14 30 20-46h26l18 46 16-26h18l18 26v38H32z" fill="#c99a6a" opacity="0.85" />
      <path d="M32 222q46-22 92 0t84-6v28H32z" fill="#3f8d85" />
      <g fill="#fff" opacity="0.7"><ellipse cx="74" cy="86" rx="22" ry="7" /><ellipse cx="86" cy="80" rx="12" ry="8" /></g>
      {/* Khung vòm đá khối */}
      <path d="M10 246V120a110 110 0 01220 0v126h-26V120a84 84 0 00-168 0v126z" fill="url(#arch)" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <g stroke="#8d6a3d" strokeWidth="2" fill="none">
        <path d="M10 136h26M10 170h26M10 206h26M204 136h26M204 170h26M204 206h26M17 82l23 12M42 43l18 20M80 17l10 25M120 10v26M160 17l-10 25M198 43l-18 20M223 82l-23 12" />
      </g>
      <path d="M109 7h22l-4 34h-14z" fill="#22a99b" stroke={INK} strokeWidth="2.6" />
      <circle cx="120" cy="23" r="6" fill="#fff6e2" stroke={INK} strokeWidth="2" />
      <Flag x={42} color="#d8343f" flip />
      <Flag x={198} color="#1fa99c" />
      <Lantern x={36} />
      <Lantern x={204} />
      {/* Sàn đá */}
      <path d="M4 244h232l4 52H0z" fill="url(#floor)" stroke={INK} strokeWidth="3" />
      <path d="M3 262h234M1 280h238M50 244l-8 18M100 244l-3 18M145 244l3 18M195 244l8 18M26 262l-6 18M76 262l-4 18M168 262l4 18M220 262l6 18" stroke="#8d6a3d" strokeWidth="1.8" fill="none" />
      {poster && (
        <g fill="#fff4c2" opacity="0.2" className="rays">
          <path d="M40 0l34 0 66 290H92z" /><path d="M110 0h18l92 260-34 20z" />
        </g>
      )}
      {/* Bệ sa thạch ngọc lam + xúc xắc */}
      <g data-slot="dice" transform={mascot ? 'translate(96 0)' : 'translate(36 0)'} {...touch('dice')}>
        <circle className="halo" cx="66" cy="178" r="72" fill="url(#halo)" />
        <g stroke={INK} strokeWidth="2.8" strokeLinejoin="round">
          <path d="M22 238h88l8 30H14z" fill="url(#arch)" />
          <path d="M30 222h72l8 16H22z" fill="#22a99b" />
          <path d="M8 268h116v14H8z" fill="#c4a46c" />
          <path d="M66 244l9 10-9 10-9-10z" fill="#5fe0d0" />
        </g>
        <g className="bob"><g transform="translate(13 126) scale(1.06)"><DieArt skin={dice} /></g></g>
      </g>
      {mascot && (
        <g data-slot="mascot" role={mascotLabel ? 'img' : undefined} aria-label={mascotLabel} {...touch('mascot')}>
          <rect x="16" y="168" width="96" height="110" fill="transparent" />
        </g>
      )}
      {poster && (
        <g fill="#fff6c8" className="motes">
          {[[52, 70, 2], [90, 120, 1.5], [180, 60, 2.4], [170, 130, 1.6], [120, 90, 1.2], [60, 160, 1.4], [196, 190, 2], [110, 55, 1.8]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
        </g>
      )}
    </svg>
    {mascot && fit.k > 0 && (
      <ActorCanvas id={skin} draw={(c, pose) => drawPip(c, skin, pose)} view={PIP_VIEW} animate
        className={`scene-pip${nudged === 'mascot' ? ' nudge' : ''}`} width={PIP_VIEW[2] * PIP_SCALE * fit.k}
        style={{ left: fit.x + (68 + PIP_VIEW[0] * PIP_SCALE) * fit.k, top: fit.y + (276 - (34 - PIP_VIEW[1]) * PIP_SCALE) * fit.k }} />
    )}
    </div>
  );
}
