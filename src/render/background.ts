// Nền sân: chỉ vẽ lại khi đổi kích thước hoặc đổi chặng, rồi cache vào offscreen canvas.
import { CELL_COUNT, LANE, cellPosition } from '../game/path.ts';
import type { Side } from '../game/types.ts';
import { FONT, INK, shade, type StageTheme } from './palette.ts';
import type { Ctx } from './draw.ts';
import { boardStyle, paintBoardTrim, paintMotif, type BoardStyle } from './skins.ts';

export const ROAD_WIDTH = 0.84;

/** Rải chấm đá cố định (không phụ thuộc Math.random để nền không nhảy khi vẽ lại). */
const speck = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function round(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

function outline(c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string, width: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function vertical(c: Ctx, y0: number, y1: number, top: string, bottom: string): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
}

/** Tấm đá vát cạnh 3D, viền đồng bạc đinh tán. */
function plate(c: Ctx, theme: StageTheme, board: BoardStyle, x: number, y: number, w: number, h: number): void {
  round(c, x, y + 0.13, w, h, 0.34, 'rgba(45,25,10,0.32)');
  round(c, x, y, w, h, 0.32, vertical(c, y, y + h, board.metal[0], board.metal[1]));
  outline(c, x, y, w, h, 0.32, INK, 0.035);
  const m = 0.1;
  round(c, x + m, y + m, w - m * 2, h - m * 2, 0.24, vertical(c, y, y + h, shade(theme.stone, 0.4), theme.stoneDeep));
  round(c, x + m + 0.04, y + m + 0.05, w - m * 2 - 0.08, h - m * 2 - 0.12, 0.2, vertical(c, y, y + h, theme.stone, shade(theme.stone, -0.06)));
  // Vân chải xước trên viền bạc và đinh tán ở 4 góc + giữa cạnh.
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 0.012;
  for (let i = 0; i < 16; i++) {
    const sx = x + 0.4 + speck(i, 3) * (w - 0.9);
    const sy = i % 2 ? y + 0.035 + speck(i, 4) * 0.04 : y + h - 0.07 + speck(i, 5) * 0.04;
    c.beginPath();
    c.moveTo(sx, sy);
    c.lineTo(sx + 0.18 + speck(i, 6) * 0.2, sy);
    c.stroke();
  }
  for (const rx of [x + 0.17, x + w / 2, x + w - 0.17]) {
    for (const ry of [y + 0.17, y + h - 0.17]) {
      c.beginPath();
      c.arc(rx, ry, 0.07, 0, Math.PI * 2);
      c.fillStyle = board.metal[2];
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 0.022;
      c.stroke();
      c.beginPath();
      c.arc(rx - 0.022, ry - 0.022, 0.022, 0, Math.PI * 2);
      c.fillStyle = '#fff';
      c.fill();
    }
  }
  paintBoardTrim(c, board.motif, x, y, w, h);
}

/** Ô khảm đá ngọc: lòng sâu, bóng đổ phía trong. */
export function paintSlot(c: Ctx, theme: StageTheme, board: BoardStyle, x: number, y: number, seed: number): void {
  const s = 0.92;
  const left = x - s / 2;
  const top = y - s / 2;
  round(c, left - 0.015, top - 0.015, s + 0.03, s + 0.05, 0.17, shade(theme.stone, 0.55));
  round(c, left, top - 0.025, s, s + 0.02, 0.16, theme.stoneDeep);
  round(c, left + 0.035, top + 0.025, s - 0.07, s - 0.06, 0.13, vertical(c, top, top + s, theme.slotDeep, theme.slot));
  c.save();
  c.beginPath();
  c.roundRect(left + 0.035, top + 0.025, s - 0.07, s - 0.06, 0.13);
  c.clip();
  c.fillStyle = vertical(c, top, top + 0.32, 'rgba(10,25,35,0.55)', 'rgba(10,25,35,0)');
  c.fillRect(left, top, s, 0.32);
  c.translate(x, y);
  paintMotif(c, board.motif, seed);
  c.restore();
}

function road(c: Ctx): void {
  const w = LANE.right - LANE.left;
  const h = LANE.bottom - LANE.top;
  const ring = (width: number, color: string, dy = 0) => outline(c, LANE.left, LANE.top + dy, w, h, 0.36, color, width);
  ring(ROAD_WIDTH + 0.12, 'rgba(6,20,40,0.28)', 0.06);
  ring(ROAD_WIDTH + 0.06, '#c9a456');
  ring(ROAD_WIDTH, '#eef6fa');
  ring(ROAD_WIDTH - 0.08, '#6f8fae');
  ring(ROAD_WIDTH - 0.14, '#93afc8');
  ring(0.06, 'rgba(160,245,255,0.28)');
  // Khe lát đá.
  c.strokeStyle = 'rgba(20,45,80,0.22)';
  c.lineWidth = 0.018;
  const half = (ROAD_WIDTH - 0.16) / 2;
  for (let x = LANE.left + 0.7; x < LANE.right - 0.5; x += 0.7) {
    for (const y of [LANE.top, LANE.bottom]) {
      c.beginPath();
      c.moveTo(x, y - half);
      c.lineTo(x, y + half);
      c.stroke();
    }
  }
  // Mũi tên ánh sáng ngọc lam mảnh theo chiều quái chạy (thuận kim đồng hồ).
  const arrow = (x: number, y: number, angle: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const [width, color] of [[0.1, 'rgba(70,235,240,0.28)'], [0.035, '#d9ffff']] as const) {
      c.beginPath();
      c.moveTo(-0.07, -0.14);
      c.lineTo(0.08, 0);
      c.lineTo(-0.07, 0.14);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    c.restore();
  };
  for (const x of [0.6, 2.2, 3.8, 5.4]) {
    arrow(x, LANE.top, 0);
    arrow(x, LANE.bottom, Math.PI);
  }
  arrow(LANE.right, 4.5, Math.PI / 2);
  arrow(LANE.left, 4.5, -Math.PI / 2);
}

/** Đảo giữa: kính sapphire viền vàng, ánh sắc thái của chặng. */
function island(c: Ctx, theme: StageTheme): void {
  const x = LANE.left + ROAD_WIDTH / 2 + 0.12;
  const y = LANE.top + ROAD_WIDTH / 2 + 0.07;
  const w = LANE.right - LANE.left - ROAD_WIDTH - 0.24;
  const h = LANE.bottom - LANE.top - ROAD_WIDTH - 0.14;
  round(c, x, y, w, h, 0.24, vertical(c, y, y + h, '#22467a', '#10213d'));
  c.save();
  c.globalAlpha = 0.22;
  round(c, x, y, w, h, 0.24, theme.accent);
  c.restore();
  outline(c, x, y, w, h, 0.24, '#e5be63', 0.045);
  outline(c, x + 0.08, y + 0.08, w - 0.16, h - 0.16, 0.18, 'rgba(244,199,83,0.35)', 0.018);
  c.fillStyle = 'rgba(244,199,83,0.75)';
  for (const dx of [0.35, w - 0.35]) {
    c.beginPath();
    c.moveTo(x + dx, y + h / 2 - 0.2);
    c.lineTo(x + dx + 0.12, y + h / 2);
    c.lineTo(x + dx, y + h / 2 + 0.2);
    c.lineTo(x + dx - 0.12, y + h / 2);
    c.fill();
  }
}

/** Đài pháo đài cẩm thạch sáng–xanh ngọc: viền đồng, vòng thiên văn chạm chìm, trụ đèn lồng. */
function dais(c: Ctx): void {
  const x = -0.99;
  const y = -0.17;
  const w = 7.98;
  const h = 9.34;
  round(c, x, y + 0.16, w, h, 0.55, 'rgba(3,10,26,0.45)');
  round(c, x, y, w, h, 0.5, vertical(c, y, y + h, '#e9f6f4', '#8fbcc2'));
  outline(c, x, y, w, h, 0.5, '#c9a456', 0.07);
  outline(c, x + 0.07, y + 0.07, w - 0.14, h - 0.14, 0.44, 'rgba(255,255,255,0.8)', 0.022);
  // Vân cẩm thạch và vòng la bàn thiên văn ở khoảng giữa 2 bàn.
  c.strokeStyle = 'rgba(40,100,120,0.14)';
  c.lineWidth = 0.02;
  for (let i = 0; i < 26; i++) {
    const sx = x + 0.2 + speck(i, 3) * (w - 1);
    const sy = y + 0.2 + speck(i, 4) * (h - 0.6);
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo(sx + 0.3, sy + 0.05 + speck(i, 5) * 0.2, sx + 0.7, sy + 0.1);
    c.stroke();
  }
  c.strokeStyle = 'rgba(169,133,58,0.45)';
  for (const r of [3.55, 3.75]) {
    c.beginPath();
    c.ellipse(3, 4.5, r, 1.62 * (r / 3.55), 0, 0, Math.PI * 2);
    c.stroke();
  }
}

function lantern(c: Ctx, x: number, y: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, 0.42);
  g.addColorStop(0, 'rgba(255,196,90,0.75)');
  g.addColorStop(1, 'rgba(255,196,90,0)');
  c.fillStyle = g;
  c.fillRect(x - 0.42, y - 0.42, 0.84, 0.84);
  round(c, x - 0.11, y - 0.18, 0.22, 0.4, 0.08, '#1a3357');
  round(c, x - 0.06, y - 0.11, 0.12, 0.22, 0.05, vertical(c, y - 0.11, y + 0.11, '#fff3b8', '#ffad33'));
  round(c, x - 0.14, y - 0.24, 0.28, 0.08, 0.03, '#e5be63');
}

