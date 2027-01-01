// 14 đơn vị gốc + 4 Thần Thoại và 4 biến thể, phong cách Chibi Toy Figurine. Mỗi con một dáng riêng:
// soi silhouette đen vẫn nhận ra. Dùng chung cho bàn cờ và mọi thẻ UI; cache sprite theo khung hình.
import {
  GROUND, LINE_COOL, REST, blush, curve, darken, dot, drawChibiBase, drawContactShadow, drawGlossyEyes, drawRoundedPoly, halo, ink, lighten,
  limb, mouth, orb, pill, poseAt, starShape, twinkle, type Pose,
} from './chibi.ts';
import { drawDie, drawIcon, type IconName } from './icons.ts';
import { drawEnemy } from './foeArt.ts';
import { dieShapes, paintShapes } from './skins.ts';
import type { Ctx } from './draw.ts';

export { drawEnemy, ENEMY_ART_IDS } from './foeArt.ts';
export * from './chibi.ts';

/** Khung sprite: cạnh 124 đơn vị, hạ tâm 8 đơn vị để mũ cao / vương miện không bị cắt. */
export const SPRITE_SPAN = 124;
export const SPRITE_LIFT = 8;
/** Vị trí mặt đất trong sprite, tính theo tỉ lệ cạnh kể từ mép trên. */
export const SPRITE_GROUND = 0.5 + (34 + SPRITE_LIFT) / SPRITE_SPAN;
const SKIN = '#ffcfa0';
type Art = (c: Ctx, p: Pose) => void;

/** Vẽ quanh một điểm xoay (đuôi, áo choàng, cánh, vũ khí đung đưa). */
function swing(c: Ctx, x: number, y: number, angle: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.translate(-x, -y);
  draw();
  c.restore();
}

/** Con xúc xắc nhỏ làm phù hiệu / đầu quyền trượng. */
function miniDie(c: Ctx, x: number, y: number, s: number, face: number, rot = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s / 46, s / 46);
  drawDie(c, face);
  c.restore();
}

/** Nhịp phụ kiện khép kín đúng vòng 2.6 giây của sprite bàn cờ. */
const BEAT = (Math.PI * 2) / 2.6;

/** Áo choàng sau lưng, gợn theo nhịp. */
function cape(c: Ctx, p: Pose, color: string, hem: string, wide = 38): void {
  const w = p.sway * 4;
  curve(c, `M-14 2Q${-wide + 4} 12 ${-wide + w} 34Q${-wide + 14} 27 ${-wide / 2 + w} 36Q-6 28 ${w / 2} 36Q10 28 ${wide / 2 + w} 36Q${wide - 14} 27 ${wide + w} 34Q${wide - 4} 12 14 2Z`, [-wide - 4, 2, wide * 2 + 8, 34], color);
  ink(c, `M${-wide + 3 + w} 31Q${-wide + 14} 25 ${-wide / 2 + w} 32`, hem, 2.4);
  ink(c, `M${wide - 3 + w} 31Q${wide - 14} 25 ${wide / 2 + w} 32`, hem, 2.4);
}

/** Vòng cổ ngữ xoay dưới chân Thần Thoại. */
function runeRing(c: Ctx, p: Pose, color: string): void {
  c.save();
  c.translate(0, 31);
  c.scale(1, 0.3);
  halo(c, 0, 0, 52, color, 0.5);
  c.rotate(p.time * 0.5);
  c.strokeStyle = color;
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(0, 0, 45, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    twinkle(c, 45, 0, 8, lighten(color, 0.6));
    ink(c, 'M34 -7L38 0L34 7M30 0h6', lighten(color, 0.4), 2.2);
  }
  c.restore();
}

// ---------------------------------------------------------------- 14 đơn vị gốc

