// Nguồn hình duy nhất cho Skin: mô tả vector (path SVG) dùng chung cho Sảnh, trận đấu, Shop và Tủ Đồ.
// SVG vẽ bằng <Shapes/>, canvas vẽ bằng paintShapes() (Path2D), nên hai nơi luôn giống nhau.
import type { Ctx } from './draw.ts';
import { INK, type StageTheme } from './palette.ts';

/** [màu trên, màu dưới, y0, y1] theo tọa độ khung vẽ. */
export type Gradient = [string, string, number, number];

export interface Shape {
  d: string;
  /** Tô; bỏ trống = không tô. */
  f?: string | Gradient;
  /** Nét viền; mặc định viền mực, 'none' = không viền. */
  s?: string;
  w?: number;
  /** Độ mờ. */
  o?: number;
}

export const STROKE = 2.6;

const el = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
const circle = (cx: number, cy: number, r: number): string => el(cx, cy, r, r);
const star4 = (x: number, y: number, r: number): string =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;
const flat = (d: string, f: string, o?: number): Shape => ({ d, f, s: 'none', o });
const line = (d: string, s: string, w: number, o?: number): Shape => ({ d, s, w, o });

export function paintShapes(c: Ctx, shapes: readonly Shape[]): void {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const shape of shapes) {
    const path = new Path2D(shape.d);
    c.globalAlpha = shape.o ?? 1;
    if (shape.f) {
      if (typeof shape.f === 'string') c.fillStyle = shape.f;
      else {
        const [top, bottom, y0, y1] = shape.f;
        const g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, top);
        g.addColorStop(1, bottom);
        c.fillStyle = g;
      }
      c.fill(path);
    }
    const stroke = shape.s ?? (shape.f ? INK : 'none');
    if (stroke !== 'none') {
      c.strokeStyle = stroke;
      c.lineWidth = shape.w ?? STROKE;
      c.stroke(path);
    }
  }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------- Xúc Xắc (khung 100×100)

interface DieStyle {
  top: [string, string];
  front: [string, string];
  side: [string, string];
  pipTop: string;
  pip: string;
  pipSide: string;
  /** Hoạ tiết nằm dưới chấm. */
  under?: Shape[];
  /** Hoạ tiết phủ trên cùng. */
  over?: Shape[];
}

const FRONT = 'M12 28l41 20v46L12 72z';
const TOP = 'M12 28L50 8l40 18-37 22z';
const SIDE = 'M53 48l37-22v44L53 94z';
const OUTLINE = 'M12 28L50 8l40 18v44L53 94 12 72z';

