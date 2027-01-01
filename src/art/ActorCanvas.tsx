// Canvas nhỏ cho một nhân vật: đứng yên hoặc "sống" (thở, chớp mắt, đung đưa) qua một vòng rAF dùng chung.
import { useEffect, useRef, type CSSProperties } from 'react';
import type { Ctx } from '../render/draw.ts';
import { REST, poseAt, type Pose } from '../render/chibi.ts';
import { calmFor, hiddenFor } from './motion.ts';

const ticks = new Set<(seconds: number) => void>();
let frame = 0;

function loop(ms: number): void {
  for (const tick of ticks) tick(ms / 1000);
  frame = requestAnimationFrame(loop);
}

function subscribe(tick: (seconds: number) => void): () => void {
  ticks.add(tick);
  if (ticks.size === 1) frame = requestAnimationFrame(loop);
  return () => {
    ticks.delete(tick);
    if (!ticks.size) cancelAnimationFrame(frame);
  };
}

/** Khung nhìn theo đơn vị vẽ nhân vật: [x, y, rộng, cao]. */
export type View = readonly [number, number, number, number];

interface Props {
  /** Đổi `id` thì vẽ lại (dùng khi không chạy hoạt ảnh). */
  id: string;
  draw: (c: Ctx, pose: Pose) => void;
  view: View;
  width: number;
  height?: number;
  animate?: boolean;
  /** Tô đen để soi dáng. */
  silhouette?: boolean;
  seed?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
}

export function ActorCanvas({ id, draw, view, width, height = (width * view[3]) / view[2], animate = false, silhouette = false, seed = 0, className, style, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  const [vx, vy, vw, vh] = view;

  useEffect(() => {
    const canvas = ref.current!;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    const c = canvas.getContext('2d')!;
    const scale = Math.min(canvas.width / vw, canvas.height / vh);
    const render = (pose: Pose) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(scale, 0, 0, scale, (canvas.width - vw * scale) / 2 - vx * scale, (canvas.height - vh * scale) / 2 - vy * scale);
      paint.current(c, pose);
      if (silhouette) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = '#17121f';
        c.fillRect(0, 0, canvas.width, canvas.height);
      }
    };
    render(REST);
    if (!animate) return;
    // 30 khung/giây là đủ mượt cho nhịp thở và nhẹ máy.
    let last = 0;
    return subscribe((seconds) => {
      if (seconds - last < 0.031 || hiddenFor(canvas)) return;
      last = seconds;
      const pose = poseAt(seconds, seed);
      // Giảm chuyển động: đứng yên, chỉ chớp mắt.
      render(calmFor(canvas) ? { ...REST, blink: pose.blink } : pose);
    });
  }, [id, width, height, vx, vy, vw, vh, animate, silhouette, seed]);

  return <canvas ref={ref} className={className} style={{ width, height, ...style }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