const units: Record<string, Art> = {
  // Nhóc tinh nghịch: mũ lưỡi trai đội ngược, ná chữ Y to giơ cao, răng sún.
  pebble_sling(c, p) {
    swing(c, 26, 14, p.sway * 0.07, () => {
      limb(c, 24, 28, 31, -8, 6.5, '#a4672f');
      limb(c, 31, -8, 20, -30, 5.5, '#a4672f');
      limb(c, 31, -8, 45, -29, 5.5, '#a4672f');
      ink(c, 'M20 -29Q33 -4 45 -28', '#c9414b', 3);
      orb(c, 32.5, -15, 7.5, 7, '#a9b4c2', { ink: LINE_COOL });
    });
    const y = drawChibiBase(c, { pose: p, skin: SKIN, suit: '#5cae55', boots: '#8a4b26', iris: '#2f7d3f', mouth: 'grin' });
    curve(c, `M-24 ${y - 7}Q-23 ${y - 29} 0 ${y - 29}Q23 ${y - 29} 24 ${y - 7}Q0 ${y - 16} -24 ${y - 7}Z`, [-24, y - 29, 48, 22], '#e4483f');
    drawRoundedPoly(c, [-20, y - 15, -40, y - 12, -39, y - 5, -19, y - 8], 4, '#b92f34');
    orb(c, 0, y - 29, 3.6, 2.8, '#ffd45a');
    ink(c, `M-8 ${y - 20}Q0 ${y - 23} 8 ${y - 20}`, '#ffd45a', 2);
    c.fillStyle = '#fff';
    c.fillRect(-1, y + 10.5, 2.4, 2.6);
    drawRoundedPoly(c, [11, y + 7, 18, y + 4, 20, y + 8, 13, y + 11], 2, '#f4e2bd', { line: 1, flat: true });
    orb(c, -12, 24, 6, 6.5, '#b0793e');
    dot(c, -12, 22, 2.4, '#dbe2ea');
  },
  // Lính thiếc: nồi úp đội đầu có chùm lông đỏ cao, giáo rất dài, khiên vuông.
  tin_halberd(c, p) {
    limb(c, -29, 34, -29, -40, 5.5, '#96602f');
    drawRoundedPoly(c, [-29, -57, -20, -40, -29, -33, -38, -40], 3, '#e4ecf4', { ink: LINE_COOL });
    drawRoundedPoly(c, [-31, -37, -46, -34, -41, -21, -29, -27], 4, '#b7c6d6', { ink: LINE_COOL });
    const y = drawChibiBase(c, { pose: p, skin: SKIN, suit: '#8ea6bd', boots: '#55606e', iris: '#2b5f94', mouth: 'flat' });
    swing(c, 2, y - 22, p.sway * 0.09, () => {
      curve(c, `M-2 ${y - 24}Q-4 ${y - 46} 12 ${y - 46}Q30 ${y - 44} 30 ${y - 26}Q20 ${y - 36} 6 ${y - 22}Z`, [-4, y - 46, 34, 24], '#e4483f');
    });
    curve(c, `M-22 ${y - 5}Q-24 ${y - 25} 0 ${y - 26}Q24 ${y - 25} 22 ${y - 5}Q11 ${y - 10} 0 ${y - 10}Q-11 ${y - 10} -22 ${y - 5}Z`, [-23, y - 26, 46, 21], '#bccada', { ink: LINE_COOL });
    pill(c, -27, y - 11, 54, 7, 3.5, '#93a6ba', { ink: LINE_COOL });
    for (const x of [-16, 0, 16]) dot(c, x, y - 7.5, 1.5, '#f6fbff');
    pill(c, 6, 9, 24, 24, 7, '#c3d2e0', { ink: LINE_COOL });
    starShape(c, 18, 21, 7, 3.2, 5, '#ffc53d', { line: 1.2 });
  },
  // Thợ mỏ tai cụp dài, mũ đèn sáng, cuốc chim vác vai và bao xu.
  copper_digger(c, p) {
    swing(c, -14, 16, -p.sway * 0.05, () => {
      limb(c, -14, 20, -34, -28, 6, '#8d5a2c');
      curve(c, 'M-50 -22Q-40 -42 -14 -34Q-30 -32 -33 -26Q-40 -24 -50 -22Z', [-50, -40, 36, 18], '#aab8c8', { ink: LINE_COOL });
    });
    const y = drawChibiBase(c, {
      pose: p, skin: '#d99a62', suit: '#4f6fb5', boots: '#5a3a24', iris: '#6a3f18', mouth: 'grin',
      behindHead: (hy) => {
        for (const side of [-1, 1]) {
          swing(c, side * 18, hy - 8, side * (0.06 + p.sway * 0.06), () => {
            curve(c, `M${side * 12} ${hy - 12}Q${side * 38} ${hy - 12} ${side * 37} ${hy + 14}Q${side * 34} ${hy + 26} ${side * 25} ${hy + 18}Q${side * 24} ${hy + 2} ${side * 15} ${hy}Z`, [side < 0 ? -38 : 12, hy - 12, 26, 36], '#a5673a');
          });
        }
      },
    });
    orb(c, 0, y + 9, 5, 3.6, '#5a2f22');
    curve(c, `M-21 ${y - 9}Q-20 ${y - 30} 0 ${y - 30}Q20 ${y - 30} 21 ${y - 9}Q0 ${y - 16} -21 ${y - 9}Z`, [-21, y - 30, 42, 21], '#ffc93c');
    pill(c, -25, y - 14, 50, 6.5, 3, '#e69a17');
    halo(c, 0, y - 24, 19, '#fff3a0', 0.85);
    orb(c, 0, y - 22, 7.5, 7.5, '#8a94a4', { ink: LINE_COOL });
    orb(c, 0, y - 22, 4.8, 4.8, '#fff8c4', { flat: true, line: 0 });
    twinkle(c, -2, y - 24, 3.5);
    curve(c, 'M14 34Q8 20 17 14L22 9Q26 14 30 9L32 14Q44 24 38 34Q26 38 14 34Z', [10, 9, 32, 29], '#b98a4e');
    ink(c, 'M18 15Q25 18 32 14', '#6b4a2c', 2.4);
    orb(c, 26, 25, 5.6, 5.6, '#ffd23f', { line: 1.4 });
    orb(c, 34, 33, 5, 2.8, '#ffd23f', { line: 1.4 });
  },
  // Cáo trinh sát: tai nhọn to, đuôi bông rộng, gậy treo chuông vàng lớn.
  chime_scout(c, p) {
    swing(c, -10, 22, p.sway * 0.14, () => {
      curve(c, 'M-10 26Q-30 36 -45 20Q-56 2 -40 -14Q-40 2 -28 8Q-14 12 -10 26Z', [-52, -14, 44, 46], '#ef8a32');
      curve(c, 'M-46 2Q-52 -6 -40 -14Q-40 -4 -34 2Q-40 -2 -46 2Z', [-52, -14, 18, 18], '#fff4dc', { line: 1.6 });
    });
    const y = drawChibiBase(c, {
      pose: p, skin: '#f59a3c', suit: '#2f9c95', boots: '#6a3a22', iris: '#1d7f86', mouth: 'smile',
      behindHead: (hy) => {
        for (const side of [-1, 1]) {
          drawRoundedPoly(c, [side * 6, hy - 16, side * 28, hy - 42, side * 24, hy - 4], 4, '#ef8a32');
          drawRoundedPoly(c, [side * 12, hy - 17, side * 24, hy - 33, side * 21, hy - 12], 2, '#5a2b20', { line: 1, flat: true });
        }
      },
    });
    curve(c, `M-22 ${y + 4}Q-18 ${y + 20} 0 ${y + 21}Q18 ${y + 20} 22 ${y + 4}Q10 ${y + 10} 0 ${y + 5}Q-10 ${y + 10} -22 ${y + 4}Z`, [-22, y + 4, 44, 17], '#fff4dc', { line: 1.4 });
    orb(c, 0, y + 7, 3, 2.2, '#3a2024', { line: 1 });
    mouth(c, 0, y + 11.5, 'smile');
    pill(c, -16, 11, 32, 7, 3.5, '#e4483f');
    limb(c, 24, 33, 29, -30, 5, '#8d5a2c');
    ink(c, 'M29 -30Q40 -38 42 -24', '#8d5a2c', 4);
    swing(c, 42, -24, p.sway * 0.25, () => {
      curve(c, 'M30 -2Q33 -8 33 -15Q34 -25 42 -25Q50 -25 51 -15Q51 -8 54 -2Z', [30, -25, 24, 23], '#ffc93c');
      pill(c, 28, -5, 28, 5.5, 2.7, '#e69a17');
      orb(c, 42, 3, 4, 4, '#b9742a');
    });
    ink(c, 'M52 -26q6 6 5 13M30 -30q-4 3-5 9', '#bff7ff', 2.4);
  },
  // Tinh linh băng: vương miện tinh thể, lơ lửng không chân, mảnh băng xoay quanh.
  frost_prism(c, p) {
    const lift = p.breath * 2;
    halo(c, 0, 0, 48, '#9eeaff', 0.65);
    const shards = (front: boolean) => {
      for (let i = 0; i < 3; i++) {
        const a = p.time * 1.2 + i * 2.1 + 0.4;
        if ((Math.sin(a) >= 0) !== front) continue;
        const x = Math.cos(a) * 38;
        const y = (front ? 20 : 2) + Math.sin(a) * 7;
        drawRoundedPoly(c, [x, y - 10, x + 5.5, y, x, y + 8, x - 5.5, y], 1.5, '#b8f2ff', { ink: LINE_COOL, line: 1.8 });
      }
    };
    shards(false);
    c.save();
    c.translate(0, -lift);
    for (const [x, ang] of [[-17, -0.65], [17, 0.65], [-7, -0.22], [7, 0.22], [0, 0]] as const) {
      const len = x === 0 ? 33 : Math.abs(x) < 10 ? 28 : 22;
      swing(c, x, -20, ang, () => drawRoundedPoly(c, [x, -20 - len, x + 8, -22, x, -12, x - 8, -22], 2, x === 0 ? '#c9f7ff' : '#7fdcf6', { ink: LINE_COOL, line: 2.2 }));
    }
    curve(c, 'M-24 -6Q-25 -29 0 -29Q25 -29 24 -6Q24 10 10 20Q4 25 2 34Q-4 27 -10 20Q-24 10 -24 -6Z', [-25, -29, 50, 63], '#8fe3fa', { ink: LINE_COOL });
    orb(c, 0, -5, 19, 16.5, '#e8fcff', { line: 1.2, ink: '#3a86b8' });
    drawGlossyEyes(c, 0, -6, 8.6, 6, { iris: '#1b7fd0', blink: p.blink, ink: LINE_COOL });
    blush(c, 0, 3, 14);
    mouth(c, 0, 4, 'smile', LINE_COOL);
    drawRoundedPoly(c, [0, 12, 7, 19, 0, 28, -7, 19], 2, '#2fb7e8', { ink: LINE_COOL, line: 1.6 });
    c.restore();
    shards(true);
    twinkle(c, -30, -30, 5);
    twinkle(c, 33, -22, 4);
  },
  // Robot sét: hào quang bánh răng, ăng-ten tia sét, mặt kính.
  bolt_gear(c, p) {
    const gear = new Path2D();
    for (let i = 0; i < 40; i++) {
      const r = i % 4 < 2 ? 37 : 28;
      const a = (i / 40) * Math.PI * 2 + p.time * 0.6;
      gear[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, -8 + Math.sin(a) * r);
    }
    gear.closePath();
    c.fillStyle = '#f2b33a';
    c.fill(gear);
    c.lineWidth = 2.7;
    c.strokeStyle = '#2c221d';
    c.stroke(gear);
    for (const side of [-1, 1]) {
      orb(c, side * 11, 31 - Math.max(0, p.step * side) * 2, 9, 5.5, '#43587a', { ink: LINE_COOL });
      limb(c, side * 13, 14, side * 24, 22 - p.sway * side * 2, 5, '#7fa0c8', LINE_COOL);
      orb(c, side * 26, 24 - p.sway * side * 2, 6, 6, '#ffd23f', { ink: LINE_COOL });
    }
    pill(c, -15, 7, 30, 25, 10, '#3d7bd9', { ink: LINE_COOL });
    orb(c, 0, 20, 6.5, 6.5, '#fff08a', { ink: LINE_COOL, line: 1.4 });
    ink(c, 'M2 15L-3 21H2L-2 26', '#c9830a', 2.2);
    limb(c, 0, -28, 0, -36, 3.5, '#8fa3bd', LINE_COOL);
    swing(c, 0, -36, p.sway * 0.18, () => drawRoundedPoly(c, [4, -56, -9, -44, -2, -44, -5, -33, 10, -47, 3, -47, 9, -56], 1.5, '#ffe14a', { line: 2 }));
    pill(c, -23, -30, 46, 37, 16, '#8fd0ff', { ink: LINE_COOL });
    pill(c, -18, -22, 36, 23, 10, '#14233f', { ink: LINE_COOL, line: 1.6, flat: true });
    drawGlossyEyes(c, 0, -11, 8.5, 5.6, { iris: '#18c8ff', sclera: '#d9fbff', blink: p.blink, ink: '#7ef0ff' });
    for (const side of [-1, 1]) orb(c, side * 24, -12, 4.5, 7, '#ffd23f', { ink: LINE_COOL });
  },
  // Bồ câu pháo thủ: mũ nồi lệch, kính một mắt, nòng cối khổng lồ vác sau lưng.
  mortar_pigeon(c, p) {
    swing(c, 10, 8, -p.sway * 0.03, () => {
      limb(c, 6, 12, 32, -30, 19, '#556071', LINE_COOL);
      orb(c, 34, -33, 14, 9, '#3a4354', { ink: LINE_COOL }, 0.55);
      orb(c, 35.5, -35, 8.5, 5, '#1b1f2c', { ink: LINE_COOL, line: 1.4, flat: true }, 0.55);
      ink(c, 'M12 -6L24 2', '#ffc93c', 4);
      orb(c, 46, -48, 5 + p.breath, 5 + p.breath, '#e9e4ee', { line: 1.4 });
    });
    for (const side of [-1, 1]) limb(c, side * 9, 27, side * 11, 35 - Math.max(0, p.step * side) * 2, 4.5, '#ff9b2b');
    orb(c, -2, 14, 24, 19, '#a9bed6', { ink: LINE_COOL });
    swing(c, 12, 10, p.sway * 0.18, () => curve(c, 'M4 6Q26 4 34 22Q24 20 22 26Q14 22 10 24Q2 18 4 6Z', [2, 5, 32, 21], '#7892b0', { ink: LINE_COOL }));
    orb(c, -5, 8, 13, 6, '#6fd0a8', { line: 0, flat: true });
    const y = -12 - p.breath;
    orb(c, -8, y, 22, 20, '#c3d5ea', { ink: LINE_COOL });
    drawGlossyEyes(c, -10, y + 1, 9, 6, { iris: '#e0701c', mood: 'cool', blink: p.blink, lid: '#a9bed6', ink: LINE_COOL });
    drawRoundedPoly(c, [-17, y + 8, -10, y + 5, -3, y + 8, -10, y + 17], 3, '#ffb02b');
    blush(c, -10, y + 10, 15);
    curve(c, `M-31 ${y - 11}Q-34 ${y - 31} -8 ${y - 29}Q18 ${y - 32} 16 ${y - 17}Q8 ${y - 11} -31 ${y - 11}Z`, [-33, y - 31, 49, 20], '#b8323c');
    orb(c, -8, y - 31, 3.6, 3.6, '#8a2030');
    starShape(c, 2, y - 20, 5.6, 2.6, 5, '#ffd45a', { line: 1.1 });
  },
  // Gấu đánh trống: tai tròn, trống to trước bụng, cờ hiệu cao.
  banner_drummer(c, p) {
    limb(c, 27, 16, 27, -48, 4.5, '#8a5a30');
    curve(c, `M27 -50Q40 ${-56 + p.sway * 3} 53 ${-47 + p.sway * 2}L46 -39L52 ${-28 + p.sway * 3}Q40 ${-36 - p.sway * 3} 27 -28Z`, [27, -54, 26, 27], '#ffb01f');
    starShape(c, 39, -40, 6, 2.6, 5, '#d8343f', { line: 1.1 });
    orb(c, 27, -51, 3.6, 3.6, '#ffd45a');
    const y = drawChibiBase(c, {
      pose: p, skin: '#a96c40', suit: '#c4452f', boots: '#6a3f22', iris: '#4a2a12', mood: 'joy', mouth: 'grin',
      behindHead: (hy) => {
        for (const side of [-1, 1]) {
          orb(c, side * 19, hy - 16, 10, 10, '#a96c40');
          orb(c, side * 19, hy - 16, 5, 5, '#f0bd8c', { line: 1, flat: true });
        }
      },
    });
    orb(c, 0, y + 10, 11, 8, '#f3cda0', { line: 1.2 });
    orb(c, 0, y + 6.5, 3.6, 2.6, '#3a2024', { line: 0 });
    mouth(c, 0, y + 10, 'grin');
    pill(c, -19, y - 22, 38, 8, 4, '#d8343f');
    orb(c, -20, y - 19, 4.5, 4.5, '#ffd45a');
    pill(c, -23, 12, 46, 22, 9, '#d8343f');
    orb(c, 0, 13, 23, 6.5, '#fbecc6', { line: 2 });
    ink(c, 'M-20 19L-13 31L-6 19L1 31L8 19L15 31L21 21', '#ffd45a', 2.4);
    pill(c, -24, 29, 48, 6, 3, '#b8742f');
    for (const side of [-1, 1]) {
      const hit = Math.max(0, p.sway * side) * 6;
      limb(c, side * 18, 8, side * 34, -6 + hit, 4, '#d8a463');
      orb(c, side * 35, -7 + hit, 5, 5, '#fff3d6');
    }
  },
  // Lực sĩ hắc diệu: búa khổng lồ giơ quá đầu, vân tím phát sáng.
  obsidian_hammer(c, p) {
    const y = drawChibiBase(c, {
      pose: p, skin: '#e0a374', suit: '#4c3a76', boots: '#33284a', iris: '#6a2fa8', mood: 'fierce', mouth: 'grin',
    });
    pill(c, -20, y - 20, 40, 8, 4, '#c9414b');
    drawRoundedPoly(c, [16, y - 17, 34, y - 26, 28, y - 12], 3, '#c9414b');
    curve(c, `M-10 ${y + 14}Q0 ${y + 20} 10 ${y + 14}L6 ${y + 23}L0 ${y + 19}L-6 ${y + 23}Z`, [-10, y + 14, 20, 9], '#5a2f22', { line: 1.4 });
    mouth(c, 0, y + 10, 'grin');
    swing(c, 0, y - 24, p.sway * 0.05 - 0.12, () => {
      limb(c, 24, 16, -6, y - 30, 7, '#9a6536');
      pill(c, -38, y - 49, 56, 27, 9, '#3d3260', { ink: LINE_COOL });
      for (const x of [-42, 14]) pill(c, x, y - 52, 11, 33, 4, '#7a62b0', { ink: LINE_COOL });
      halo(c, -10, y - 36, 17, '#c98bff', 0.8);
      ink(c, `M-28 ${y - 43}L-18 ${y - 36}L-22 ${y - 28}M-18 ${y - 36}L-2 ${y - 42}L8 ${y - 31}`, '#ecc4ff', 2.6);
    });
    orb(c, 23, 15, 6.5, 6.5, '#e0a374');
  },
  // Pháp sư đồng hồ: mũ nhọn rất cao gập đầu, râu ngắn, trượng vòng mặt trời.
  sun_dialer(c, p) {
    const y = drawChibiBase(c, { pose: p, skin: SKIN, suit: '#7a3fc0', boots: '#4a2a70', iris: '#b06a08', mood: 'sleepy', mouth: 'smile' });
    curve(c, `M-17 ${y + 9}Q-12 ${y + 12} 0 ${y + 10}Q12 ${y + 12} 17 ${y + 9}Q14 ${y + 24} 7 ${y + 22}Q4 ${y + 31} 0 ${y + 32}Q-4 ${y + 31} -7 ${y + 22}Q-14 ${y + 24} -17 ${y + 9}Z`, [-17, y + 9, 34, 23], '#f4f0fa', { line: 2 });
    mouth(c, 0, y + 10.5, 'smile');
    curve(c, `M-19 ${y - 14}Q-8 ${y - 30} -2 ${y - 44}Q6 ${y - 54} 22 ${y - 44}Q30 ${y - 38} 28 ${y - 30}Q20 ${y - 42} 10 ${y - 38}Q12 ${y - 26} 19 ${y - 14}Z`, [-19, y - 52, 48, 38], '#6a34ac');
    orb(c, 28, y - 28 + p.sway * 2, 4.5, 4.5, '#ffd45a');
    orb(c, 0, y - 13, 30, 6.5, '#8b4fd0');
    ink(c, `M-17 ${y - 17}Q0 ${y - 22} 17 ${y - 17}`, '#ffd45a', 3.4);
    starShape(c, 0, y - 30, 6.5, 2.8, 5, '#ffe14a', { line: 1.2 });
    twinkle(c, 8, y - 20, 3.4, '#ffe9a8');
    limb(c, 28, 34, 30, -8, 5, '#c99a3c');
    c.save();
    c.translate(31, -19);
    c.rotate(p.time * 0.7);
    starShape(c, 0, 0, 17, 11, 10, '#ffc23a', { line: 2 });
    c.restore();
    orb(c, 31, -19, 9, 9, '#fff3c4', { line: 1.6 });
    ink(c, 'M31 -19V-25M31 -19L35 -17', '#6a3a0a', 1.8);
    orb(c, 27, 13, 5.5, 5.5, SKIN);
  },
  // Nhóc gấu trúc đỏ thổi ống than: tóc lửa, ống bễ loe to phun lửa.
  ember_piper(c, p) {
    swing(c, -12, 24, p.sway * 0.12, () => {
      curve(c, 'M-10 22Q-36 16 -40 32Q-26 42 -10 32Z', [-40, 18, 32, 20], '#c2481f');
      ink(c, 'M-30 22q-4 6-1 12M-22 22q-4 6-1 12', '#ffd9a0', 3);
    });
    const y = drawChibiBase(c, {
      pose: p, skin: '#e46a2c', suit: '#6e3a30', boots: '#4a241c', iris: '#c9540a', mouth: 'o',
      behindHead: (hy) => {
        const f = p.sway * 3;
        curve(c, `M-20 ${hy - 2}Q-34 ${hy - 28} -18 ${hy - 30}Q-20 ${hy - 40} ${-10 + f} ${hy - 46}Q-8 ${hy - 32} 2 ${hy - 34}Q6 ${hy - 44} ${14 + f} ${hy - 52}Q16 ${hy - 36} 24 ${hy - 30}Q34 ${hy - 20} 20 ${hy - 2}Z`, [-34, hy - 52, 68, 50], '#ff8a1f');
        curve(c, `M-10 ${hy - 16}Q-12 ${hy - 28} ${-2 + f} ${hy - 34}Q0 ${hy - 26} 8 ${hy - 28}Q14 ${hy - 22} 10 ${hy - 14}Z`, [-12, hy - 34, 26, 20], '#ffd23f', { line: 0 });
      },
    });
    orb(c, 0, y + 9, 10, 7.5, '#fff1d8', { line: 1.2 });
    orb(c, 0, y + 6, 3, 2.3, '#3a2024', { line: 0 });
    swing(c, 4, y + 12, p.sway * 0.05, () => {
      limb(c, 3, y + 12, 30, y + 14, 7, '#b9803a');
      drawRoundedPoly(c, [26, y + 9, 42, y + 2, 42, y + 27, 26, y + 20], 4, '#d9a04a');
      orb(c, 42, y + 14.5, 5, 12.5, '#5a2f1a');
      const flick = p.breath * 2.5;
      halo(c, 49, y + 12, 17, '#ff9a24', 0.8);
      curve(c, `M43 ${y + 10}Q50 ${y - 2} ${56 + flick} ${y + 2}Q50 ${y + 8} 55 ${y + 12}Q52 ${y + 20} 43 ${y + 18}Z`, [43, y - 2, 13, 22], '#ff8a1f', { line: 1.4 });
      dot(c, 47, y + 13, 3.4, '#ffe36b');
    });
    orb(c, 15, y + 15, 5.5, 5.5, '#5a2b20');
  },
  // Cú đồng hồ huyền thoại: hai cánh bánh răng ánh kim giang rộng, kính một mắt.
  chronos_owl(c, p) {
    halo(c, 0, -2, 54, '#ffd76a', 0.45);
    for (const side of [-1, 1]) {
      swing(c, side * 14, 4, side * p.sway * 0.13, () => {
        for (let i = 0; i < 4; i++) {
          const ex = side * (50 - i * 4);
          const ey = -26 + i * 13;
          curve(c, `M${side * 10} ${-2 + i * 5}Q${side * 28} ${ey - 10} ${ex} ${ey}Q${side * 40} ${ey + 10} ${side * 12} ${12 + i * 5}Z`, [side < 0 ? -50 : 10, ey - 10, 40, 30], i % 2 ? '#ffd45a' : '#eaa320', { line: 2 });
        }
        starShape(c, side * 26, 2, 11, 7.5, 9, '#c98a1e', { line: 2 }, p.time * side);
        orb(c, side * 26, 2, 3.6, 3.6, '#fff0b0', { line: 1 });
      });
    }
    for (const side of [-1, 1]) for (const dx of [-4, 0, 4]) limb(c, side * 8, 29, side * 8 + dx, 35, 3, '#e07a24');
    orb(c, 0, 16, 19, 18, '#f0a92a');
    orb(c, 0, 19, 12.5, 12.5, '#fff0c2', { line: 1.4 });
    ink(c, 'M-7 14q3 4 7 0q4 4 7 0M-5 22q2.500 3.500 5 0q2.500 3.500 5 0', '#c98a1e', 1.6);
    const y = -13 - p.breath;
    for (const side of [-1, 1]) drawRoundedPoly(c, [side * 7, y - 16, side * 28, y - 34, side * 22, y - 4], 5, '#f4b52c');
    orb(c, 0, y, 25, 21, '#ffc23a');
    for (const side of [-1, 1]) orb(c, side * 10.5, y + 1, 11.5, 11.5, '#fff7e0', { line: 1.4 });
    drawGlossyEyes(c, 0, y + 1, 10.5, 7, { iris: '#12a39a', blink: p.blink });
    ink(c, `M-22 ${y - 10}Q-12 ${y - 18} -3 ${y - 8}M22 ${y - 10}Q12 ${y - 18} 3 ${y - 8}`, '#a5680c', 2.6);
    c.beginPath();
    c.arc(10.5, y + 1, 12.5, 0, Math.PI * 2);
    c.strokeStyle = '#eef3f8';
    c.lineWidth = 2.2;
    c.stroke();
    ink(c, `M21 ${y + 7}Q28 ${y + 16} 18 ${y + 22}`, '#c6d0dc', 1.4);
    drawRoundedPoly(c, [-5, y + 8, 5, y + 8, 0, y + 17], 2.500, '#e4701f');
    starShape(c, 0, y - 17, 6, 3, 8, '#eef3f8', { line: 1.2, ink: LINE_COOL });
  },
  // Golem đe: đầu là chiếc đe chữ T rộng, khe dung nham, chân lùn.
  magma_anvil(c, p) {
    halo(c, 0, -2, 52, '#ff8a1e', 0.55);
    for (const side of [-1, 1]) {
      orb(c, side * 13, 31 - Math.max(0, p.step * side) * 2, 10, 6, '#3f3140');
      orb(c, side * 30, 15 - p.sway * side * 2, 10, 11, '#5a4654');
      ink(c, `M${side * 26} ${11 - p.sway * side * 2}l${side * 5} 5l${side * 4} -2`, '#ff9d2b', 2.4);
    }
    drawRoundedPoly(c, [-19, 33, -14, 8, 14, 8, 19, 33], 5, '#5a4654');
    ink(c, 'M-3 14L-8 22L1 26L-3 33M6 16L10 24', '#ffb02e', 3);
    const y = -25 - p.breath;
    drawRoundedPoly(c, [-49, y - 2, -24, y - 9, 40, y - 9, 40, y + 9, 22, y + 15, 24, y + 36, -20, y + 36, -20, y + 17, -36, y + 12], 7, '#6b5566');
    curve(c, `M-24 ${y - 9}Q-18 ${y - 21} -6 ${y - 14}Q2 ${y - 25} 12 ${y - 15}Q24 ${y - 24} 30 ${y - 9}Z`, [-24, y - 25, 54, 16], '#ff8a1f', { line: 2 });
    orb(c, 3, y - 10, 15, 3.6, '#ffe36b', { line: 0, flat: true });
    drawGlossyEyes(c, 2, y + 16, 9.500, 6, { iris: '#ff7a10', sclera: '#fff0b8', mood: 'fierce', blink: p.blink, lid: '#6b5566' });
    mouth(c, 2, y + 27, 'grin');
    ink(c, `M-36 ${y + 3}l9 4 -3 6M31 ${y - 2}l-6 8 7 5`, '#ff9d2b', 2.6);
    for (const [x, k] of [[-34, 0], [30, 1], [4, 2]] as const) {
      const rise = (p.time * 11 + k * 7) % 18;
      orb(c, x + p.sway * 2, y - 20 - rise, 3.4 - rise * 0.1, 3.4 - rise * 0.1, '#ffb02e', { line: 1.2, flat: true });
    }
  },
  // Kỵ sĩ bạc: mũ giáp đầu ngựa như quân Mã, bờm đỏ, kiếm và khiên.
  silver_gambit(c, p) {
    cape(c, p, '#c8323f', '#ffd45a', 30);
    swing(c, 27, 14, p.sway * 0.05, () => {
      drawRoundedPoly(c, [26, -42, 33, -47, 36, -38, 31, 12, 23, 10], 3, '#eaf2fa', { ink: LINE_COOL });
      pill(c, 17, 9, 22, 6, 3, '#ffc53d');
      limb(c, 27, 15, 26, 24, 4.5, '#8a5a30');
    });
    const y = drawChibiBase(c, {
      pose: p, skin: '#d5e0ec', suit: '#aebdce', boots: '#66758a', headless: true,
      behindHead: (hy) => {
        swing(c, 8, hy - 18, p.sway * 0.09, () => curve(c, `M-4 ${hy - 34}Q30 ${hy - 40} 34 ${hy - 6}Q36 ${hy + 8} 44 ${hy + 10}Q26 ${hy + 20} 20 ${hy - 2}Z`, [-4, hy - 38, 48, 52], '#e4483f'));
      },
    });
    curve(c, `M-20 ${y + 12}Q-24 ${y - 2} -31 ${y - 6}Q-36 ${y - 16} -22 ${y - 19}Q-12 ${y - 25} -10 ${y - 30}L-6 ${y - 45}L3 ${y - 29}L11 ${y - 43}L16 ${y - 24}Q27 ${y - 10} 22 ${y + 10}Q2 ${y + 23} -20 ${y + 12}Z`, [-34, y - 45, 60, 65], '#dde8f4', { ink: LINE_COOL });
    orb(c, -28, y - 11, 3, 3.6, '#5a6a80', { line: 0 });
    pill(c, -15, y - 10, 33, 18, 8, '#2a3448', { ink: LINE_COOL, line: 1.8, flat: true });
    drawGlossyEyes(c, 2, y - 1, 8, 5, { iris: '#1ec7c0', mood: 'cool', blink: p.blink, lid: '#2a3448', ink: '#dff6ff' });
    ink(c, `M-18 ${y + 13}Q0 ${y + 20} 18 ${y + 12}M3 ${y - 29}L6 ${y - 12}`, '#ffc53d', 2.4);
    curve(c, 'M-40 2Q-27 -3 -12 2Q-12 22 -26 34Q-40 22 -40 2Z', [-40, -2, 28, 36], '#1f9a92', { ink: LINE_COOL });
    miniDie(c, -26, 14, 14, 5);
    twinkle(c, 32, -36, 5.5);
  },
};