const DICE: Record<string, DieStyle> = {
  dice_ivory: { top: ['#fffdf6', '#f3e2bb'], front: ['#fff6e2', '#dcc08a'], side: ['#ef5560', '#85121f'], pipTop: '#d8343f', pip: '#d8343f', pipSide: '#fff3d6' },
  dice_cobalt: {
    top: ['#6f9bff', '#3559c8'], front: ['#4a74e0', '#1d2f86'], side: ['#2b45a8', '#101a55'], pipTop: '#fff6e2', pip: '#fff6e2', pipSide: '#ffd45a',
    // Vành men vàng kiểu gốm cung đình.
    under: [line('M16 35l33 16v36L16 69z', '#ffd45a', 2), line('M22 28L50 13l29 13-27 16z', '#ffd45a', 1.6), flat(circle(33, 60, 14), '#8fb4ff', 0.28)],
  },
  dice_amber: {
    top: ['#ffe9a0', '#ffb62e'], front: ['#ffc744', '#c96a0c'], side: ['#e8861a', '#7c3404'], pipTop: '#5a2704', pip: '#5a2704', pipSide: '#fff0c0',
    under: [flat('M18 46q12 4 16 18t-2 20l-14-8z', '#fff1b0', 0.35), flat('M60 66q12-12 22-8l-6 16-14 10z', '#ffd45a', 0.3), line('M20 52l8 6-2 10', '#fff6d0', 1.4, 0.8)],
  },
  dice_glacier: {
    top: ['#f4fdff', '#b4e8ff'], front: ['#cdf3ff', '#63b8e4'], side: ['#7ccdf2', '#2a6da8'], pipTop: '#1d6ea8', pip: '#165a8e', pipSide: '#ffffff',
    under: [line('M12 28l20 34-20 10M32 62l21 32M32 62l21-14M53 48l18 14 19-36M71 62L53 94', '#ffffff', 1.4, 0.75), flat('M50 8l14 16-16 6-12-8z', '#ffffff', 0.6)],
    over: [{ d: 'M22 26l4-18 7 14zM70 20l10-13 2 17z', f: '#d9f7ff', w: 2 }, flat(star4(82, 78, 7), '#fff')],
  },
  dice_brass: {
    top: ['#f1cd85', '#c08a3a'], front: ['#cf9a48', '#7d5220'], side: ['#9a6a2a', '#4c2f10'], pipTop: '#3a2410', pip: '#fff0c0', pipSide: '#ffd98a',
    under: [line('M16 35l33 16v36L16 69z', '#f7dda0', 1.8), line('M57 51l29-17v33L57 86z', '#d7aa62', 1.8)],
    over: [
      ...[[17, 36], [48, 52], [17, 67], [48, 85], [58, 52], [85, 35], [58, 84], [85, 65]].map(([x, y]): Shape => ({ d: circle(x!, y!, 2.4), f: '#ffe6ae', w: 1 })),
      { d: circle(72, 58, 8), f: '#b98534', w: 1.6 },
      line('M72 47v5M72 64v5M61 58h5M78 58h5M64 50l4 4M76 62l4 4M64 66l4-4M76 54l4-4', '#ffe6ae', 2.2),
    ],
  },
  dice_obsidian: {
    top: ['#6a5c86', '#2c2342'], front: ['#3a2f55', '#120d22'], side: ['#251c3a', '#07040f'], pipTop: '#c9a2ff', pip: '#b58cff', pipSide: '#7ef0ff',
    // Vân nứt phát sáng của đá thiên thạch.
    under: [line('M12 46l13 8-4 13 14 10M53 70l11-8 3 13 13-9M30 18l14 8 12-6 12 9', '#a66bff', 2.6), line('M12 46l13 8-4 13 14 10M53 70l11-8 3 13 13-9M30 18l14 8 12-6 12 9', '#f1dcff', 0.9)],
    over: [flat(star4(20, 22, 6), '#d9c2ff'), flat(star4(86, 82, 8), '#7ef0ff')],
  },
  dice_royal_crown: {
    top: ['#fff4b8', '#ffc93c'], front: ['#ffe07a', '#c8860f'], side: ['#e3a324', '#8a5404'], pipTop: '#b3122c', pip: '#b3122c', pipSide: '#fffaf0',
    under: [line('M16 35l33 16v36L16 69z', '#fffaf0', 2), line('M57 51l29-17v33L57 86z', '#fffaf0', 2)],
    over: [
      { d: 'M29 19L24-1l13 9L50-7l13 15 13-9-5 20q-21 9-42 0z', f: ['#fff1a0', '#e79a10', -6, 24] },
      { d: circle(50, 12, 4), f: '#d8343f', w: 1.4 }, { d: circle(35, 15, 2.6), f: '#4ac6f5', w: 1.2 }, { d: circle(65, 15, 2.6), f: '#4ac6f5', w: 1.2 },
    ],
  },
  dice_sand_master: {
    top: ['#fff2cf', '#e6c27a'], front: ['#ecd092', '#a8793c'], side: ['#c39a58', '#6e4a1e'], pipTop: '#0f6a66', pip: '#12877d', pipSide: '#8ff5e2',
    under: [line('M14 40q10-2 20 8t19 8M14 56q10-2 20 8t19 8M55 62q16-6 34-22M55 78q16-6 34-22', '#fff0c8', 2, 0.75)],
    over: [
      line(OUTLINE, '#ffd45a', 1.4),
      { d: 'M71 45l9 11-9 13-9-13z', f: ['#c8fff4', '#12877d', 45, 69], w: 2 },
      { d: 'M50 8l6 7-6 7-6-7z', f: '#5fe0d0', w: 1.6 },
    ],
  },
};

