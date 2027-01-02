// Nguồn hình cho Skin Xúc Xắc, Bàn Cờ, Hiệu Ứng (Pip ở pipArt.ts, Thần Thoại ở unitArt.ts).
// Xúc Xắc mô tả bằng path SVG: SVG vẽ bằng <Shapes/>, canvas vẽ bằng paintShapes() nên luôn giống nhau.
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

export interface DieStyle {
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
  dice_emerald: {
    top: ['#c8ffe0', '#2fbf7a'], front: ['#4fd694', '#0f6e48'], side: ['#1f9a66', '#06402c'], pipTop: '#fff6c8', pip: '#fff6c8', pipSide: '#ffe07a',
    under: [line('M12 28l20 30-20 14M32 58l21 36M32 58l21-10', '#b9ffd8', 1.4, 0.8), flat('M53 48l20 12 17-34zM53 48l10 30-10 16z', '#7dffc0', 0.25)],
    over: [
      line(OUTLINE, '#e8b84a', 2.2),
      // Dây leo và hai chiếc lá cổ trên đỉnh.
      line('M26 22Q30 2 50 6t26 14', '#2f7a3a', 3),
      { d: 'M36 8Q24 -8 12 0q6 14 24 8z', f: ['#c6f27a', '#3f9a3c', -8, 14], w: 1.8 },
      { d: 'M58 7Q70 -10 84 -3q-4 16-26 10z', f: ['#c6f27a', '#3f9a3c', -10, 14], w: 1.8 },
      { d: 'M50 -2l7 8-7 9-7-9z', f: ['#eafff4', '#1fbf7a', -2, 15], w: 1.8 },
    ],
  },
  dice_magma: {
    top: ['#5a3a42', '#2a161e'], front: ['#4a2430', '#1c0a12'], side: ['#35141e', '#120509'], pipTop: '#ffd23f', pip: '#ffb02e', pipSide: '#ff7a1a',
    under: [line('M12 44l14 10-6 14 16 12M53 66l12-6 2 16 14-12M26 24l16 6 10-10 14 10', '#ff6a1f', 3.4), line('M12 44l14 10-6 14 16 12M53 66l12-6 2 16 14-12M26 24l16 6 10-10 14 10', '#ffe27a', 1.1)],
    over: [
      // Lưỡi lửa bùng khỏi ba đỉnh.
      { d: 'M14 28Q0 14 10 -2Q12 10 20 12Q18 2 28 -6Q28 10 34 18z', f: ['#ffe36b', '#ff5a14', -6, 28], w: 2 },
      { d: 'M66 18Q72 8 68 -6Q82 2 82 14Q90 10 96 2Q102 18 90 27z', f: ['#ffe36b', '#ff5a14', -6, 28], w: 2 },
      { d: 'M40 10Q38 0 50 -8Q48 2 60 10L50 14z', f: ['#fff3a8', '#ff8a1f', -8, 14], w: 1.6 },
      flat(circle(96, 44, 3), '#ffb02e'), flat(circle(5, 58, 2.4), '#ff7a1a'),
    ],
  },
  dice_galaxy: {
    top: ['#b48cff', '#4a2a9e'], front: ['#6a3fc8', '#1c0f55'], side: ['#3b2488', '#0b0630'], pipTop: '#ffffff', pip: '#eaf6ff', pipSide: '#8ff0ff',
    under: [flat('M12 56q16-18 30 0t11 30L40 86Q26 58 12 66z', '#ff7ad9', 0.3), flat(`${circle(20, 40, 1.2)}${circle(44, 78, 1.4)}${circle(62, 62, 1.1)}${circle(78, 70, 1.5)}${circle(84, 40, 1)}${circle(36, 20, 1.1)}`, '#ffffff')],
    over: [
      // Vành đai hành tinh ôm quanh khối.
      line('M8 64C-8 78 22 82 56 70S110 38 92 30', '#ffd76a', 4.2), line('M8 64C-8 78 22 82 56 70S110 38 92 30', '#fff6d0', 1.4),
      { d: circle(92, 30, 6.5), f: ['#bff6ff', '#3a8ae0', 24, 37], w: 2 },
      flat(star4(12, 12, 9), '#ffffff'), flat(star4(90, 2, 6), '#e0c8ff'),
    ],
  },
  dice_marble: {
    top: ['#ffffff', '#e6ecf6'], front: ['#f6f7fb', '#b9c4da'], side: ['#d5ddee', '#7c89aa'], pipTop: '#2f4a7c', pip: '#2f4a7c', pipSide: '#ffe9a0',
    under: [
      // Vân mây xám xanh chạy qua cẩm thạch.
      line('M12 44q10-6 16 4t14 2 11 12M18 74q8-10 18-4t17 12M56 58q10 6 18-4t16-4', '#8c9ac0', 2.2, 0.75),
      flat(`${el(30, 64, 13, 7)}${el(72, 66, 10, 6)}${el(48, 22, 12, 5)}`, '#ffffff', 0.75),
    ],
    over: [line(OUTLINE, '#d9b45c', 2), flat(star4(20, 20, 7), '#fff3c0'), flat(star4(86, 80, 8), '#ffffff')],
  },
  dice_phoenix: {
    top: ['#fff0b0', '#ffae2a'], front: ['#ffc54a', '#b8420a'], side: ['#e2661a', '#6e1a06'], pipTop: '#fff8e0', pip: '#fff8e0', pipSide: '#ffe27a',
    under: [line('M14 66q14-4 22-20-2 16 12 22M58 80q2-18 28-34-8 14-2 22', '#ffe48a', 2.4, 0.85), flat(`${circle(28, 52, 9)}${circle(72, 58, 8)}`, '#ffd24a', 0.35)],
    over: [
      // Đôi cánh phượng và mào lửa.
      { d: 'M14 30Q-6 24 -8 6Q4 14 10 10Q8 20 20 20Q18 26 30 30z', f: ['#fff3a0', '#ff6a1a', 4, 32], w: 2 },
      { d: 'M88 30Q106 20 108 2Q96 10 90 6Q92 18 80 18Q82 24 70 28z', f: ['#fff3a0', '#ff6a1a', 0, 30], w: 2 },
      { d: 'M50 10Q40 0 48 -10Q50 -2 58 -8Q62 2 54 11z', f: ['#fff3a0', '#ff7a1a', -10, 11], w: 1.8 },
    ],
  },
  dice_sakura: {
    top: ['#ffffff', '#ffd3e0'], front: ['#ffe6ee', '#f3a0bc'], side: ['#f58fb0', '#b83c6c'], pipTop: '#d6336a', pip: '#d6336a', pipSide: '#fff4f8',
    under: [line('M12 30l41 20v44', '#fff', 2.4, 0.8), line('M18 72q10-14 6-30M21 60l10-4M22 50l-7-6', '#8a4a5a', 2, 0.65), flat(`${circle(31, 55, 3)}${circle(15, 43, 2.6)}${circle(24, 66, 2.4)}`, '#ff86ac', 0.75)],
    over: [
      // Cành hoa lớn nở ở góc.
      line('M64 24Q82 14 86 -4', '#7a3f4a', 3),
      ...[[78, 10, 11], [93, 25, 7.5], [62, 3, 7]].flatMap(([cx, cy, r]): Shape[] => [
        ...[0, 1, 2, 3, 4].map((i): Shape => ({ d: el(cx! + Math.cos((i * Math.PI * 2) / 5) * r! * 0.62, cy! + Math.sin((i * Math.PI * 2) / 5) * r! * 0.62, r! * 0.52, r! * 0.52), f: '#ffb3cc', w: 1.4 })),
        { d: circle(cx!, cy!, r! * 0.34), f: '#ffd45a', w: 1 },
      ]),
      { d: 'M4 84q8-6 12 0q-4 9-12 0z', f: '#ff9dbd', w: 1.2 },
    ],
  },
  // Skin sự kiện: ngọc lục bảo viền vàng, cỏ bốn lá may mắn trên đỉnh.
  dice_clover: {
    top: ['#eaffd0', '#7cd45a'], front: ['#a6e66a', '#2f8a3c'], side: ['#4fae48', '#14552c'], pipTop: '#fff8d8', pip: '#fff8d8', pipSide: '#ffe27a',
    under: [line('M16 35l33 16v36L16 69z', '#ffe27a', 2), flat(`${circle(28, 56, 7)}${circle(40, 70, 5)}`, '#d8ff9a', 0.35)],
    over: [
      line(OUTLINE, '#ffd45a', 1.8),
      line('M52 14q-2 8-10 12', '#2f7a3a', 3),
      ...[[44, -4], [58, -4], [44, 9], [58, 9]].map(([x, y]): Shape => ({ d: circle(x!, y!, 7.5), f: ['#c6f27a', '#2fae52', -12, 18], w: 1.8 })),
      { d: circle(51, 2.5, 3.6), f: '#ffd45a', w: 1.2 },
      flat(star4(14, 12, 7), '#fff6b0'), flat(star4(90, 78, 8), '#ffffff'),
    ],
  },
};