// ---------------------------------------------------------------- Thần Thoại & biến thể

interface RookStyle { stone: string; door: string; cloud: string; bolt: string; glow: string; cape: string; hem: string }
const rook = (s: RookStyle, blood: boolean): Art => (c, p) => {
  runeRing(c, p, s.glow);
  cape(c, p, s.cape, s.hem, 44);
  if (blood) {
    for (const side of [-1, 1]) {
      limb(c, side * 38, 20, side * 42, -44, 3.5, '#5a2a30');
      curve(c, `M${side * 42} -44Q${side * 56} ${-40 + p.sway * 3} ${side * 55} -18L${side * 49} -24L${side * 42} -16Z`, [side < 0 ? -56 : 42, -44, 14, 28], '#e4343f', { line: 2 });
    }
  } else {
    for (const [x, y, r] of [[-36, -26, 11], [36, -30, 10], [-26, -38, 12], [26, -40, 11]] as const) {
      orb(c, x + p.sway * 2, y, r, r * 0.82, s.cloud, { ink: LINE_COOL, line: 2 });
    }
  }
  const y = drawChibiBase(c, { pose: p, skin: '#ffd5aa', suit: s.stone, boots: darken(s.stone, 0.4), iris: s.glow, mood: 'fierce', mouth: 'smirk' });
  // Ngực giáp khắc cửa thành.
  curve(c, 'M-7 32V20Q-7 13 0 13Q7 13 7 20V32Z', [-7, 13, 14, 19], s.door, { line: 1.6 });
  for (const side of [-1, 1]) {
    orb(c, side * 19, 9, 11, 9, s.stone, { ink: LINE_COOL });
    dot(c, side * 19, 9, 3, s.bolt);
  }
  // Mũ tháp canh có lỗ châu mai.
  drawRoundedPoly(c, [-25, y - 8, -27, y - 36, -16, y - 36, -16, y - 29, -6, y - 29, -6, y - 39, 6, y - 39, 6, y - 29, 16, y - 29, 16, y - 36, 27, y - 36, 25, y - 8, 14, y - 15, -14, y - 15], 2.500, s.stone, { ink: LINE_COOL });
  ink(c, `M-25 ${y - 18}Q0 ${y - 25} 25 ${y - 18}`, s.hem, 3);
  ink(c, `M-18 ${y - 25}h9M9 ${y - 25}h9`, darken(s.stone, 0.4), 1.4);
  if (blood) {
    for (const side of [-1, 1]) curve(c, `M${side * 23} ${y - 20}Q${side * 46} ${y - 22} ${side * 42} ${y - 48}Q${side * 35} ${y - 32} ${side * 23} ${y - 32}Z`, [side < 0 ? -46 : 23, y - 48, 23, 28], '#f4e4c4', { line: 2 });
  }
  halo(c, 0, y - 47, 15, s.bolt, 0.8);
  swing(c, 0, y - 39, p.sway * 0.1, () => drawRoundedPoly(c, [5, y - 60, -10, y - 47, -2, y - 47, -6, y - 36, 11, y - 51, 3, y - 51, 10, y - 60], 1.5, s.bolt, { line: 2 }));
  ink(c, `M-46 ${-6 + p.sway * 4}l8 5 -6 5 9 6M45 ${-2 - p.sway * 4}l-7 6 6 4 -8 7`, s.bolt, 2.6);
};