const PIP_GRID: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Xúc xắc 3 mặt nổi khối; `face` là số chấm ở mặt trước. */
export function dieShapes(id: string, face = 5): Shape[] {
  const k = DICE[id] ?? DICE.dice_ivory!;
  // Chấm bám theo mặt trước nghiêng: u chạy ngang, v chạy dọc.
  const pips = (PIP_GRID[face] ?? PIP_GRID[5]!).map(([px, py]): Shape => {
    const u = 0.5 + px * 0.25;
    const v = 0.5 + py * 0.27;
    const r = face === 1 ? 8 : 4.4;
    return { d: el(12 + 41 * u, 28 + 20 * u + v * (44 + 2 * u), r, r * 1.14), f: k.pip, w: 1.6 };
  });
  return [
    { d: TOP, f: [k.top[0], k.top[1], 8, 48] },
    { d: SIDE, f: [k.side[0], k.side[1], 26, 94] },
    { d: FRONT, f: [k.front[0], k.front[1], 28, 94] },
    ...(k.under ?? []),
    { d: el(51, 27, 9, 5.5), f: k.pipTop, w: 1.6 },
    ...pips,
    ...[[62, 53], [71, 59], [81, 44]].map(([x, y]): Shape => ({ d: el(x!, y!, 3.8, 5), f: k.pipSide, w: 1.4 })),
    line('M17 31l17 8M19 27l24-13', '#fff', 2.4, 0.9),
    ...(k.over ?? []),
  ];
}

// ---------------------------------------------------------------- Pip (khung 120×140)

interface PipStyle {
  body: [string, string];
  wing: string;
  strap: string;
  eyeRing: string;
  iris: string;
  /** Sau lưng (áo choàng, khăn bay). */
  back?: Shape[];
  /** Trước ngực, dưới mắt. */
  chest?: Shape[];
  /** Mũ và phụ kiện trên đầu. */
  hat: Shape[];
  /** Kính, vật cầm tay. */
  front?: Shape[];
}

const cape = (top: string, bottom: string, edge: string): Shape[] => [
  { d: 'M30 70C14 88 6 116 10 132q12-6 20 2 12-10 22 0l8-40 8 40q10-10 22 0 8-8 20-2c4-16-4-44-20-62z', f: [top, bottom, 70, 134] },
  line('M14 128q9-4 16 2M106 128q-9-4-16 2', edge, 3),
];

const roundGlasses = (rim: string): Shape[] => [
  line(circle(45, 64, 17), rim, 3), line(circle(75, 64, 17), rim, 3), line('M59 60q1-3 2 0M28 62l-7-4M92 62l7-4', rim, 3),
];

