import type { IconName } from '../render/icons.ts';
import { iconUrl, unitIconUrl } from '../render/unitArt.ts';

export function GameIcon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <img className="icon" src={iconUrl(name)} width={size} height={size} alt="" draggable={false} />;
}

export function UnitIcon({ id, size = 40 }: { id: string; size?: number }) {
  return <img className="icon" src={unitIconUrl(id)} width={size} height={size} alt="" draggable={false} />;
}