export interface View {
  width: number;
  height: number;
  dpr: number;
  scale: number;
  ox: number;
  oy: number;
}

/** Một lát bàn cờ nhỏ (khung đá + `cols` ô), dùng cho sân khấu xem trước skin. */
export function paintBoardPatch(c: Ctx, stage: StageTheme, boardId: string, cols: number): void {
  const board = boardStyle(boardId);
  const theme = { ...stage, ...board.theme };
  plate(c, theme, board, 0, 0, cols + 0.4, 1.4);
  for (let i = 0; i < cols; i++) paintSlot(c, theme, board, 0.7 + i, 0.7, i + 1);
}

export function buildBackground(view: View, stage: StageTheme, labels: { player: string }, skins?: { ally: string; player: string }): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(view.width * view.dpr));
  canvas.height = Math.max(1, Math.round(view.height * view.dpr));
  const c = canvas.getContext('2d')!;
  c.scale(view.dpr, view.dpr);

  const boards = { ally: boardStyle(skins?.ally ?? ''), player: boardStyle(skins?.player ?? '') };
  const themes = { ally: { ...stage, ...boards.ally.theme }, player: { ...stage, ...boards.player.theme } };
  c.save();
  c.translate(view.ox, view.oy);
  c.scale(view.scale, view.scale);
  dais(c);
  plate(c, themes.ally, boards.ally, -0.93, -0.08, 7.86, 3.14);
  plate(c, themes.player, boards.player, -0.93, 5.94, 7.86, 3.14);
  // Tách vai 2 bàn: của Bạn viền ngọc lục bảo – vàng, của Bot AI viền lam đá dịu.
  outline(c, -0.93, 5.94, 7.86, 3.14, 0.32, '#f3dc9a', 0.085);
  outline(c, -0.85, 6.02, 7.7, 2.98, 0.27, '#18b98a', 0.06);
  outline(c, -0.93, -0.08, 7.86, 3.14, 0.32, '#5d7fae', 0.085);
  outline(c, -0.85, 0, 7.7, 2.98, 0.27, '#8aa6cc', 0.035);
  road(c);
  island(c, stage);
  for (const side of ['ally', 'player'] as Side[]) {
    for (let i = 0; i < CELL_COUNT; i++) {
      const p = cellPosition(side, i);
      paintSlot(c, themes[side], boards[side], p.x, p.y, i + 1);
      // Lòng ô của Bạn sáng hơn một nấc, ô của Bot AI phủ lam trầm.
      round(c, p.x - 0.425, p.y - 0.435, 0.85, 0.86, 0.13, side === 'player' ? 'rgba(255,248,214,0.13)' : 'rgba(22,44,104,0.26)');
    }
  }
  // Trụ đèn lồng hai bên mỗi bàn.
  for (const x of [-0.47, 6.47]) {
    for (const y of [0.75, 2.25, 6.75, 8.25]) lantern(c, x, y);
  }
  c.restore();

  // Nhãn hai bàn (vẽ theo pixel để chữ sắc nét).
  const px = (x: number) => view.ox + x * view.scale;
  const py = (y: number) => view.oy + y * view.scale;
  const size = Math.max(10, view.scale * 0.25);
  c.font = `800 ${size}px ${FONT}`;
  c.textBaseline = 'middle';
  const label = (text: string, x: number, y: number) => {
    const width = c.measureText(text).width + size;
    round(c, x, y - size * 0.78, width, size * 1.56, size * 0.4, 'rgba(16,33,61,0.94)');
    outline(c, x, y - size * 0.78, width, size * 1.56, size * 0.4, '#e5be63', 1);
    c.fillStyle = '#f8f4eb';
    c.fillText(text, x + size / 2, y + 0.5);
  };
  // Nhãn bàn Bot AI là nút HTML (BotPanel) đè lên đúng chỗ này.
  label(labels.player, px(-0.9), py(9.38));
  return canvas;
}
