// Hình học sân: 2 bàn 6×3, đường chạy quái chữ nhật nằm giữa.
// Hàng 0 của mỗi bàn là hàng sát đường quái.
import type { Side } from './types.ts';

export const COLS = 6;
export const ROWS = 3;
export const CELL_COUNT = COLS * ROWS;

export const LANE = { left: -0.5, right: 6.5, top: 3.5, bottom: 5.5 } as const;
const W = LANE.right - LANE.left;
const H = LANE.bottom - LANE.top;
export const LANE_LENGTH = 2 * (W + H);
export const ARENA = { minX: -1, maxX: 7, minY: 0, maxY: 9 } as const;

export function pathPoint(dist: number): { x: number; y: number } {
  let d = dist % LANE_LENGTH;
  if (d < 0) d += LANE_LENGTH;
  if (d < W) return { x: LANE.left + d, y: LANE.top };
  d -= W;
  if (d < H) return { x: LANE.right, y: LANE.top + d };
  d -= H;
  if (d < W) return { x: LANE.right - d, y: LANE.bottom };
  d -= W;
  return { x: LANE.left, y: LANE.bottom - d };
}

export function cellPosition(side: Side, cell: number): { x: number; y: number } {
  const col = cell % COLS;
  const row = Math.floor(cell / COLS);
  return { x: col + 0.5, y: side === 'player' ? 6.5 + row : 2.5 - row };
}
