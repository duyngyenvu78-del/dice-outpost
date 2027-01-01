// Quái & Boss: đồ chơi hắc ám dễ thương — màu trong, mắt sáng, không kinh dị.
// 5 hình mẫu: Slime Đá Than · Bọ Dây Cót · Golem Chậu Giáp · Hộ Vệ Sừng Đồng · Đại Tướng Vực Sâu.
import {
  GROUND, LINE_COOL, REST, blush, curve, dot, drawContactShadow, drawGlossyEyes, drawRoundedPoly, halo, ink, limb, mouth, orb, pill,
  starShape, twinkle, type Mood, type Pose,
} from './chibi.ts';
import { drawDie } from './icons.ts';
import type { Ctx } from './draw.ts';

type Art = (c: Ctx, p: Pose) => void;

const eyesOf = (c: Ctx, p: Pose, x: number, y: number, gap: number, r: number, iris: string, sclera = '#fff4a8', mood: Mood = 'fierce', lid = '#4a3a66') =>
  drawGlossyEyes(c, x, y, gap, r, { iris, sclera, mood, blink: p.blink, ink: LINE_COOL, lid });

const feet = (c: Ctx, p: Pose, gap: number, color: string, rx = 9) => {
  for (const side of [-1, 1]) orb(c, side * gap, 31.5 - Math.max(0, p.step * side) * 4, rx, 5.5, color, { ink: LINE_COOL });
};

/** Giáp vai đinh tán. */
function pauldrons(c: Ctx, x: number, y: number, color: string, trim: string, p: Pose): void {
  for (const side of [-1, 1]) {
    const dy = y - p.step * side * 1.6;
    curve(c, `M${side * (x - 13)} ${dy + 7}Q${side * (x - 12)} ${dy - 14} ${side * (x + 6)} ${dy - 10}Q${side * (x + 18)} ${dy - 4} ${side * (x + 13)} ${dy + 11}Q${side * x} ${dy + 3} ${side * (x - 13)} ${dy + 7}Z`, [side < 0 ? -x - 18 : x - 13, dy - 14, 31, 25], color, { ink: LINE_COOL });
    drawRoundedPoly(c, [side * x, dy - 10, side * (x + 7), dy - 22, side * (x + 10), dy - 7], 1.5, trim, { line: 1.8, ink: LINE_COOL });
    dot(c, side * (x + 3), dy + 1, 2.4, trim);
  }
}

/** Vương miện phát sáng của Boss. */
function crown(c: Ctx, y: number, gem: string, p: Pose): void {
  halo(c, 0, y - 8, 27, gem, 0.65 + p.breath * 0.2);
  drawRoundedPoly(c, [-18, y + 2, -22, y - 17, -9, y - 9, 0, y - 22, 9, y - 9, 22, y - 17, 18, y + 2], 2, '#ffc93c');
  orb(c, 0, y - 5, 4.2, 4.2, gem, { line: 1.4 });
  for (const side of [-1, 1]) dot(c, side * 11, y - 3, 2, gem);
}

function gearKey(c: Ctx, x: number, y: number, angle: number): void {
  c.save();
  c.translate(x, y);
  limb(c, 0, 0, 0, -11, 4.5, '#c9953a');
  c.translate(0, -17);
  c.scale(Math.max(0.25, Math.abs(Math.cos(angle))), 1);
  for (const side of [-1, 1]) orb(c, side * 8, 0, 8, 7, '#ffc93c');
  for (const side of [-1, 1]) dot(c, side * 8, 0, 2.8, '#8a5a14');
  c.restore();
}