interface KingStyle { fur: string; robe: string; ice: string; iris: string; glow: string; aurora: boolean }
const king = (s: KingStyle): Art => (c, p) => {
  runeRing(c, p, s.glow);
  if (s.aurora) {
    for (const [color, k] of [['#52f0a8', 1], ['#b06bff', -1]] as const) {
      const w = p.sway * 6 * k;
      curve(c, `M${k * 4} -8Q${k * 44} ${-30 + w} ${k * 52} ${-2 + w}Q${k * 40} 6 ${k * 50} ${30 - w}Q${k * 30} 18 ${k * 10} 26Z`, [k < 0 ? -52 : 0, -30, 52, 60], color, { line: 2, ink: LINE_COOL });
    }
  }
  cape(c, p, s.robe, '#f4fdff', 40);
  const y = drawChibiBase(c, { pose: p, skin: '#f6d4c2', suit: s.robe, boots: darken(s.robe, 0.4), iris: s.iris, mood: 'cool', mouth: 'flat' });
  // Cổ lông thú.
  for (const [x, r] of [[-18, 8], [-9, 9], [0, 9.500], [9, 9], [18, 8]] as const) orb(c, x, 10 + Math.abs(x) * -0.18, r, r * 0.8, s.fur, { line: 1.6, ink: LINE_COOL });
  curve(c, `M-15 ${y + 8}Q-8 ${y + 13} 0 ${y + 9}Q8 ${y + 13} 15 ${y + 8}Q14 ${y + 25} 6 ${y + 24}L0 ${y + 36}L-6 ${y + 24}Q-14 ${y + 25} -15 ${y + 8}Z`, [-15, y + 8, 30, 28], '#f2fbff', { line: 2, ink: LINE_COOL });
  mouth(c, 0, y + 10, 'flat');
  if (s.aurora) {
    // Vương miện gạc nai pha lê.
    for (const side of [-1, 1]) {
      limb(c, side * 14, y - 20, side * 30, y - 46, 5, s.ice, LINE_COOL);
      limb(c, side * 22, y - 33, side * 40, y - 35, 4, s.ice, LINE_COOL);
      limb(c, side * 28, y - 43, side * 25, y - 54, 3.5, s.ice, LINE_COOL);
      twinkle(c, side * 40, y - 35, 5);
    }
    drawRoundedPoly(c, [-18, y - 15, -10, y - 30, 0, y - 22, 10, y - 30, 18, y - 15], 2, s.ice, { ink: LINE_COOL });
  } else {
    drawRoundedPoly(c, [-23, y - 13, -31, y - 44, -13, y - 31, 0, y - 55, 13, y - 31, 31, y - 44, 23, y - 13], 2.500, s.ice, { ink: LINE_COOL });
    ink(c, `M0 ${y - 46}V${y - 30}M-23 ${y - 34}L-17 ${y - 24}M23 ${y - 34}L17 ${y - 24}`, '#ffffff', 2);
  }
  pill(c, -23, y - 19, 46, 8, 4, '#ffd45a');
  orb(c, 0, y - 15, 4.4, 4.4, s.iris, { line: 1.2 });
  limb(c, 31, 34, 34, -12, 5, '#bcdcf2', LINE_COOL);
  halo(c, 35, -26, 18 + Math.sin(p.time * BEAT) * 3, s.glow, 0.85);
  drawRoundedPoly(c, [35, -44, 46, -27, 35, -10, 24, -27], 3, s.ice, { ink: LINE_COOL });
  twinkle(c, 32, -31, 6 + Math.sin(p.time * BEAT * 2) * 2.5);
  orb(c, 31, 12, 5.5, 5.5, '#f6d4c2');
  for (let i = 0; i < 4; i++) {
    const a = p.time + i * 1.6;
    twinkle(c, Math.cos(a) * 45, -10 + Math.sin(a) * 26, 4, '#eafcff');
  }
};