const PIPS: Record<string, PipStyle> = {
  pip_explorer: {
    body: ['#c99a66', '#6a4026'], wing: '#7d4f30', strap: '#1f8f8a', eyeRing: '#e9a92c', iris: INK,
    hat: [
      { d: 'M32 44C32 22 44 12 60 12s28 10 28 32z', f: ['#fdfefe', '#8796a2', 12, 46] },
      { d: 'M18 46c10-8 74-8 84 0-6 8-78 8-84 0z', f: ['#eef3f6', '#97a6b2', 40, 54] },
      line('M33 37q27-7 54 0', '#a8620a', 5), { d: circle(60, 28, 7), f: '#ffc53d' }, { d: circle(60, 28, 2.5), f: '#1f8f8a', w: 1 },
      line('M42 26q4-8 12-10', '#fff', 3),
    ],
  },
  pip_sailor: {
    body: ['#d7a877', '#75482b'], wing: '#86573a', strap: '#1c4f9c', eyeRing: '#3d7fd0', iris: '#14305e',
    chest: [
      { d: 'M30 82q30 16 60 0l-6 20-24 12-24-12z', f: ['#f7fbff', '#c8d8ea', 82, 114] },
      line('M35 89q25 14 50 0M38 96q22 12 44 0', '#1c4f9c', 3),
      { d: 'M52 94l8 8 8-8 5 22-13-9-13 9z', f: '#d8343f' },
    ],
    hat: [
      { d: 'M30 40q-6-30 30-30t30 30z', f: ['#ffffff', '#cfdbe6', 10, 40] },
      { d: 'M30 34q30-10 60 0l1 10q-31-10-62 0z', f: '#1c4f9c' },
      { d: circle(60, 24, 7), f: '#ffd45a' }, line('M60 19v10M56 27q4 4 8 0', '#1c4f9c', 2),
      line('M88 40q14 6 10 22M92 40q16 2 18 16', '#1c4f9c', 3.4),
    ],
  },
  pip_alchemist: {
    body: ['#c58d5c', '#5f3822'], wing: '#6f4429', strap: '#8b46c9', eyeRing: '#ffb01f', iris: '#5a2704',
    back: cape('#8b46c9', '#3d1a66', '#ffd45a'),
    hat: [
      { d: 'M30 44Q46 34 54 4q14-6 34 2-14 4-12 14l14 24z', f: ['#ffc23c', '#a8560a', 2, 46] },
      { d: 'M14 46c14-11 78-11 92 0-10 10-82 10-92 0z', f: ['#ffd45a', '#b56a0c', 38, 56] },
      line('M31 38q29-8 58 0', '#6a2fa8', 5),
      { d: circle(48, 38, 8), f: '#d9f7ff' }, { d: circle(72, 38, 8), f: '#d9f7ff' }, line('M56 37h8', '#7a4a1f', 4),
      flat(star4(70, 18, 6), '#fff6c2'), flat(circle(88, 6, 4), '#ffd45a'),
    ],
    front: [
      { d: 'M92 88h10v10q10 8 6 20-11 10-22 0-4-12 6-20z', f: ['#e9fbff', '#bfe9f5', 88, 122] },
      flat('M87 108q10-6 20 0 1 8-10 11-11-3-10-11z', '#3fe0a0'), { d: 'M91 84h12v6H91z', f: '#9a6536' },
      flat(circle(97, 104, 2.5), '#eafff6'), flat(circle(101, 80, 3), '#8dffcf'), flat(circle(108, 72, 2), '#8dffcf'),
    ],
  },
  pip_scholar: {
    body: ['#cfa071', '#6d4328'], wing: '#7a4c30', strap: '#85121f', eyeRing: '#c98a1e', iris: INK,
    chest: [{ d: 'M44 88l16 8 16-8-4 12-12-4-12 4z', f: '#d8343f' }, { d: circle(60, 96, 4), f: '#ffd45a', w: 1.6 }],
    hat: [
      { d: 'M34 42q0-18 26-18t26 18z', f: ['#3a4a78', '#1b2444', 24, 42] },
      { d: 'M60 4l52 18-52 18L8 22z', f: ['#45589a', '#222c55', 4, 40] },
      { d: circle(60, 21, 5), f: '#ffd45a' }, line('M60 21q30 2 36 14v16', '#ffd45a', 3),
      { d: 'M92 50h9l3 16-7-4-8 4z', f: '#ffd45a', w: 2 },
    ],
    front: [
      ...roundGlasses('#a8620a'),
      { d: 'M6 98l20-6v28L6 126z', f: ['#1f8f8a', '#0f5a58', 92, 126] }, { d: 'M26 92l18 8v26l-18-6z', f: ['#27a89f', '#14706c', 92, 126] },
      line('M10 104l12-4M10 111l12-4M30 103l10 4M30 110l10 4', '#fff6e2', 2),
    ],
  },
  pip_frost: {
    body: ['#dbe9f5', '#6d8bac'], wing: '#7fa0c2', strap: '#2a6da8', eyeRing: '#5fc8f5', iris: '#0f3a63',
    back: cape('#8fdcff', '#1f5f9c', '#f4fdff'),
    chest: [
      { d: 'M30 82q30 18 60 0l-2 13q-28 17-56 0z', f: ['#6fd4f8', '#2a7fc0', 82, 106] },
      { d: 'M40 96l-6 24 13-4 3-16z', f: '#3f9bd6' },
    ],
    hat: [
      { d: 'M26 48Q22 14 60 12t34 36q-34-14-68 0z', f: ['#6fd4f8', '#2a6da8', 12, 48] },
      { d: 'M46 20L40-2l14 15 6-20 6 20 14-15-6 22q-14-6-28 0z', f: ['#ffffff', '#9fe4ff', -4, 22] },
      { d: 'M22 49q7-10 14-4 5-9 14-5 10-8 20 0 9-4 14 5 7-6 14 4-6 8-12 2-5 7-13 2-13 8-26 0-8 5-13-2-6 6-12-2z', f: ['#ffffff', '#d5ecfa', 38, 56] },
      { d: 'M60 26l6 8-6 8-6-8z', f: '#eafdff', w: 2 },
    ],
    front: [flat(star4(16, 66, 7), '#eafdff'), flat(star4(106, 92, 8), '#eafdff'), flat(star4(100, 34, 5), '#eafdff')],
  },
  pip_aviator: {
    body: ['#d19b62', '#6d3f22'], wing: '#7d4f30', strap: '#7a4a1f', eyeRing: '#c9924a', iris: INK,
    back: [{ d: 'M74 84q28-10 44 4-10-1-12 5 8 2 10 10-22-12-42-5z', f: ['#ef5560', '#a61828', 78, 104] }],
    chest: [{ d: 'M30 82q30 18 60 0l-3 12q-27 16-54 0z', f: ['#ef5560', '#a61828', 82, 104] }],
    hat: [
      { d: 'M24 58Q18 12 60 12t36 46l-11 14q0-26-6-30-19 6-38 0-6 4-6 30z', f: ['#a86a3a', '#5a3114', 12, 70] },
      line('M60 13v24M32 30q28-12 56 0', '#f0c690', 2),
      { d: circle(45, 34, 12), f: '#d9a441' }, { d: circle(75, 34, 12), f: '#d9a441' }, line('M57 34h6M33 34l-9 6M87 34l9 6', '#5a3114', 5),
      { d: circle(45, 34, 7.5), f: ['#d9fbff', '#3fb0e8', 26, 42], w: 2 }, { d: circle(75, 34, 7.5), f: ['#d9fbff', '#3fb0e8', 26, 42], w: 2 },
      line('M41 31l4-2M71 31l4-2', '#fff', 2.4),
    ],
  },
  pip_moon_knight: {
    body: ['#8f86c4', '#37305e'], wing: '#453c74', strap: '#c3cfd8', eyeRing: '#d5dde4', iris: '#3a1f7a',
    back: [...cape('#3b3a86', '#121235', '#c9d6ff'), flat(star4(20, 112, 5), '#fff3b0'), flat(star4(99, 104, 6), '#fff3b0'), flat(star4(92, 124, 4), '#fff3b0')],
    chest: [
      { d: 'M38 90q22 10 44 0l-3 24q-19 16-38 0z', f: ['#f4f8fb', '#8796a8', 90, 124] },
      { d: 'M65 97a10 10 0 1 0 3 15 8 8 0 1 1-3-15z', f: '#ffe07a', w: 1.6 },
    ],
    hat: [
      { d: 'M27 50Q26 12 60 12t33 38l-9-6q-24-9-48 0z', f: ['#5a62a8', '#1e2250', 12, 50] },
      { d: 'M72 2a17 17 0 1 0 10 27 13 13 0 1 1-10-27z', f: ['#fff6c2', '#ffc53d', 2, 32] },
      line('M30 44q30-11 60 0', '#d5dde4', 5), { d: 'M60 32l5 6-5 6-5-6z', f: '#7ef0ff', w: 1.8 },
      { d: 'M28 46L8 30l16 2-6-14 18 18zM92 46l20-16-16 2 6-14-18 18z', f: ['#eef3f6', '#8796a2', 18, 46], w: 2 },
    ],
    front: [flat(star4(14, 58, 6), '#fff3b0'), flat(star4(108, 70, 5), '#fff3b0')],
  },
  pip_emperor: {
    body: ['#d9ab72', '#704226'], wing: '#85532f', strap: '#ffc53d', eyeRing: '#ffd45a', iris: '#7a0f1f',
    back: cape('#e0303f', '#6a0a16', '#ffd45a'),
    chest: [
      { d: 'M27 80q33 22 66 0l4 11q-37 27-74 0z', f: ['#ffffff', '#e9e2d4', 80, 108] },
      flat(`${circle(36, 91, 2)}${circle(48, 99, 2)}${circle(72, 99, 2)}${circle(84, 91, 2)}`, INK),
      { d: 'M60 96l8 9-8 10-8-10z', f: ['#ff8f95', '#b3122c', 96, 115] },
    ],
    hat: [
      { d: 'M30 44L24 10l18 14L60-2l18 26 18-14-6 34q-30-10-60 0z', f: ['#fff1a0', '#d99010', 0, 44] },
      { d: 'M29 36q31-10 62 0l-1 10q-30-9-60 0z', f: ['#ffe07a', '#c8810c', 30, 46] },
      { d: circle(24, 10, 4), f: '#d8343f', w: 1.8 }, { d: circle(96, 10, 4), f: '#d8343f', w: 1.8 }, { d: circle(60, -2, 4.5), f: '#4ac6f5', w: 1.8 },
      { d: 'M60 19l6 8-6 8-6-8z', f: '#d8343f', w: 1.8 }, { d: circle(42, 38, 3), f: '#4ac6f5', w: 1.4 }, { d: circle(78, 38, 3), f: '#4ac6f5', w: 1.4 },
    ],
    // Quyền trượng đầu xúc xắc.
    front: [
      line('M104 130L100 78', INK, 7), line('M104 130L100 78', '#ffd45a', 3.6),
      { d: 'M90 62l11-5 12 6v14l-11 6-12-7z', f: ['#fff6e2', '#e2c48e', 58, 82] },
      flat(`${circle(96, 70, 2.2)}${circle(101, 60.5, 2)}${circle(108, 72, 2)}`, '#d8343f'),
    ],
  },
};

