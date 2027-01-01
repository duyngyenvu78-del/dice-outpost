// Xúc Xắc khổng lồ, 3 mặt nổi khối. Khung vẽ 100×100; mặc định Ngà Đỏ, đổi theo skin.
import { dieShapes } from '../render/skins.ts';
import { Shapes } from './Shapes.tsx';

export function DieArt({ skin = 'dice_ivory', face = 5 }: { skin?: string; face?: number }) {
  return <Shapes shapes={dieShapes(skin, face)} />;
}

export function BigDie({ size = 100, className, skin }: { size?: number; className?: string; skin?: string }) {
  // Khung rộng hơn một chút để vương miện / tinh thể không bị cắt.
  return <svg className={className} width={size} height={size} viewBox="-9 -12 118 116" aria-hidden><DieArt skin={skin} /></svg>;
}