const ART: Record<string, Art> = {
  // ---- Slime Đá Than: giọt than tím, cục than hồng đội đầu.
  sand_crawler(c, p) {
    const s = p.breath * 2.5;
    curve(c, `M-34 ${24}Q-36 ${-12 - s} -10 ${-18 - s}Q-4 ${-26 - s} 4 ${-19 - s}Q33 ${-15 - s} 35 22Q38 36 20 34Q10 38 0 34Q-12 38 -22 34Q-36 36 -34 24Z`, [-36, -26 - s, 72, 62 + s], '#6a5a92', { ink: LINE_COOL });
    drawRoundedPoly(c, [-9, -16 - s, -11, -29 - s, -1, -36 - s, 11, -30 - s, 9, -17 - s], 4, '#3d3550', { ink: LINE_COOL });
    halo(c, 0, -27 - s, 17, '#ff9a2a', 0.8);
    ink(c, `M-6 ${-22 - s}L0 ${-28 - s}L4 ${-22 - s}M0 ${-28 - s}L1 ${-33 - s}`, '#ffb13a', 2.8);
    eyesOf(c, p, 0, 5 - s * 0.5, 11, 8, '#e4481f', '#fff4a8', 'bright');
    mouth(c, 0, 18, 'fang', LINE_COOL);
    blush(c, 0, 17, 20, 4);
    orb(c, -20, -4 - s, 6, 3.4, '#a99ad0', { line: 0, flat: true }, -0.8);
    orb(c, 24, 24, 3.4, 3.4, '#8e7cc0', { line: 1.2 });
  },
  // ---- Bọ Dây Cót Tốc: vỏ đỏ bóng, chìa vặn quay sau lưng, vệt gió.
  dune_hopper(c, p) {
    ink(c, 'M31 -2h19M34 11h18M30 23h15', '#ffffff', 3.4);
    gearKey(c, 10, -15, p.time * 5);
    for (const side of [-1, 1]) for (const [dx, phase] of [[14, 1], [24, -1]] as const) {
      limb(c, side * dx - 4, 22, side * (dx + 6) - 4, 34 - Math.max(0, p.step * side * phase) * 5, 4.5, '#5a4a6a', LINE_COOL);
    }
    orb(c, 2, 7, 28, 22, '#f0563f');
    ink(c, 'M6 -14Q16 6 6 28', '#7c1f24', 2.4);
    for (const [x, y, r] of [[15, -1, 5], [19, 15, 4], [1, -8, 3]] as const) dot(c, x, y, r, '#ffd45a');
    for (const side of [-1, 1]) {
      limb(c, -14 + side * 7, -8, -14 + side * 15 - 3, -28 + p.sway * 2, 2.6, '#5a4a6a', LINE_COOL);
      orb(c, -14 + side * 15 - 3, -29 + p.sway * 2, 4, 4, '#ffd45a', { ink: LINE_COOL });
    }
    orb(c, -13, 6, 20, 18, '#5b4a7e', { ink: LINE_COOL });
    eyesOf(c, p, -15, 4, 8.5, 7, '#16a6c8', '#e8fbff', 'bright');
    mouth(c, -15, 16, 'grin', LINE_COOL);
    blush(c, -15, 14, 15);
  },
  // ---- Golem Chậu Giáp: đội chậu đất nung, đai sắt, mầm cây trên đỉnh.
  clay_brute(c, p) {
    feet(c, p, 14, '#6e5a4a', 11);
    for (const side of [-1, 1]) {
      const dy = p.step * side * 2;
      orb(c, side * 34, 15 + dy, 11, 14, '#a9907a', { ink: LINE_COOL });
      pill(c, side * 34 - 10, 10 + dy, 20, 7, 3, '#7d8a9a', { ink: LINE_COOL });
    }
    pill(c, -26, -8, 52, 40, 15, '#b9a08a', { ink: LINE_COOL });
    pill(c, -24, 12, 48, 12, 5, '#7d8a9a', { ink: LINE_COOL });
    for (const x of [-15, 0, 15]) orb(c, x, 18, 3, 3, '#e4ecf4', { line: 1.1, ink: LINE_COOL });
    eyesOf(c, p, 0, 0, 10, 6.5, '#2f9a3f', '#f4ffb8', 'fierce', '#b9a08a');
    mouth(c, 0, 8, 'flat', LINE_COOL);
    drawRoundedPoly(c, [-22, -12, -17, -38, 17, -38, 22, -12], 4, '#d8683a');
    pill(c, -27, -16, 54, 10, 5, '#e47a44');
    ink(c, 'M-8 -34l4 6-3 7', '#7c321c', 1.8);
    limb(c, 0, -38, p.sway * 2, -48, 3, '#4f9a3c');
    for (const side of [-1, 1]) orb(c, p.sway * 2 + side * 8, -49, 8, 4.6, '#7cd04c', undefined, side * -0.45);
  },
  // Đàn mảnh thủy tinh: ba tiểu quỷ pha lê bay.
  glass_swarm(c, p) {
    for (const [x, y, s, color, k] of [[-22, 12, 0.85, '#8a6fe0', 1], [23, 14, 0.8, '#47b8e8', -1], [0, -8, 1.15, '#b06ae8', 0.4]] as const) {
      const cy = y + p.sway * 4 * k;
      for (const side of [-1, 1]) drawRoundedPoly(c, [x + side * 10 * s, cy - 2, x + side * 27 * s, cy - 14 * s - p.sway * side * 3, x + side * 20 * s, cy + 5], 2, '#d8f6ff', { line: 1.6, ink: LINE_COOL });
      drawRoundedPoly(c, [x, cy - 25 * s, x + 16 * s, cy - 3, x + 8 * s, cy + 16 * s, x - 8 * s, cy + 16 * s, x - 16 * s, cy - 3], 5, color, { ink: LINE_COOL });
      eyesOf(c, p, x, cy - 1, 6.2 * s, 4.6 * s, '#1a6ad8', '#f2fdff', 'bright');
      mouth(c, x, cy + 8 * s, 'smile', LINE_COOL);
      twinkle(c, x - 7 * s, cy - 13 * s, 3.5);
    }
  },
  // Lính đồng gỉ (Tinh Anh): mũ chụp đồng, khiên nắp nồi, kích ngắn.
  brass_sentry(c, p) {
    limb(c, 28, 33, 28, -34, 5, '#7a5a3a');
    drawRoundedPoly(c, [28, -52, 38, -35, 28, -28, 18, -35], 3, '#d8e2ea', { ink: LINE_COOL });
    feet(c, p, 10, '#5a4a40');
    pill(c, -19, 2, 38, 31, 12, '#a9762f');
    orb(c, 0, -14, 23, 21, '#c9953a');
    pill(c, -17, -17, 34, 16, 8, '#2a2238', { ink: LINE_COOL, line: 1.8, flat: true });
    eyesOf(c, p, 0, -9, 8, 5, '#ff8a1a', '#ffe9a0', 'fierce', '#2a2238');
    orb(c, 0, -36, 5, 6, '#e4483f');
    ink(c, 'M-20 -22Q0 -32 20 -22', '#7a5214', 2.4);
    for (const x of [-15, 12]) dot(c, x, -24, 3, '#58c0a0');
    orb(c, -22, 14, 17, 17, '#8f7a4c');
    orb(c, -22, 14, 9, 9, '#c9a850', { line: 1.4 });
    orb(c, -22, 14, 3.6, 3.6, '#e8eef4', { line: 1.2 });
  },
  // ---- Mini-Boss Hộ Vệ Sừng Đồng: bọ hung giáp tím, sừng đồng lớn, mộc che ngực.
  mini_scarab(c, p) {
    feet(c, p, 17, '#3d3158', 11);
    for (const side of [-1, 1]) {
      limb(c, side * 22, 8, side * 40, 18 + p.step * side * 3, 8, '#4d3f74', LINE_COOL);
      orb(c, side * 41, 20 + p.step * side * 3, 7.5, 7.5, '#d98a3a');
    }
    orb(c, 0, 8, 31, 26, '#5a4690', { ink: LINE_COOL });
    pauldrons(c, 25, -2, '#d98a3a', '#ffe0a0', p);
    for (const side of [-1, 1]) curve(c, `M${side * 11} -26Q${side * 44} -20 ${side * 46} -50Q${side * 34} -37 ${side * 17} -40Z`, [side < 0 ? -46 : 11, -50, 35, 30], '#e09440');
    orb(c, 0, -17, 22, 20, '#6f5aaa', { ink: LINE_COOL });
    drawRoundedPoly(c, [-6, -32, 0, -54, 6, -32], 2.500, '#f0a850');
    pill(c, -21, -33, 42, 8, 4, '#d98a3a');
    orb(c, 0, -29, 3.8, 3.8, '#5cf0dc', { line: 1.2 });
    eyesOf(c, p, 0, -15, 9.5, 6.5, '#e4581a', '#fff09a', 'fierce', '#6f5aaa');
    mouth(c, 0, -3, 'fang', LINE_COOL);
    drawRoundedPoly(c, [-13, 8, 13, 8, 10, 24, 0, 31, -10, 24], 4, '#d98a3a');
    starShape(c, 0, 17, 7, 3, 4, '#fff0b8', { line: 1.1 });
  },
  mini_twin_horn(c, p) {
    feet(c, p, 13, '#4a4450', 11);
    pill(c, -25, -1, 50, 34, 15, '#9a93a8', { ink: LINE_COOL });
    orb(c, 0, -13, 24, 21, '#b8b0c6', { ink: LINE_COOL });
    for (const side of [-1, 1]) {
      curve(c, `M${side * 10} -29Q${side * 44} -44 ${side * 47} -14Q${side * 46} 4 ${side * 30} 0Q${side * 39} -8 ${side * 34} -18Q${side * 28} -27 ${side * 17} -20Z`, [side < 0 ? -47 : 10, -40, 37, 44], '#e8a850');
      ink(c, `M${side * 24} -33l${side * -4} 9M${side * 38} -29l${side * -7} 7M${side * 43} -16l${side * -9} 3`, '#8a5214', 1.6);
      limb(c, side * 26, 10, side * 33, 22 + p.step * side * 3, 9, '#9a93a8', LINE_COOL);
    }
    eyesOf(c, p, 0, -14, 9.5, 6.5, '#d8341a', '#fff09a', 'fierce', '#b8b0c6');
    orb(c, 0, -1, 12, 8.5, '#d6cedf', { line: 1.4, ink: LINE_COOL });
    for (const side of [-1, 1]) dot(c, side * 4.5, -2, 2, '#4a3a55');
    ink(c, 'M-4 3Q0 9 4 3', '#d98a3a', 2.6);
    pill(c, -20, 12, 40, 8, 4, '#d98a3a');
  },
  mini_lantern(c, p) {
    const f = p.sway * 4;
    halo(c, 0, 0, 52, '#c07aff', 0.75);
    curve(c, `M-26 -8Q-34 24 ${-24 + f} 36Q${-16 + f} 24 -10 30Q${-4 + f} 40 ${4 + f} 36Q4 26 14 30Q${22 + f} 34 ${30 + f} 24Q22 22 26 -8Z`, [-34, -8, 66, 48], '#8a58c8', { ink: LINE_COOL });
    limb(c, 0, -38, 0, -46, 3, '#5a4632');
    ink(c, 'M-11 -36Q0 -52 11 -36', '#d9a441', 3.4);
    pill(c, -20, -38, 40, 10, 4, '#d9a441');
    orb(c, 0, -8, 25, 23, '#ff9a4c');
    ink(c, 'M-13 -29Q-21 -8 -13 13M13 -29Q21 -8 13 13', '#b4521c', 1.8);
    halo(c, 0, -6, 20, '#fff0a0', 0.9);
    eyesOf(c, p, 0, -11, 9.5, 6.5, '#7a2fd0', '#fffbe0', 'bright');
    mouth(c, 0, 1, 'fang', LINE_COOL);
    pill(c, -18, 11, 36, 8, 4, '#d9a441');
    for (const side of [-1, 1]) orb(c, side * 38, 6 - p.sway * side * 5, 5, 7, '#ffd45a', { ink: LINE_COOL });
  },
  mini_anchor(c, p) {
    for (const side of [-1, 1]) orb(c, side * 27 + 4, 29 - Math.max(0, p.step * side) * 3, 12, 8, '#5fae7c', { ink: LINE_COOL });
    curve(c, 'M-22 25Q-26 -26 10 -24Q44 -22 42 25Q10 36 -22 25Z', [-26, -26, 70, 58], '#3f7a8a', { ink: LINE_COOL });
    pill(c, -24, 20, 68, 10, 5, '#e8c878');
    for (const [x, y] of [[-2, 2], [30, 4], [14, -14]] as const) drawRoundedPoly(c, [x - 8, y, x - 3, y - 8, x + 6, y - 6, x + 7, y + 4, x - 2, y + 8], 3, '#569aa8', { line: 1.4, ink: LINE_COOL });
    swing(c, 14, -22, p.sway * 0.12, () => {
      ink(c, 'M14 -44V-20M4 -34H24M2 -30Q3 -19 14 -20Q25 -19 26 -30', LINE_COOL, 10);
      ink(c, 'M14 -44V-20M4 -34H24M2 -30Q3 -19 14 -20Q25 -19 26 -30', '#d98a5a', 5);
      orb(c, 14, -47, 4.5, 4.5, '#d98a5a');
    });
    orb(c, -25, 6, 19, 18, '#7ccf8f', { ink: LINE_COOL });
    eyesOf(c, p, -27, 3, 8, 6, '#c4481a', '#fff09a', 'cool', '#7ccf8f');
    mouth(c, -27, 16, 'smirk', LINE_COOL);
    blush(c, -27, 13, 13);
  },
  mini_prism(c, p) {
    for (const side of [-1, 1]) for (const [i, dx, dy] of [[0, 40, -18], [1, 48, 4], [2, 43, 26], [3, 28, 35]] as const) {
      const lift = Math.max(0, p.step * side * (i % 2 ? 1 : -1)) * 4;
      limb(c, side * 14, 6, side * (dx - 12), dy - 14 - lift, 5, '#5a3f86', LINE_COOL);
      limb(c, side * (dx - 12), dy - 14 - lift, side * dx, dy - lift, 4, '#7a56b0', LINE_COOL);
    }
    drawRoundedPoly(c, [0, -44, 22, -22, 24, 6, 0, 22, -24, 6, -22, -22], 7, '#c06ae0', { ink: LINE_COOL });
    ink(c, 'M0 -42L-9 -20L0 -14L9 -20ZM-22 -21L-9 -20M22 -21L9 -20', '#f0c8ff', 1.4);
    orb(c, 0, 7, 20, 17, '#6a4a9e', { ink: LINE_COOL });
    eyesOf(c, p, 0, 4, 9.5, 7, '#12b8c8', '#eaffff', 'bright');
    for (const x of [-10, 0, 10]) dot(c, x, -8 - (x ? 0 : 3), 3, '#8ff4ff');
    mouth(c, 0, 17, 'fang', LINE_COOL);
    twinkle(c, 12, -30, 5);
  },
  // ---- Boss Đại Tướng Vực Sâu: giáp đá sẫm, giáp vai, vương miện phát sáng, lõi vực.
  boss_golem(c, p) {
    halo(c, 0, -4, 56, '#8a4fff', 0.5);
    curve(c, `M-22 -8Q-46 8 ${-42 + p.sway * 3} 34Q-24 26 -14 34L14 34Q24 26 ${42 + p.sway * 3} 34Q46 8 22 -8Z`, [-46, -8, 92, 42], '#9a2440');
    feet(c, p, 15, '#3a3152', 12);
    for (const side of [-1, 1]) {
      const dy = p.step * side * 2.5;
      orb(c, side * 36, 16 + dy, 12, 13, '#4d4272', { ink: LINE_COOL });
      pill(c, side * 36 - 11, 8 + dy, 22, 6, 3, '#ffc93c');
    }
    pill(c, -25, -6, 50, 38, 15, '#574a80', { ink: LINE_COOL });
    halo(c, 0, 14, 17, '#ff6a3a', 0.9);
    starShape(c, 0, 14, 11, 5.5, 6, '#ff8a3a', { line: 2, ink: LINE_COOL });
    pauldrons(c, 28, -4, '#ffc93c', '#fff0b0', p);
    pill(c, -23, -34, 46, 33, 14, '#6a5c98', { ink: LINE_COOL });
    pill(c, -18, -25, 36, 17, 8, '#221a38', { ink: LINE_COOL, line: 1.6, flat: true });
    eyesOf(c, p, 0, -17, 9, 6, '#ff3a2a', '#ffe27a', 'fierce', '#221a38');
    mouth(c, 0, -6.5, 'fang', LINE_COOL);
    crown(c, -35, '#b46bff', p);
  },
  boss_serpent(c, p) {
    orb(c, 2, 24, 36, 13, '#1f8a86', { ink: LINE_COOL });
    orb(c, 8, 12, 27, 12, '#27a59c', { ink: LINE_COOL });
    for (const x of [-18, -2, 14, 28]) dot(c, x, 27, 3.4, '#ffd45a');
    swing(c, 30, 24, p.sway * 0.14, () => drawRoundedPoly(c, [28, 20, 50, 2, 46, 18, 36, 28], 4, '#2fbfae', { ink: LINE_COOL }));
    limb(c, 6, 12, -3, -8, 20, '#27a59c', LINE_COOL);
    const x = p.sway * 3 - 6;
    for (const side of [-1, 1]) drawRoundedPoly(c, [x + side * 16, -24, x + side * 40, -40, x + side * 34, -22, x + side * 42, -14, x + side * 18, -8], 3, '#ff8a5a');
    orb(c, x, -18, 25, 21, '#35c4b0', { ink: LINE_COOL });
    pauldrons(c, 22, 6, '#ffc93c', '#fff0b0', p);
    eyesOf(c, p, x, -20, 10.5, 7, '#d8341a', '#fff09a', 'fierce', '#35c4b0');
    orb(c, x, -6, 12, 8, '#d8fff0', { line: 1.4, ink: LINE_COOL });
    mouth(c, x, -8, 'fang', LINE_COOL);
    ink(c, `M${x} -1v${7 + p.breath * 3}l-4 4m4 -4l4 4`, '#e4343f', 2.4);
    crown(c, -37, '#5cf0dc', p);
  },
  boss_bellkeeper(c, p) {
    limb(c, 36, 34, 40, -34, 5, '#6a4a32');
    swing(c, 40, -34, p.sway * 0.25, () => {
      curve(c, 'M31 -18Q33 -36 40 -36Q47 -36 49 -18Z', [31, -36, 18, 18], '#ffc93c');
      orb(c, 40, -16, 3.5, 3.5, '#8a5a14');
    });
    feet(c, p, 13, '#3a2c38', 11);
    curve(c, 'M-34 34Q-26 -12 0 -14Q26 -12 34 34Q17 28 0 35Q-17 28 -34 34Z', [-34, -14, 68, 50], '#5c3f78', { ink: LINE_COOL });
    curve(c, 'M-19 28Q-17 -2 0 -2Q17 -2 19 28Z', [-19, -2, 38, 30], '#d9a03a');
    pill(c, -22, 24, 44, 8, 4, '#b9762a');
    orb(c, 0, 34, 5.5, 5, '#5a4632');
    pauldrons(c, 22, -2, '#d9a03a', '#fff0b0', p);
    orb(c, 0, -19, 21, 19, '#c8bcd8', { ink: LINE_COOL });
    curve(c, 'M-18 -12Q-9 -7 0 -12Q9 -7 18 -12Q22 14 8 10L0 20L-8 10Q-22 14 -18 -12Z', [-22, -12, 44, 32], '#f4f0fa', { ink: LINE_COOL, line: 2 });
    eyesOf(c, p, 0, -21, 9, 6, '#e4481a', '#fff09a', 'fierce', '#c8bcd8');
    orb(c, 0, -12, 4.5, 3.5, '#a892c0', { line: 1.2 });
    crown(c, -36, '#ffd45a', p);
  },
  boss_mirage(c, p) {
    halo(c, 0, 0, 56, '#b57aff', 0.6);
    feet(c, p, 15, '#4a3a7a', 12);
    for (const side of [-1, 1]) swing(c, side * 18, -14, side * p.sway * 0.12, () => {
      curve(c, `M${side * 17} -28Q${side * 52} -40 ${side * 50} -6Q${side * 48} 16 ${side * 20} 4Z`, [side < 0 ? -52 : 17, -36, 35, 48], '#8a6cc8', { ink: LINE_COOL });
      orb(c, side * 36, -10, 8, 12, '#f0a8d8', { line: 0, flat: true }, side * 0.4);
    });
    pill(c, -23, -2, 46, 34, 15, '#7e62b8', { ink: LINE_COOL });
    pauldrons(c, 24, 4, '#ffc93c', '#fff0b0', p);
    orb(c, 0, -17, 24, 21, '#9a7ed0', { ink: LINE_COOL });
    for (const side of [-1, 1]) curve(c, `M${side * 11} -6Q${side * 16} 14 ${side * 32} 12Q${side * 22} 8 ${side * 20} -8Z`, [side < 0 ? -32 : 11, -8, 21, 22], '#fff2d8', { line: 2 });
    eyesOf(c, p, 0, -19, 10, 6.5, '#12a8b8', '#f0ffff', 'fierce', '#9a7ed0');
    ink(c, `M0 -10Q${-2 + p.sway * 3} 10 4 20Q10 27 ${15 + p.sway * 3} 19`, LINE_COOL, 13.500);
    ink(c, `M0 -10Q${-2 + p.sway * 3} 10 4 20Q10 27 ${15 + p.sway * 3} 19`, '#9a7ed0', 8.5);
    crown(c, -36, '#8ff4ff', p);
  },
  boss_dice_devourer(c, p) {
    halo(c, 0, 0, 58, '#ff4a5a', 0.55);
    feet(c, p, 18, '#4a2038', 12);
    for (const side of [-1, 1]) curve(c, `M${side * 20} -24Q${side * 46} -28 ${side * 44} -52Q${side * 34} -38 ${side * 12} -34Z`, [side < 0 ? -46 : 12, -52, 34, 28], '#fff0cc');
    orb(c, 0, 1, 36, 32, '#b02c58', { ink: LINE_COOL });
    pauldrons(c, 32, -6, '#6a5c98', '#ffc93c', p);
    const open = p.breath * 2.5;
    curve(c, `M-25 3Q0 -2 25 3Q26 ${28 + open} 0 ${30 + open}Q-26 ${28 + open} -25 3Z`, [-26, -2, 52, 32 + open], '#3a0c24', { ink: LINE_COOL, flat: true });
    c.save();
    c.translate(1, 17 + open * 0.5);
    c.rotate(p.sway * 0.3);
    c.scale(0.25, 0.25);
    drawDie(c, 1);
    c.restore();
    for (let x = -18; x <= 18; x += 9) drawRoundedPoly(c, [x - 4.5, 2, x + 4.5, 2, x, 10], 1, '#fff8ea', { line: 1.1 });
    for (let x = -13; x <= 13; x += 13) drawRoundedPoly(c, [x - 4.5, 28 + open, x + 4.5, 28 + open, x, 20 + open], 1, '#fff8ea', { line: 1.1 });
    eyesOf(c, p, 0, -13, 12, 7.5, '#d81a1a', '#ffe27a', 'fierce', '#b02c58');
    crown(c, -31, '#ff5a66', p);
  },
};

function swing(c: Ctx, x: number, y: number, angle: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.translate(-x, -y);
  draw();
  c.restore();
}

export const ENEMY_ART_IDS = Object.keys(ART);
/** 5 hình mẫu đại diện (đúng thứ tự trong Sổ Tay). */
export const FOE_SHOWCASE = ['sand_crawler', 'dune_hopper', 'clay_brute', 'mini_scarab', 'boss_golem'] as const;

export function drawEnemy(c: Ctx, enemyId: string, kind: string, pose: Pose = REST, shadow = true): void {
  if (shadow) drawContactShadow(c, kind === 'boss' ? 40 : 30);
  c.save();
  // Nhún bước: nghiêng nhẹ theo chân và squash-stretch quanh mặt đất.
  c.translate(0, GROUND);
  c.rotate(pose.step * (kind === 'normal' ? 0.035 : 0.05));
  c.scale(1 - pose.breath * 0.02, 1 + pose.breath * 0.028);
  c.translate(0, -GROUND);
  (ART[enemyId] ?? ART.sand_crawler!)(c, pose);
  c.restore();
}