const PIP_GRID: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Màu và hoạ tiết của một skin, cho nét vẽ Xúc Xắc cỡ lớn. */
export function dieStyle(id: string): DieStyle {
  return DICE[id] ?? DICE.dice_ivory!;
}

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
    flat(el(53, 95, 36, 5), '#261830', 0.34),
    { d: TOP, f: [k.top[0], k.top[1], 8, 48] },
    { d: SIDE, f: [k.side[0], k.side[1], 26, 94] },
    { d: FRONT, f: [k.front[0], k.front[1], 28, 94] },
    ...(k.under ?? []),
    { d: el(51, 27, 9, 5.5), f: k.pipTop, w: 1.6 },
    ...pips,
    ...[[62, 53], [71, 59], [81, 44]].map(([x, y]): Shape => ({ d: el(x!, y!, 3.8, 5), f: k.pipSide, w: 1.4 })),
    line('M17 31l17 8M19 27l24-13', '#fff', 2.4, 0.9),
    // Viền sáng cạnh trên-trái.
    line('M14 30v40M14 27l36-17', '#fffbe8', 1.6, 0.6),
    ...(k.over ?? []),
  ];
}

// ---------------------------------------------------------------- Bàn Cờ

export type Motif = 'facet' | 'slate' | 'leaf' | 'gear' | 'astral' | 'marble' | 'steam' | 'sakura' | 'sun';