export function pipShapes(id: string, raised = false): Shape[] {
  const k = PIPS[id] ?? PIPS.pip_explorer!;
  const wings = raised
    ? 'M26 76C8 66 4 40 14 22c4 10 8 13 12 14 6 10 10 22 10 34zM94 76c18-10 22-36 12-54-4 10-8 13-12 14-6 10-10 22-10 34z'
    : 'M25 70c-12 14-13 36-4 48 2-7 5-9 8-9 5-10 5-26 2-40zM95 70c12 14 13 36 4 48-2-7-5-9-8-9-5-10-5-26-2-40z';
  return [
    flat(el(60, 134, 36, 5), 'rgb(20 10 5)', 0.3),
    ...(k.back ?? []),
    { d: 'M44 124l-7 9h8l3-4 2 4h7l-5-10zM76 124l7 9h-8l-3-4-2 4h-7l5-10z', f: '#f0a030' },
    { d: 'M60 32C33 32 22 55 22 82c0 30 16 46 38 46s38-16 38-46c0-27-11-50-38-50z', f: [k.body[0], k.body[1], 40, 128] },
    { d: el(60, 101, 23, 24), f: ['#fff6e2', '#e2c48e', 78, 124] },
    line('M50 95q4 5 8 0M64 95q4 5 8 0M57 107q4 5 8 0', '#b58a55', 2),
    { d: wings, f: k.wing },
    line('M32 78Q58 100 84 108', k.strap, 6),
    { d: circle(84, 109, 9), f: ['#fdfefe', '#8796a2', 100, 118] }, line('M84 104v5l4 2', INK, 2),
    ...(k.chest ?? []),
    { d: circle(45, 64, 16), f: k.eyeRing }, { d: circle(75, 64, 16), f: k.eyeRing },
    { d: circle(45, 64, 11.5), f: '#fffaf0' }, { d: circle(75, 64, 11.5), f: '#fffaf0' },
    flat(circle(47, 65, 6.5), k.iris), flat(circle(73, 65, 6.5), k.iris),
    flat(circle(45, 62, 2.4), '#fff'), flat(circle(71, 62, 2.4), '#fff'),
    { d: 'M60 71l-7 7 7 10 7-10z', f: '#ffc53d' },
    ...k.hat,
    ...(k.front ?? []),
  ];
}