interface AlchemyStyle { aura: string; ray: string; disc: string; cape: string; suit: string; trim: string; brew: string }
const alchemist = (s: AlchemyStyle): Art => (c, p) => {
  runeRing(c, p, s.aura);
  // Vành nhật thực phía sau.
  halo(c, 0, -20, 54 + Math.sin(p.time * BEAT) * 3, s.aura, 0.8);
  c.save();
  c.translate(0, -20);
  c.rotate(p.time * 0.25);
  starShape(c, 0, 0, 46, 33, 14, s.ray, { line: 2 });
  c.restore();
  orb(c, 0, -20, 31, 31, s.disc, { line: 2.4 });
  cape(c, p, s.cape, '#ffd45a', 36);
  const y = drawChibiBase(c, { pose: p, skin: '#e9ae7e', suit: s.suit, boots: darken(s.cape, 0.3), iris: s.aura, mood: 'bright', mouth: 'smirk' });
  drawRoundedPoly(c, [-8, 7, 8, 7, 11, 32, -11, 32], 3, s.cape, { line: 1.6 });
  starShape(c, 0, 18, 6, 3, 8, '#ffd45a', { line: 1.1 });
  curve(c, `M-22 ${y - 10}Q-22 ${y - 30} 0 ${y - 31}Q22 ${y - 30} 22 ${y - 10}Q12 ${y - 18} 0 ${y - 14}Q-12 ${y - 18} -22 ${y - 10}Z`, [-22, y - 31, 44, 21], s.cape);
  orb(c, 0, y - 34, 8, 8, s.trim);
  for (const side of [-1, 1]) drawRoundedPoly(c, [side * 7, y - 30, side * 26, y - 46, side * 18, y - 24], 2.500, '#ffd45a', { line: 2 });
  ink(c, `M-20 ${y - 19}Q0 ${y - 27} 20 ${y - 19}`, '#ffd45a', 3);
  dot(c, 0, y - 22, 3.4, '#2fd0c2');
  // Bình giả kim sủi bọt.
  swing(c, 28, 6, p.sway * 0.12, () => {
    pill(c, 24, -12, 10, 16, 3, '#dff4ff', { ink: LINE_COOL });
    pill(c, 23, -18, 12, 7, 2, '#9a6536');
    orb(c, 29, 14, 15, 15, '#cdefff', { ink: LINE_COOL });
    curve(c, 'M17 14Q29 8 41 14Q40 27 29 27Q18 27 17 14Z', [17, 9, 24, 18], s.brew, { line: 0 });
    halo(c, 29, 18, 17 + Math.sin(p.time * BEAT * 2) * 2.5, s.brew, 0.7);
    twinkle(c, 23, 8, 4.5);
    // Bọt khí nổi lên khỏi miệng bình.
    for (let i = 0; i < 3; i++) {
      const k = (p.time / 1.3 + i / 3) % 1;
      c.globalAlpha = Math.sin(k * Math.PI);
      dot(c, 29 + Math.sin(k * 7 + i * 2) * 3, -19 - k * 17, 1.4 + (i % 2), lighten(s.brew, 0.35));
    }
    c.globalAlpha = 1;
  });
  orb(c, -30, -2 - p.sway * 3, 6, 6, '#7ff0d8', { line: 1.6, ink: LINE_COOL });
  orb(c, -37, 13 + p.sway * 3, 4, 4, '#ffd45a', { line: 1.4 });
};

