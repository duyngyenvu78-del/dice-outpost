// Canvas phủ kín khung cha, nét theo devicePixelRatio (tối đa 2), mặc định vẽ ~30 khung/giây.
// Giảm chuyển động (`calm`): cảnh nền trôi chậm hẳn nhưng nhân vật vẫn chớp mắt. Bị hộp thoại che hoặc ẩn tab thì ngừng vẽ.
import { useEffect, useRef } from 'react';
import type { Ctx } from '../render/draw.ts';
import { calmFor, hiddenFor } from './motion.ts';

export function useCanvasScene(draw: (c: Ctx, w: number, h: number, t: number, calm: boolean) => void, minGap = 32) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;

  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    let frame = 0;
    let last = 0;
    let t = 0;
    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, w, h);
      const calm = calmFor(canvas);
      paint.current(c, w, h, calm ? t * 0.3 : t, calm);
    };
    const loop = (ms: number) => {
      frame = requestAnimationFrame(loop);
      // Trừ hao 2 ms để màn 60 Hz không bị rớt còn 20 khung/giây.
      if (ms - last < minGap - 2 || hiddenFor(canvas)) return;
      last = ms;
      t = ms / 1000;
      render();
    };
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    frame = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}