// ---------------------------------------------------------------- Bàn Cờ

export type Motif = 'facet' | 'slate' | 'leaf' | 'gear' | 'astral';

export interface BoardStyle {
  /** Ghi đè màu đá của chặng; rỗng = giữ màu theo chặng. */
  theme: Partial<StageTheme>;
  /** Viền kim loại: sáng, tối, đinh tán. */
  metal: [string, string, string];
  motif: Motif;
}

// Lòng ô luôn trầm để 5 màu bậc hiếm nổi rõ.
const BOARDS: Record<string, BoardStyle> = {
  board_sandstone: { theme: {}, metal: ['#f2f6f8', '#8b97a2', '#c6d0d8'], motif: 'facet' },
  board_slate: { theme: { stone: '#8fa3b8', stoneDeep: '#52657c', slot: '#47627c', slotDeep: '#1f3245' }, metal: ['#ffffff', '#6f93b8', '#d6e8f8'], motif: 'slate' },
  board_jade: { theme: { stone: '#a9d8b4', stoneDeep: '#4f8f68', slot: '#3f7a5c', slotDeep: '#1c4533' }, metal: ['#fff3b8', '#b8862a', '#f0d070'], motif: 'leaf' },
  board_amber_hall: { theme: { stone: '#e8b876', stoneDeep: '#a5662c', slot: '#7a4c34', slotDeep: '#3f2418' }, metal: ['#ffd79a', '#8a4e1e', '#e09a52'], motif: 'gear' },
  board_astral: { theme: { stone: '#4a4f86', stoneDeep: '#242750', slot: '#262a5c', slotDeep: '#0c0e2a' }, metal: ['#e9e4ff', '#6a5cb0', '#b9aaf5'], motif: 'astral' },
};

