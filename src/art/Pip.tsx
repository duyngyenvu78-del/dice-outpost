// Pip: Cú Đồng Hồ (linh vật riêng của game), đổi trang phục theo skin.
import { drawPip } from '../render/pipArt.ts';
import { ActorCanvas, type View } from './ActorCanvas.tsx';

export const PIP_VIEW: View = [-58, -74, 120, 116];
const HEAD_VIEW: View = [-38, -54, 76, 76];

export function Pip({ size = 120, label, skin = 'pip_explorer', animate = false }: { size?: number; label?: string; skin?: string; animate?: boolean }) {
  return <ActorCanvas id={skin} draw={(c, pose) => drawPip(c, skin, pose)} view={PIP_VIEW} width={size} label={label} animate={animate} />;
}

/** Chân dung tròn cho avatar góc và biểu tượng. */
export function PipHead({ size = 30, skin = 'pip_explorer', animate = false }: { size?: number; skin?: string; animate?: boolean }) {
  return <ActorCanvas id={skin} draw={(c, pose) => drawPip(c, skin, pose, { shadow: false })} view={HEAD_VIEW} width={size} animate={animate} />;
}

const urls = new Map<string, string>();
/** Ảnh tĩnh để nhúng vào SVG. */
export function pipUrl(skin = 'pip_explorer', raised = false): string {
  const key = `${skin}:${raised}`;
  let url = urls.get(key);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = 324;
    canvas.height = 348;
    const c = canvas.getContext('2d')!;
    c.scale(3, 3);
    c.translate(-PIP_VIEW[0], -PIP_VIEW[1]);
    drawPip(c, skin, undefined, { raised });
    urls.set(key, (url = canvas.toDataURL()));
  }
  return url;
}
