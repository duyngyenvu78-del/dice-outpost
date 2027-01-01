// Bảng màu "Đá Sa Thạch Sáng · Ngọc Lam · Đồng Bạc · Xúc Xắc Ngà Đỏ".
import type { UnitRarity } from '../game/types.ts';

export const INK = '#2a1b14';
export const IVORY = '#fff6e2';
export const DICE_RED = '#d8343f';
export const GOLD = '#ffc53d';
export const FONT = "'Baloo 2', 'Be Vietnam Pro', 'Nunito', 'Noto Sans', system-ui, sans-serif";

export interface RarityStyle {
  name: string;
  main: string;
  deep: string;
  glow: string;
}

export const RARITY: Record<UnitRarity, RarityStyle> = {
  common: { name: 'Thường', main: '#b9c1c9', deep: '#69727c', glow: '#e7edf2' },
  rare: { name: 'Hiếm', main: '#1fd0ee', deep: '#0a7c9c', glow: '#a5f3ff' },
  epic: { name: 'Sử Thi', main: '#b866ff', deep: '#6a24ad', glow: '#e3c2ff' },
  legendary: { name: 'Huyền Thoại', main: '#ffb01f', deep: '#a8620a', glow: '#ffe39a' },
  mythic: { name: 'Thần Thoại', main: '#ff3f52', deep: '#8e101f', glow: '#ffd76a' },
};

export interface StageTheme {
  name: string;
  /** Nền sân ngoài khung. */
  ground: string;
  groundDeep: string;
  /** Mặt đá của khung bàn cờ. */
  stone: string;
  stoneDeep: string;
  /** Lòng ô khảm đá. */
  slot: string;
  slotDeep: string;
  road: string;
  roadDeep: string;
  accent: string;
}

export const STAGES: readonly StageTheme[] = [
  { name: 'Tiền Đồn Sa Thạch', ground: '#d9bd84', groundDeep: '#a98a58', stone: '#f3e4bd', stoneDeep: '#c4a46c', slot: '#6fb4ac', slotDeep: '#2f6e74', road: '#dcc593', roadDeep: '#9c7b4c', accent: '#27c3b4' },
  { name: 'Hồ Bậc Thang Băng Lam', ground: '#a9bfca', groundDeep: '#6f8896', stone: '#e6edf0', stoneDeep: '#a9bac4', slot: '#7db3d3', slotDeep: '#35668c', road: '#c8d6dd', roadDeep: '#738c9b', accent: '#5fc8f5' },
  { name: 'Vườn Đồng Hổ Phách', ground: '#c9a36c', groundDeep: '#8d6a3d', stone: '#efdcb6', stoneDeep: '#b99258', slot: '#86a985', slotDeep: '#3f6452', road: '#d6b47c', roadDeep: '#8f6a38', accent: '#e7a82f' },
  { name: 'Điện Đá Mây Tím', ground: '#bcaec8', groundDeep: '#7f6f92', stone: '#f1e9dd', stoneDeep: '#bcabb4', slot: '#9a8fc4', slotDeep: '#51467c', road: '#d9cdd6', roadDeep: '#8c7794', accent: '#c08cf0' },
  { name: 'Đài Xúc Xắc Hoàng Hôn', ground: '#d6936b', groundDeep: '#95543f', stone: '#f6ddc0', stoneDeep: '#c58c65', slot: '#73969c', slotDeep: '#34545f', road: '#e0ad80', roadDeep: '#9a5c3c', accent: '#ff9040' },
];

export function stageTheme(wave: number): StageTheme {
  const index = Math.min(STAGES.length - 1, Math.max(0, Math.floor((wave - 1) / 10)));
  return STAGES[index]!;
}

/** Pha màu hex: amount > 0 sáng lên, < 0 tối đi. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount >= 0 ? 255 : 0;
  const k = Math.abs(amount);
  const mix = (v: number) => Math.round(v + (target - v) * k);
  return `rgb(${mix((n >> 16) & 255)}, ${mix((n >> 8) & 255)}, ${mix(n & 255)})`;
}