export const boardStyle = (id: string): BoardStyle => BOARDS[id] ?? BOARDS.board_sandstone!;

/** Hoạ tiết trong lòng ô; toạ độ đơn vị ô, gốc ở tâm ô. */
export function paintMotif(c: Ctx, motif: Motif, seed: number): void {
  c.lineCap = 'round';
  if (motif === 'facet') {
    c.beginPath();
    c.moveTo(0, -0.29);
    c.lineTo(0.29, 0);
    c.lineTo(0, 0.31);
    c.lineTo(-0.29, 0);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,0.08)';
    c.fill();
  } else if (motif === 'slate') {
    c.strokeStyle = 'rgba(190,220,250,0.26)';
    c.lineWidth = 0.022;
    c.beginPath();
    for (const y of [-0.22, 0.06, 0.3]) {
      c.moveTo(-0.34, y);
      c.lineTo(-0.06, y - 0.08 - (seed % 3) * 0.02);
      c.lineTo(0.34, y - 0.02);
    }
    c.stroke();
  } else if (motif === 'leaf') {
    c.fillStyle = 'rgba(190,255,200,0.17)';
    for (const a of [0.6, 2.7, 4.6]) {
      c.save();
      c.rotate(a + seed);
      c.beginPath();
      c.ellipse(0.18, 0, 0.18, 0.08, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  } else if (motif === 'gear') {
    c.strokeStyle = 'rgba(255,200,120,0.26)';
    c.lineWidth = 0.04;
    c.beginPath();
    c.arc(0, 0, 0.23, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.moveTo(Math.cos(a) * 0.23, Math.sin(a) * 0.23);
      c.lineTo(Math.cos(a) * 0.33, Math.sin(a) * 0.33);
    }
    c.stroke();
  } else {
    c.strokeStyle = 'rgba(180,170,255,0.3)';
    c.lineWidth = 0.014;
    c.beginPath();
    c.arc(0, 0, 0.3, 0, Math.PI * 2);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = seed * 2.4 + i * 1.7;
      const d = 0.1 + ((seed + i) % 3) * 0.09;
      c.fillStyle = i ? 'rgba(255,255,255,0.75)' : '#ffe9a0';
      c.fill(new Path2D(star4(Math.cos(a) * d, Math.sin(a) * d, i ? 0.045 : 0.085)));
    }
  }
}