const moonAlchemist: Art = (c, p) => {
  runeRing(c, p, '#b8c8ff');
  halo(c, 0, -18, 56, '#c9d8ff', 0.75);
  // Trăng khuyết bạc khổng lồ.
  curve(c, 'M6 -58A40 40 0 1 0 45 -2A31 31 0 1 1 6 -58Z', [-34, -58, 80, 76], '#e6eeff', { ink: LINE_COOL });
  cape(c, p, '#34417e', '#d9e4ff', 38);
  const y = -11 - p.breath * 1.1;
  curve(c, `M-30 ${y + 14}Q-34 ${y - 22} -12 ${y - 30}Q4 ${y - 46} 22 ${y - 44}Q14 ${y - 36} 22 ${y - 24}Q34 ${y - 6} 30 ${y + 14}Z`, [-34, y - 46, 68, 60], '#4a5aa8', { ink: LINE_COOL });
  drawChibiBase(c, { pose: p, skin: '#f4d8c8', suit: '#dbe4f6', boots: '#28305c', iris: '#5b5fe0', mood: 'cool', mouth: 'smile' });
  curve(c, `M-22 ${y - 2}Q-24 ${y - 24} 2 ${y - 22}Q22 ${y - 20} 23 ${y - 2}Q8 ${y - 16} -2 ${y - 9}Q-10 ${y - 16} -22 ${y - 2}Z`, [-24, y - 24, 47, 22], '#eef4ff', { line: 1.6, ink: LINE_COOL });
  drawRoundedPoly(c, [0, y - 30, 6, y - 24, 0, y - 18, -6, y - 24], 1.5, '#7ef0ff', { line: 1.4, ink: LINE_COOL });
  drawRoundedPoly(c, [-7, 9, 7, 9, 10, 32, -10, 32], 3, '#34417e', { line: 1.6 });
  curve(c, 'M3 13A7 7 0 1 0 6 25A5.500 5.500 0 1 1 3 13Z', [-7, 13, 14, 14], '#ffe9a0', { line: 1.1 });
  // Đèn trăng treo trượng.
  limb(c, 28, 34, 31, -24, 4.5, '#c6d0e4', LINE_COOL);
  ink(c, 'M31 -24Q42 -32 43 -18', '#c6d0e4', 3.5);
  swing(c, 43, -18, p.sway * 0.25, () => {
    halo(c, 43, -5, 18, '#d6f6ff', 0.9);
    drawRoundedPoly(c, [37, -14, 49, -14, 52, 2, 43, 7, 34, 2], 3, '#bff4ff', { ink: LINE_COOL, line: 2 });
    pill(c, 36, -18, 14, 6, 2, '#8a96b8', { ink: LINE_COOL });
    twinkle(c, 43, -4, 7);
  });
  orb(c, 29, 12, 5.5, 5.5, '#f4d8c8');
  for (const [x, ty, r] of [[-42, -24, 5], [-34, -40, 3.5], [-46, 6, 4]] as const) twinkle(c, x, ty + p.sway * 3, r, '#fff6c0');
};