export interface BoardStyle {
  /** Ghi đè màu đá của chặng; rỗng = giữ màu theo chặng. */
  theme: Partial<StageTheme>;
  /** Viền kim loại: sáng, tối, đinh tán. */
  metal: [string, string, string];
  motif: Motif;
}

// Lòng ô luôn trầm để 5 màu bậc hiếm nổi rõ.
const BOARDS: Record<string, BoardStyle> = {
  board_sandstone: { theme: { stone: '#dcedec', stoneDeep: '#86aab4', slot: '#278489', slotDeep: '#0c3a48' }, metal: ['#fff1c4', '#a9853a', '#e5be63'], motif: 'facet' },
  board_slate: { theme: { stone: '#8fa3b8', stoneDeep: '#52657c', slot: '#47627c', slotDeep: '#1f3245' }, metal: ['#ffffff', '#6f93b8', '#d6e8f8'], motif: 'slate' },
  board_jade: { theme: { stone: '#a9d8b4', stoneDeep: '#4f8f68', slot: '#3f7a5c', slotDeep: '#1c4533' }, metal: ['#fff3b8', '#b8862a', '#f0d070'], motif: 'leaf' },
  board_amber_hall: { theme: { stone: '#e8b876', stoneDeep: '#a5662c', slot: '#7a4c34', slotDeep: '#3f2418' }, metal: ['#ffd79a', '#8a4e1e', '#e09a52'], motif: 'gear' },
  board_astral: { theme: { stone: '#4a4f86', stoneDeep: '#242750', slot: '#262a5c', slotDeep: '#0c0e2a' }, metal: ['#e9e4ff', '#6a5cb0', '#b9aaf5'], motif: 'astral' },
  board_marble: { theme: { stone: '#f4f1ee', stoneDeep: '#b9b2c0', slot: '#6d7290', slotDeep: '#33364e' }, metal: ['#fff6c8', '#b98a24', '#ffd45a'], motif: 'marble' },
  board_steam: { theme: { stone: '#b08a6a', stoneDeep: '#5e4232', slot: '#4f625e', slotDeep: '#1e2c2a' }, metal: ['#e8b070', '#6a3a1c', '#c8813f'], motif: 'steam' },
  board_sakura: { theme: { stone: '#ffd9e4', stoneDeep: '#d5829e', slot: '#8a5a86', slotDeep: '#45294a' }, metal: ['#ffe6ee', '#b85a7a', '#ff9dbd'], motif: 'sakura' },
  board_sun_temple: { theme: { stone: '#f6d999', stoneDeep: '#c58a34', slot: '#2f7478', slotDeep: '#103c46' }, metal: ['#fff6c0', '#b5761a', '#ffd45a'], motif: 'sun' },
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
  } else if (motif === 'marble') {
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 0.018;
    c.beginPath();
    const k = (seed % 5) * 0.06;
    c.moveTo(-0.4, -0.25 + k);
    c.bezierCurveTo(-0.1, -0.05, -0.05, -0.3 + k, 0.4, 0.2 - k);
    c.moveTo(-0.08, -0.1 + k * 0.5);
    c.quadraticCurveTo(0.02, 0.2, -0.16, 0.4);
    c.stroke();
    c.strokeStyle = 'rgba(255,212,90,0.4)';
    c.strokeRect(-0.24, -0.24, 0.48, 0.48);
  } else if (motif === 'steam') {
    c.strokeStyle = 'rgba(230,160,90,0.38)';
    c.lineWidth = 0.075;
    c.beginPath();
    c.moveTo(-0.42, 0.14);
    c.lineTo(-0.05, 0.14);
    c.arcTo(0.14, 0.14, 0.14, 0.42, 0.14);
    c.lineTo(0.14, 0.42);
    c.stroke();
    c.fillStyle = 'rgba(235,245,245,0.22)';
    for (const [x, y, r] of [[0.14, -0.06, 0.09], [0.22, -0.18, 0.12], [0.08, -0.25, 0.08]]) {
      c.beginPath();
      c.arc(x!, y!, r!, 0, Math.PI * 2);
      c.fill();
    }
  } else if (motif === 'sun') {
    c.strokeStyle = 'rgba(255,214,110,0.55)';
    c.lineWidth = 0.028;
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      c.moveTo(Math.cos(a) * 0.16, Math.sin(a) * 0.16);
      c.lineTo(Math.cos(a) * (i % 2 ? 0.25 : 0.33), Math.sin(a) * (i % 2 ? 0.25 : 0.33));
    }
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 0.1, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,225,130,0.7)';
    c.fill();
  } else if (motif === 'sakura') {
    blossom(c, ((seed % 3) - 1) * 0.12, 0.06, 0.17, 'rgba(255,170,200,0.5)', seed);
    blossom(c, 0.24, -0.2, 0.08, 'rgba(255,215,230,0.6)', seed * 2);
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

function blossom(c: Ctx, x: number, y: number, r: number, color: string, rot = 0): void {
  c.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    c.beginPath();
    c.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.55, r * 0.4, a, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ffd45a';
  c.beginPath();
  c.arc(x, y, r * 0.24, 0, Math.PI * 2);
  c.fill();
}

/** Phụ kiện 4 góc khung bàn: mỗi bàn một dáng riêng nhô ra ngoài viền. */
export function paintBoardTrim(c: Ctx, motif: Motif, x: number, y: number, w: number, h: number): void {
  if (motif === 'facet') return;
  for (const [cx, cy, dx, dy] of [[x, y, -1, -1], [x + w, y, 1, -1], [x, y + h, -1, 1], [x + w, y + h, 1, 1]] as const) {
    c.save();
    c.translate(cx - dx * 0.14, cy - dy * 0.14);
    c.scale(dx * 0.01, dy * 0.01);
    c.lineJoin = 'round';
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    const solid = (d: string, fill: string) => {
      const path = new Path2D(d);
      c.fillStyle = fill;
      c.fill(path);
      c.stroke(path);
    };
    const round = (px: number, py: number, r: number, fill: string) => solid(circle(px, py, r), fill);
    if (motif === 'slate') {
      solid('M-6 22L-10-6L22-10L14 4L6 2L4 14Z', '#b8d2ec');
      round(4, 4, 6, '#eef8ff');
    } else if (motif === 'leaf') {
      solid('M2 2Q36-4 32 20Q10 24 2 2Z', '#6fd07c');
      solid('M2 2Q-4 36 20 32Q24 10 2 2Z', '#4fae62');
      round(4, 4, 9, '#b9f5c8');
    } else if (motif === 'gear') {
      solid('M-18 0L-9-4L-12-14L0-11L4-20L12-11L22-13L18-3L26 4L15 7L16 18L6 13L0 22L-5 12L-16 13L-11 5Z', '#e09a42');
      round(2, 2, 7, '#ffe0a0');
    } else if (motif === 'astral') {
      solid(star4(6, 6, 28), '#cbb8ff');
      round(6, 6, 7, '#ffe9a0');
    } else if (motif === 'marble') {
      // Đầu cột cẩm thạch.
      solid('M-14-14H20V-6H12V14H-6V-6H-14Z', '#fbf8f4');
      solid('M-10 16H18V24H-10Z', '#ffd45a');
    } else if (motif === 'sun') {
      solid(star4(2, 2, 30), '#ffc93c');
      round(2, 2, 11, '#fff0a8');
      round(2, 2, 4, '#1f8f9a');
    } else if (motif === 'steam') {
      solid('M-4-24H12V6H-4Z', '#c8813f');
      solid('M-8-28H16V-18H-8Z', '#e8b070');
      round(4, 6, 13, '#8a5a3a');
      round(4, 6, 5, '#fff0c0');
    } else {
      for (const [px, py, r] of [[0, 2, 12], [22, -4, 8], [-2, 24, 7]] as const) {
        for (let i = 0; i < 5; i++) round(px + Math.cos((i * Math.PI * 2) / 5) * r * 0.65, py + Math.sin((i * Math.PI * 2) / 5) * r * 0.65, r * 0.55, '#ffb3cc');
        round(px, py, r * 0.35, '#ffd45a');
      }
    }
    c.restore();
  }
}

// ---------------------------------------------------------------- Hiệu Ứng

export type ParticleShape = 'square' | 'spark' | 'snow' | 'petal' | 'comet' | 'star' | 'maple' | 'bolt' | 'ripple' | 'burst' | 'clover';

/** Hạt này quay theo hướng bay (không tự xoay). */
export const DIRECTED: readonly ParticleShape[] = ['comet', 'spark', 'bolt'];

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
  fx_maple: { color: '#ff6a2a', accent: '#ffc23f', shape: 'maple' },
  fx_arcane: { color: '#b06bff', accent: '#f0d4ff', shape: 'bolt' },
  fx_ripple: { color: '#35d6e8', accent: '#d8fbff', shape: 'ripple' },
  fx_firework: { color: '#ffd23f', accent: '#ff6a8a', shape: 'burst' },
  fx_clover: { color: '#5fe07a', accent: '#ffe27a', shape: 'clover' },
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
  if (shape === 'clover') {
    // Cỏ bốn lá: 4 lá hình tim quanh một nhụy.
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const leaf = new Path2D(`M0 0C${-size} ${-size * 0.5} ${-size * 0.6} ${-size * 1.5} 0 ${-size * 0.95}C${size * 0.6} ${-size * 1.5} ${size} ${-size * 0.5} 0 0Z`);
    for (let i = 0; i < 4; i++) {
      c.fill(leaf);
      c.rotate(Math.PI / 2);
    }
    c.restore();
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
  } else if (shape === 'maple') {
    const leaf = [0, -1.7, 0.35, -0.8, 1.15, -1, 0.9, -0.15, 1.7, 0.1, 0.8, 0.6, 1, 1.2, 0.15, 0.85, 0.12, 1.7, -0.12, 1.7, -0.15, 0.85, -1, 1.2, -0.8, 0.6, -1.7, 0.1, -0.9, -0.15, -1.15, -1, -0.35, -0.8];
    for (let i = 0; i < leaf.length; i += 2) c.lineTo(leaf[i]!, leaf[i + 1]!);
    c.fill();
  } else if (shape === 'bolt') {
    c.moveTo(-1.9, -0.1);
    c.lineTo(-0.5, -0.65);
    c.lineTo(0.2, 0.25);
    c.lineTo(1.9, -0.25);
    c.lineWidth = 0.44;
    c.lineJoin = 'miter';
    c.stroke();
  } else if (shape === 'ripple') {
    c.lineWidth = 0.28;
    c.arc(0, 0, 1.25, 0, Math.PI * 2);
    c.moveTo(0.55, 0);
    c.arc(0, 0, 0.55, 0, Math.PI * 2);
    c.stroke();
  } else if (shape === 'burst') {
    c.lineWidth = 0.26;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      c.moveTo(Math.cos(a) * 0.6, Math.sin(a) * 0.6);
      c.lineTo(Math.cos(a) * 1.6, Math.sin(a) * 1.6);
    }
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 0.36, 0, Math.PI * 2);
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
