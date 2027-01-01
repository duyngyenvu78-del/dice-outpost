// Pip: Cú Đồng Hồ (linh vật riêng của game). Khung vẽ 120×140, đổi trang phục theo skin.
import { pipShapes } from '../render/skins.ts';
import { Shapes } from './Shapes.tsx';

export function PipArt({ raised = false, skin = 'pip_explorer' }: { raised?: boolean; skin?: string }) {
  return <Shapes shapes={pipShapes(skin, raised)} />;
}

export function Pip({ size = 120, label, skin }: { size?: number; label?: string; skin?: string }) {
  return (
    <svg width={size} height={size * 1.17} viewBox="0 -8 120 148" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <PipArt skin={skin} />
    </svg>
  );
}

/** Chân dung tròn cho avatar góc và biểu tượng. */
export function PipHead({ size = 30, skin }: { size?: number; skin?: string }) {
  return <svg width={size} height={size} viewBox="12 -6 96 96" aria-hidden><PipArt skin={skin} /></svg>;
}