const sovereign: Art = (c, p) => {
  runeRing(c, p, '#ff5a66');
  halo(c, 0, -6, 56, '#ff6a6a', 0.45);
  // Ba xúc xắc vệ tinh luôn bay sau lưng để không che mặt.
  for (let i = 0; i < 3; i++) {
    const a = p.time * 1.4 + i * 2.1;
    miniDie(c, Math.cos(a) * 45, -6 + Math.sin(a) * 20, 10, 1 + i * 2, a);
  }
  cape(c, p, '#b3182c', '#ffd45a', 44);
  const y = drawChibiBase(c, { pose: p, skin: '#ffd0a4', suit: '#7c1428', boots: '#4a0f1c', iris: '#c0182c', mood: 'fierce', mouth: 'smirk' });
  for (const [x, r] of [[-17, 8], [-6, 9], [6, 9], [17, 8]] as const) orb(c, x, 9, r, r * 0.72, '#fff8ec', { line: 1.6 });
  for (const x of [-13, 0, 13]) dot(c, x, 10, 1.6, '#3a2024');
  miniDie(c, 0, 23, 17, 6);
  drawRoundedPoly(c, [-24, y - 13, -32, y - 43, -13, y - 30, 0, y - 50, 13, y - 30, 32, y - 43, 24, y - 13], 2.500, '#ffc93c');
  pill(c, -25, y - 20, 50, 9, 4, '#e69a10');
  for (const [x, ty, color] of [[-32, y - 43, '#ff4a5a'], [0, y - 51, '#4ac6f5'], [32, y - 43, '#ff4a5a']] as const) orb(c, x, ty, 4.8, 4.8, color, { line: 1.6 });
  drawRoundedPoly(c, [0, y - 22, 6, y - 16, 0, y - 10, -6, y - 16], 1.5, '#ff4a5a', { line: 1.4 });
  // Quyền trượng xúc xắc khổng lồ.
  limb(c, -30, 34, -33, -6, 6, '#ffc93c');
  swing(c, -33, -10, p.sway * 0.1, () => miniDie(c, -36, -20 + p.breath * 1.5, 27, 5, -0.15));
  orb(c, -30, 12, 6, 6, '#ffd0a4');
};

const dragonSovereign: Art = (c, p) => {
  runeRing(c, p, '#ffd24a');
  halo(c, 0, -8, 58, '#ffc23a', 0.6);
  // Cánh rồng và đuôi.
  for (const side of [-1, 1]) {
    swing(c, side * 12, 4, side * p.sway * 0.14, () => {
      curve(c, `M${side * 10} 6Q${side * 22} -30 ${side * 54} -36Q${side * 46} -24 ${side * 52} -14Q${side * 40} -16 ${side * 42} 0Q${side * 30} -6 ${side * 30} 12Q${side * 20} 6 ${side * 10} 18Z`, [side < 0 ? -54 : 10, -36, 44, 54], '#d8343f');
      ink(c, `M${side * 12} 6Q${side * 26} -22 ${side * 53} -35M${side * 14} 7L${side * 42} 0M${side * 14} 8L${side * 30} 12`, '#ffd45a', 2.4);
    });
  }
  swing(c, 10, 28, p.sway * 0.12, () => {
    curve(c, 'M8 24Q30 40 44 24Q46 18 42 14L54 12L50 26Q40 44 8 33Z', [8, 12, 46, 30], '#f0a51e');
  });
  const y = drawChibiBase(c, { pose: p, skin: '#ffd0a4', suit: '#e8a016', boots: '#8a4a08', iris: '#e0480c', mood: 'fierce', mouth: 'fang' });
  ink(c, 'M-11 10q5 6 11 0q6 6 11 0M-12 18q6 6 12 0q6 6 12 0', '#fff0b0', 2);
  miniDie(c, 0, 25, 15, 6);
  // Mũ đầu rồng có sừng gạc.
  for (const side of [-1, 1]) {
    curve(c, `M${side * 13} ${y - 24}Q${side * 22} ${y - 46} ${side * 40} ${y - 50}Q${side * 31} ${y - 42} ${side * 32} ${y - 32}L${side * 44} ${y - 30}Q${side * 32} ${y - 22} ${side * 20} ${y - 17}Z`, [side < 0 ? -44 : 13, y - 50, 31, 33], '#fff2cc', { line: 2 });
  }
  curve(c, `M-25 ${y - 5}Q-27 ${y - 33} 0 ${y - 36}Q27 ${y - 33} 25 ${y - 5}L18 ${y - 12}Q9 ${y - 7} 0 ${y - 13}Q-9 ${y - 7} -18 ${y - 12}Z`, [-26, y - 36, 52, 31], '#f5b21f');
  for (const side of [-1, 1]) {
    orb(c, side * 11, y - 23, 5, 4.4, '#fff7c8', { line: 1.4 });
    dot(c, side * 11, y - 23, 2.2, '#c0182c');
    drawRoundedPoly(c, [side * 12, y - 12, side * 7, y - 11, side * 10, y - 3], 1, '#fff8ea', { line: 1.1 });
  }
  drawRoundedPoly(c, [0, y - 45, 7, y - 35, 0, y - 27, -7, y - 35], 1.5, '#ff4a5a', { line: 1.6 });
  limb(c, -30, 34, -33, -6, 6, '#b3182c');
  miniDie(c, -36, -18 + p.breath * 1.5, 24, 6, -0.15);
  halo(c, -36, -18, 20, '#ffd45a', 0.5);
  orb(c, -30, 12, 6, 6, '#ffd0a4');
  for (let i = 0; i < 4; i++) {
    const a = p.time * 1.2 + i * 1.57;
    twinkle(c, Math.cos(a) * 47, -6 + Math.sin(a) * 30, 5, '#ffe9a0');
  }
};

