// Canvas phủ kín khung cha, nét theo devicePixelRatio, mặc định vẽ ~30 khung/giây (đứng yên khi giảm chuyển động).
import { useEffect, useRef } from 'react';
import type { Ctx } from '../render/draw.ts';

export function useCanvasScene(draw: (c: Ctx, w: number, h: number, t: number) => void, minGap = 32) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;

  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || canvas.closest('.reduced') !== null;
    let frame = 0;
    let last = 0;
    let t = 0;
    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, w, h);
      paint.current(c, w, h, t);
    };
    const loop = (ms: number) => {
      frame = requestAnimationFrame(loop);
      if (ms - last < minGap) return;
      last = ms;
      t = ms / 1000;
      render();
    };
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    if (!still) frame = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}