// ---------------------------------------------------------------- Hiệu Ứng

export type ParticleShape = 'square' | 'spark' | 'snow' | 'petal' | 'comet' | 'star';

export interface FxStyle {
  /** null = giữ màu theo từng quân. */
  color: string | null;
  accent: string;
  shape: ParticleShape;
}

const FX: Record<string, FxStyle> = {
  fx_classic: { color: null, accent: '#5cf0dc', shape: 'square' },
  fx_spark: { color: '#ffab3d', accent: '#ffe08a', shape: 'spark' },
  fx_snowflake: { color: '#bdeeff', accent: '#ffffff', shape: 'snow' },
  fx_petal: { color: '#ff8fa8', accent: '#ffd0a0', shape: 'petal' },
  fx_comet: { color: '#7f9bff', accent: '#dfe6ff', shape: 'comet' },
  fx_stardust: { color: '#ffd84a', accent: '#d8a8ff', shape: 'star' },
};

export const fxStyle = (id: string): FxStyle => FX[id] ?? FX.fx_classic!;

/** Vẽ một hạt kích thước `size` tại (x, y), quay theo `angle`. */
export function paintParticle(c: Ctx, shape: ParticleShape, x: number, y: number, size: number, color: string, angle = 0): void {
  c.fillStyle = color;
  c.strokeStyle = color;
  if (shape === 'square') {
    c.fillRect(x - size / 2, y - size / 2, size, size);
    return;
  }
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  c.lineCap = 'round';
  c.beginPath();
  if (shape === 'spark') {
    c.moveTo(-1.6, 0);
    c.lineTo(0, -0.45);
    c.lineTo(1.6, 0);
    c.lineTo(0, 0.45);
    c.fill();
  } else if (shape === 'snow') {
    for (let i = 0; i < 6; i++) {
      c.moveTo(0, 0);
      c.lineTo(Math.cos((i * Math.PI) / 3) * 1.3, Math.sin((i * Math.PI) / 3) * 1.3);
    }
    c.lineWidth = 0.34;
    c.stroke();
  } else if (shape === 'petal') {
    c.ellipse(0, 0, 1.4, 0.7, 0, 0, Math.PI * 2);
    c.fill();
  } else if (shape === 'comet') {
    c.arc(0, 0, 0.8, -Math.PI / 2, Math.PI / 2);
    c.lineTo(-2.8, 0);
    c.fill();
  } else {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? 0.55 : 1.35;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
  }
  c.restore();
}