const myths: Record<string, Art> = {
  myth_tempest_rook: rook({ stone: '#c3d2ec', door: '#34416a', cloud: '#7385b4', bolt: '#ffe14a', glow: '#4aa8ff', cape: '#33509c', hem: '#bfe8ff' }, false),
  myth_tempest_rook_blood: rook({ stone: '#5c2a38', door: '#2a0d16', cloud: '#7a2430', bolt: '#ff6a4a', glow: '#ff3f4e', cape: '#a3121f', hem: '#ffb45a' }, true),
  myth_glacier_king: king({ fur: '#f4fbff', robe: '#3a86da', ice: '#8fe4ff', iris: '#1668c8', glow: '#8fe4ff', aurora: false }),
  myth_glacier_king_aurora: king({ fur: '#f2fff8', robe: '#3a2f7c', ice: '#a8ffe0', iris: '#0f9a72', glow: '#63f5b4', aurora: true }),
  myth_solar_alchemist: alchemist({ aura: '#e89a10', ray: '#ffb82a', disc: '#5a2a5c', cape: '#c2392f', suit: '#f3e2bd', trim: '#ffd45a', brew: '#ff9a24' }),
  myth_alch_azure: alchemist({ aura: '#2fc8f0', ray: '#7fe4ff', disc: '#16306a', cape: '#1f5fb8', suit: '#eaf6ff', trim: '#bff4ff', brew: '#3ae0c8' }),
  myth_rook_silver: rook({ stone: '#eef3fa', door: '#5a6680', cloud: '#c4cede', bolt: '#fff6a8', glow: '#b8a0ff', cape: '#6d5aa8', hem: '#ffffff' }, false),
  myth_solar_alchemist_moon: moonAlchemist,
  myth_dice_sovereign: sovereign,
  myth_dice_sovereign_dragon: dragonSovereign,
};

const UNIT_ART: Record<string, Art> = { ...units, ...myths };

export const UNIT_ART_IDS = Object.keys(UNIT_ART);
export const BASE_ART_IDS = Object.keys(units);
export const MYTH_ART_IDS = Object.keys(myths);

/** `artId` = id đơn vị hoặc id skin Thần Thoại. Squash-stretch theo nhịp thở quanh chân. */
export function drawUnit(c: Ctx, artId: string, pose: Pose = REST, shadow = true): void {
  if (shadow) drawContactShadow(c, artId.startsWith('myth') ? 34 : 27);
  c.save();
  c.translate(0, GROUND);
  c.scale(1 - pose.breath * 0.012, 1 + pose.breath * 0.018);
  c.translate(0, -GROUND);
  (UNIT_ART[artId] ?? UNIT_ART.pebble_sling!)(c, pose);
  c.restore();
}

// ---------------------------------------------------------------- Cache

const spriteCache = new Map<string, HTMLCanvasElement>();

function render(key: string, px: number, span: number, paintFn: (c: Ctx) => void): HTMLCanvasElement {
  let canvas = spriteCache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    c.translate(px / 2, px / 2);
    c.scale(px / span, px / span);
    if (span === SPRITE_SPAN) c.translate(0, SPRITE_LIFT);
    paintFn(c);
    spriteCache.set(key, canvas);
  }
  return canvas;
}

/** Số khung hình một vòng thở / đung đưa được cache cho bàn cờ. */
export const FRAMES = 8;

function framePose(frame: number, blink: boolean): Pose {
  const a = (frame / FRAMES) * Math.PI * 2;
  return { sway: Math.sin(a), breath: Math.cos(a), blink, step: 0, time: (frame / FRAMES) * 2.6 };
}

/** Khung hình ứng với giây `t` (lệch theo `seed`). frame < 0 = đứng yên. */
export function frameAt(t: number, seed: number): { frame: number; blink: boolean } {
  return { frame: Math.floor((((t * 0.42 + seed * 0.137) % 1) + 1) % 1 * FRAMES), blink: poseAt(t, seed).blink };
}

/** Sprite bàn cờ: không kèm bóng tiếp xúc (sân tự vẽ bóng để quân nảy được). */
export function unitSprite(artId: string, px: number, frame = -1, blink = false): HTMLCanvasElement {
  return render(`u:${artId}:${px}:${frame}:${blink ? 1 : 0}`, px, SPRITE_SPAN, (c) => drawUnit(c, artId, frame < 0 ? REST : framePose(frame, blink), false));
}

export function enemySprite(enemyId: string, kind: string, px: number, frame = -1, blink = false): HTMLCanvasElement {
  return render(`e:${enemyId}:${px}:${frame}:${blink ? 1 : 0}`, px, SPRITE_SPAN, (c) => {
    const pose = frame < 0 ? REST : { ...framePose(frame, blink), step: Math.sin((frame / FRAMES) * Math.PI * 2) };
    drawEnemy(c, enemyId, kind, pose, false);
  });
}

export function iconSprite(name: IconName, px: number): HTMLCanvasElement {
  return render(`i:${name}:${px}`, px, 84, (c) => drawIcon(c, name));
}

export function dieSprite(face: number, px: number, skin = 'dice_ivory'): HTMLCanvasElement {
  return render(`d:${skin}:${face}:${px}`, px, 118, (c) => {
    c.translate(-50, -46);
    paintShapes(c, dieShapes(skin, face));
  });
}

/** Xóa cache khi đổi kích thước sân để không phình bộ nhớ. */
export function clearSpriteCache(): void {
  spriteCache.clear();
}

const urlCache = new Map<string, string>();

function toUrl(key: string, build: () => HTMLCanvasElement): string {
  let url = urlCache.get(key);
  if (!url) urlCache.set(key, (url = build().toDataURL()));
  return url;
}

let mythicLook: Record<string, string> = {};
/** Skin Thần Thoại đang mặc, để Sổ Tay / thẻ bài / HUD hiện đúng ngoại hình. */
export function setMythicLook(look: Record<string, string>): void {
  mythicLook = look;
}

/** Ảnh thẻ UI: cùng nét vẽ với bàn cờ, thêm bóng tiếp xúc. */
export function unitIconUrl(unitId: string, px = 128): string {
  const artId = mythicLook[unitId] ?? unitId;
  return toUrl(`u:${artId}:${px}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    c.translate(px / 2, px / 2);
    c.scale(px / SPRITE_SPAN, px / SPRITE_SPAN);
    c.translate(0, SPRITE_LIFT);
    drawUnit(c, artId);
    return canvas;
  });
}

export function iconUrl(name: IconName, px = 96): string {
  return toUrl(`i:${name}:${px}`, () => iconSprite(name, px));
}
