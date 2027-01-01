// 18 đơn vị + quái vẽ 3 lớp (bóng tiếp xúc · khối viền đậm · specular + phụ kiện).
// Không gian vẽ: tâm (0,0), mặt đất y ≈ 34, khung ±56. Dùng chung cho bàn cờ và mọi thẻ UI.
import { DICE_RED, INK } from './palette.ts';
import { ball, box, eyes, gloss, glow, oval, paint, poly, rod, star, stroke, type Ctx } from './draw.ts';
import { drawDie, drawIcon, type IconName } from './icons.ts';
import { dieShapes, paintShapes } from './skins.ts';

export const SPRITE_SPAN = 112;

const SKIN = '#f6c79a';

/** Thân lính chibi dùng chung: chân, áo, đầu. */
function trooper(c: Ctx, tunic: string, skin = SKIN): void {
  oval(c, -11, 32, 9, 6, '#6b4226');
  oval(c, 11, 32, 9, 6, '#6b4226');
  poly(c, [-18, 30, -14, 2, 14, 2, 18, 30], tunic);
  ball(c, 0, -10, 17, skin);
  eyes(c, 0, -8, 6.5);
  gloss(c, -8, -17, 4, 2.5);
}

const UNIT_ART: Record<string, (c: Ctx) => void> = {
  pebble_sling(c) {
    trooper(c, '#5fa65a');
    poly(c, [-19, -13, -12, -30, 2, -35, 17, -26, 19, -12, 0, -21], '#3f7d45');
    rod(c, 22, 30, 22, 2, 7, '#a96a35');
    rod(c, 22, 4, 12, -18, 6, '#a96a35');
    rod(c, 22, 4, 36, -18, 6, '#a96a35');
    stroke(c, INK, 3, () => { c.moveTo(12, -18); c.quadraticCurveTo(24, -2, 36, -18); });
    ball(c, 24, -10, 9, '#a7b0b8');
    gloss(c, 21, -13, 3, 2);
  },
  tin_halberd(c) {
    rod(c, 24, 34, 24, -30, 6, '#9a6536');
    poly(c, [24, -52, 35, -34, 24, -24, 13, -34], '#dfe7ee');
    poly(c, [27, -28, 43, -24, 36, -10, 27, -16], '#aebbc6');
    gloss(c, 21, -40, 3, 7);
    trooper(c, '#5b7fa8');
    box(c, -19, -32, 38, 18, 8, '#c3ced8');
    box(c, -23, -18, 46, 7, 3, '#8e9dab');
    box(c, -4, -40, 8, 10, 3, '#dfe7ee');
    gloss(c, -10, -27, 6, 3);
    oval(c, -18, 14, 11, 14, '#8e9dab');
    ball(c, -18, 14, 4, '#e8eef3', 2);
  },
  copper_digger(c) {
    rod(c, -30, 26, -16, -24, 6, '#8a5a30');
    stroke(c, INK, 13, () => { c.moveTo(-36, -14); c.quadraticCurveTo(-18, -40, 6, -26); });
    stroke(c, '#e07b39', 7, () => { c.moveTo(-36, -14); c.quadraticCurveTo(-18, -40, 6, -26); });
    trooper(c, '#b5652f');
    c.beginPath();
    c.arc(0, -15, 19, Math.PI, Math.PI * 2);
    c.closePath();
    paint(c, '#ffd23f');
    box(c, -23, -18, 46, 7, 3, '#e8a317');
    ball(c, 0, -25, 7, '#fff7c2');
    glow(c, 0, -25, 16, 'rgba(255,245,170,0.75)');
    poly(c, [12, 30, 8, 18, 18, 8, 30, 12, 36, 26, 28, 34], '#ffcf33');
    gloss(c, 18, 15, 4, 3);
  },
  chime_scout(c) {
    trooper(c, '#2f9c95');
    poly(c, [-34, -14, 0, -42, 34, -14, 0, -6], '#e9c46a');
    stroke(c, '#a97f2c', 2.5, () => { c.moveTo(0, -40); c.lineTo(-18, -13); c.moveTo(0, -40); c.lineTo(18, -13); c.moveTo(0, -40); c.lineTo(0, -8); });
    gloss(c, -12, -25, 7, 3);
    rod(c, 20, 30, 28, -2, 5, '#9a6536');
    c.beginPath();
    c.moveTo(18, 14);
    c.quadraticCurveTo(20, -6, 29, -6);
    c.quadraticCurveTo(38, -6, 40, 14);
    c.closePath();
    paint(c, '#dfe6ec');
    ball(c, 29, 17, 4, '#aeb9c4', 2);
    gloss(c, 24, 2, 3, 5);
    stroke(c, '#ffffff', 3, () => { c.arc(29, 6, 17, -0.5, 0.4); });
  },
  frost_prism(c) {
    glow(c, 0, -6, 42, 'rgba(140,235,255,0.75)');
    oval(c, 0, 28, 22, 8, '#7b93a6');
    poly(c, [0, -44, 22, -16, 14, 14, 0, 22, -14, 14, -22, -16], '#49d2f2');
    poly(c, [0, -44, 22, -16, 0, -8, -22, -16], '#c9f7ff', 2.4);
    poly(c, [0, -8, 22, -16, 14, 14, 0, 22], '#1f9fd0', 2.4);
    poly(c, [-36, -2, -28, -20, -21, -2, -29, 10], '#9defff', 2.8);
    poly(c, [34, 8, 28, -10, 40, -18, 44, 0], '#9defff', 2.8);
    gloss(c, -10, -20, 4, 13, 0.9);
    eyes(c, 0, 0, 6);
  },
  bolt_gear(c) {
    c.beginPath();
    for (let i = 0; i < 32; i++) {
      const r = i % 4 < 2 ? 34 : 26;
      const a = (i / 32) * Math.PI * 2;
      c[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, -2 + Math.sin(a) * r);
    }
    c.closePath();
    paint(c, '#3d7bd9');
    ball(c, 0, -2, 19, '#8fd0ff');
    poly(c, [5, -34, -15, 2, -2, 2, -9, 28, 17, -10, 4, -10, 13, -34], '#ffe14a');
    gloss(c, -18, -20, 8, 4);
    oval(c, -18, 33, 9, 5, '#4a5a70');
    oval(c, 18, 33, 9, 5, '#4a5a70');
  },
  mortar_pigeon(c) {
    rod(c, -4, -4, 22, -32, 17, '#4d5866');
    oval(c, 24, -34, 10, 8, '#222a33', 3, 0.75);
    oval(c, -2, 12, 26, 21, '#9fb2c6');
    ball(c, -18, -8, 16, '#b7c8da');
    poly(c, [-32, -10, -47, -4, -31, 1], '#ffa62b');
    ball(c, -22, -12, 4.5, '#fff', 2);
    ball(c, -23, -12, 2.2, INK, 0);
    poly(c, [-6, 8, 18, 2, 34, 18, 12, 24], '#7990a8');
    rod(c, -10, 30, -12, 38, 4, '#ff9b2b');
    rod(c, 8, 30, 8, 38, 4, '#ff9b2b');
    gloss(c, -22, -18, 5, 3);
    gloss(c, -8, 2, 8, 4);
  },
  banner_drummer(c) {
    rod(c, 24, -2, 24, -46, 4, '#8a5a30');
    poly(c, [24, -46, 46, -40, 24, -30], '#ffb01f', 2.6);
    ball(c, -2, -24, 14, SKIN);
    eyes(c, -2, -23, 5);
    box(c, -17, -42, 30, 10, 5, '#d8343f');
    box(c, -27, -5, 52, 35, 12, '#c4452f');
    oval(c, -1, -5, 26, 10, '#f6e4bd');
    stroke(c, '#ffd66b', 3.5, () => { for (let x = -23; x < 22; x += 14) { c.moveTo(x, 3); c.lineTo(x + 7, 24); c.lineTo(x + 14, 3); } });
    box(c, -28, 22, 54, 8, 4, '#b8742f', 2.6);
    rod(c, -36, -26, -14, -8, 5, '#c99256');
    rod(c, 32, -18, 10, -7, 5, '#c99256');
    ball(c, -36, -26, 5, '#fff3d6');
    ball(c, 32, -18, 5, '#fff3d6');
    gloss(c, -18, 6, 4, 9);
  },
  obsidian_hammer(c) {
    oval(c, 14, 31, 10, 6, '#3a2c52');
    poly(c, [2, 30, 6, 2, 28, 2, 32, 30], '#6d4aa0');
    ball(c, 18, -6, 13, SKIN);
    eyes(c, 18, -5, 5);
    rod(c, 12, 22, -14, -18, 8, '#9a6536');
    c.save();
    c.translate(-15, -20);
    c.rotate(-0.55);
    box(c, -26, -19, 52, 38, 9, '#3b3150');
    box(c, -32, -14, 10, 28, 4, '#57487a');
    stroke(c, '#d58bff', 3.6, () => { c.moveTo(-18, -12); c.lineTo(-6, -2); c.lineTo(-10, 9); c.moveTo(-6, -2); c.lineTo(10, -8); c.lineTo(20, 4); });
    gloss(c, -15, -11, 8, 4, 0.55);
    c.restore();
  },
  sun_dialer(c) {
    ball(c, 0, -14, 30, '#f2bd3d');
    ball(c, 0, -14, 22, '#ffe9a8', 2.5);
    stroke(c, '#a86c10', 3, () => { for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.moveTo(Math.cos(a) * 15, -14 + Math.sin(a) * 15); c.lineTo(Math.cos(a) * 20, -14 + Math.sin(a) * 20); } });
    poly(c, [-22, 34, -10, 2, 10, 2, 22, 34], '#8b46c9');
    ball(c, 0, -4, 13, SKIN);
    eyes(c, 0, -2, 5);
    poly(c, [-16, -10, 0, -40, 16, -10, 0, -16], '#6a2fa8');
    star(c, 0, -24, 6, 2.5, 4, '#ffe14a', 1.6);
    rod(c, 24, 32, 24, 0, 5, '#caa24a');
    ball(c, 24, -3, 7, '#d77bff');
    gloss(c, -18, -30, 7, 4);
  },
  ember_piper(c) {
    glow(c, 30, -24, 24, 'rgba(255,140,40,0.85)');
    trooper(c, '#d9622b');
    poly(c, [-22, -6, -17, -30, 0, -38, 17, -30, 22, -6, 11, -21, -11, -21], '#b8431f');
    rod(c, -2, 2, 30, -18, 9, '#6e4a33');
    oval(c, 31, -19, 8, 10, '#3f2b22', 3, -0.6);
    poly(c, [30, -24, 22, -34, 32, -32, 33, -46, 40, -32, 45, -36, 42, -22, 35, -18], '#ff9a24', 2.6);
    ball(c, 34, -27, 4.5, '#ffe36b', 0);
    oval(c, -26, -30, 9, 8, '#c9bbb2', 2);
    oval(c, -34, -42, 6, 5, '#ddd3cc', 2);
    gloss(c, -10, -29, 5, 3);
  },
  chronos_owl(c) {
    for (const side of [-1, 1]) {
      star(c, side * 29, -2, 21, 15, 10, '#c98a1e', 3);
      ball(c, side * 29, -2, 6, '#fff0b0', 2.4);
    }
    oval(c, 0, 5, 25, 30, '#f4b52c');
    oval(c, 0, 15, 15, 17, '#fff0bd', 2.4);
    stroke(c, '#c98a1e', 2.6, () => { for (const [x, y] of [[-6, 10], [6, 10], [0, 19]]) { c.moveTo(x! - 4, y!); c.quadraticCurveTo(x!, y! + 5, x! + 4, y!); } });
    poly(c, [-23, -14, -25, -42, -7, -26], '#f4b52c');
    poly(c, [23, -14, 25, -42, 7, -26], '#f4b52c');
    for (const side of [-1, 1]) {
      ball(c, side * 11, -13, 11.5, '#fffaf0');
      ball(c, side * 11, -12, 5.5, '#1f8f8a', 2);
      ball(c, side * 11, -12, 2.4, INK, 0);
      gloss(c, side * 11 - 2.5, -15, 2, 2, 0.95);
    }
    poly(c, [-6, -5, 6, -5, 0, 7], '#e46f24');
    rod(c, -8, 33, -10, 38, 4, '#c26a1a');
    rod(c, 8, 33, 10, 38, 4, '#c26a1a');
    gloss(c, -14, -29, 5, 3);
  },
  magma_anvil(c) {
    glow(c, 0, 0, 46, 'rgba(255,130,30,0.7)');
    poly(c, [-22, 36, -14, 18, -18, 6, 18, 6, 14, 18, 22, 36], '#4b3a3a');
    poly(c, [-44, -14, -26, -20, 34, -20, 36, -2, 14, 8, -18, 8, -26, -4], '#5a4747');
    poly(c, [-26, -20, -16, -30, 30, -30, 34, -20], '#ff8a1f');
    oval(c, 6, -25, 17, 4, '#ffe36b', 0);
    stroke(c, '#ff9d2b', 3.8, () => { c.moveTo(-22, -14); c.lineTo(-10, -4); c.lineTo(-14, 6); c.moveTo(8, -18); c.lineTo(14, -6); c.lineTo(28, -4); c.moveTo(0, 14); c.lineTo(-5, 24); c.lineTo(3, 34); });
    ball(c, -30, -34, 5, '#ff9a24', 2.4);
    ball(c, 26, -43, 4, '#ffcf4a', 2);
    ball(c, 2, -45, 3, '#ff7b1a', 2);
    gloss(c, -30, -12, 9, 3, 0.5);
  },
  silver_gambit(c) {
    rod(c, 25, 28, 34, -34, 5, '#dfe8f0');
    rod(c, 18, -1, 38, 3, 4, '#caa24a');
    oval(c, -8, 33, 9, 6, '#5d6a78');
    oval(c, 12, 33, 9, 6, '#5d6a78');
    poly(c, [-16, 30, -15, 0, 19, 0, 20, 30], '#c9d5e0');
    box(c, -14, -30, 32, 32, 13, '#e3ecf3');
    box(c, -9, -18, 23, 7, 3, '#2a3440', 2);
    poly(c, [2, -30, -12, -46, 14, -44, 28, -30, 12, -34], '#d8343f');
    gloss(c, -6, -24, 5, 3);
    poly(c, [-37, -7, -7, -7, -7, 14, -22, 31, -37, 14], '#1f8f8a');
    c.save();
    c.translate(-22, 6);
    c.scale(0.3, 0.3);
    drawDie(c, 5);
    c.restore();
    gloss(c, -31, -1, 3, 6);
  },
  myth_tempest_rook(c) {
    poly(c, [-30, 36, -22, -10, 22, -10, 30, 36], '#a9b7cf');
    box(c, -30, -24, 60, 18, 4, '#c4d0e4');
    for (const x of [-30, -8, 14]) box(c, x, -34, 16, 13, 3, '#c4d0e4');
    box(c, -9, 10, 18, 26, 9, '#33415e');
    stroke(c, '#6d7d9c', 2.4, () => { c.moveTo(-22, 2); c.lineTo(22, 2); c.moveTo(-25, 20); c.lineTo(-12, 20); c.moveTo(12, 20); c.lineTo(25, 20); });
    for (const [x, y, r] of [[-20, -40, 12], [20, -40, 12], [-4, -45, 16], [10, -44, 13]]) ball(c, x!, y!, r!, '#5b6b92', 3);
    poly(c, [4, -40, -13, -12, -2, -12, -8, 8, 16, -20, 5, -20, 12, -40], '#ffe14a');
    gloss(c, -10, -52, 7, 3);
    gloss(c, -22, -17, 5, 3);
  },
  myth_glacier_king(c) {
    glow(c, 0, -8, 50, 'rgba(160,230,255,0.65)');
    poly(c, [-40, 36, -30, -4, -20, 8, -14, -12, 14, -12, 20, 8, 30, -4, 40, 36, 20, 28, 0, 38, -20, 28], '#3f8fe0');
    poly(c, [-18, 32, -12, 2, 12, 2, 18, 32], '#d7f4ff');
    ball(c, 0, -8, 16, '#f3d3bd');
    eyes(c, 0, -11, 6);
    poly(c, [-16, -4, 0, 2, 16, -4, 11, 16, 0, 28, -11, 16], '#f4fdff', 3);
    poly(c, [-22, -17, -27, -45, -12, -31, 0, -54, 12, -31, 27, -45, 22, -17], '#7fe0ff');
    box(c, -22, -23, 44, 9, 3, '#ffd45a');
    ball(c, 0, -19, 4, DICE_RED, 2);
    gloss(c, -15, -33, 3, 9, 0.85);
    rod(c, 31, 34, 31, -6, 5, '#b9d8ef');
    poly(c, [31, -26, 40, -10, 31, 0, 22, -10], '#9defff');
  },
  myth_solar_alchemist(c) {
    glow(c, 0, -16, 52, 'rgba(255,205,60,0.85)');
    ball(c, 0, -16, 34, '#ffc93c');
    ball(c, 5, -19, 27, '#4a2a52', 3);
    poly(c, [-26, 36, -13, 0, 13, 0, 26, 36], '#c2392f');
    poly(c, [-7, 36, -4, 0, 4, 0, 7, 36], '#ffd45a', 2);
    ball(c, -2, -12, 14, SKIN);
    eyes(c, -2, -11, 5.5);
    box(c, -22, -28, 40, 8, 4, '#ffd45a');
    poly(c, [-14, -27, -2, -46, 10, -27], '#c2392f');
    box(c, 17, -6, 10, 14, 3, '#dff4ff', 2.8);
    box(c, 16, -11, 12, 6, 2, '#9a6536', 2.4);
    ball(c, 22, 16, 14, '#cdefff');
    c.beginPath();
    c.arc(22, 16, 10, 0.05, Math.PI - 0.05);
    c.closePath();
    paint(c, '#ff9a24', 0);
    glow(c, 22, 18, 16, 'rgba(255,230,120,0.8)');
    gloss(c, 16, 10, 3, 5, 0.9);
  },
  myth_dice_sovereign(c) {
    glow(c, 0, 0, 54, 'rgba(255,90,90,0.55)');
    c.save();
    c.translate(-2, 8);
    c.scale(1.05, 1.05);
    drawDie(c, 6);
    c.restore();
    poly(c, [-24, -26, -30, -52, -12, -40, 0, -56, 12, -40, 30, -52, 24, -26], '#ffc93c');
    box(c, -25, -31, 50, 9, 3, '#e79a10');
    ball(c, 0, -27, 4.5, DICE_RED, 2);
    ball(c, -30, -52, 4, DICE_RED, 2);
    ball(c, 30, -52, 4, DICE_RED, 2);
    ball(c, 0, -55, 4, '#4ac6f5', 2);
    gloss(c, -14, -40, 3, 7);
  },
};

export function drawUnit(c: Ctx, unitId: string): void {
  (UNIT_ART[unitId] ?? UNIT_ART.pebble_sling!)(c);
}

export const UNIT_ART_IDS = Object.keys(UNIT_ART);

// ---------------------------------------------------------------- Quái

function horns(c: Ctx, y: number): void {
  poly(c, [-18, y + 8, -36, y - 16, -14, y - 4], '#f0dfc0');
  poly(c, [18, y + 8, 36, y - 16, 14, y - 4], '#f0dfc0');
}

function evilEyes(c: Ctx, x: number, y: number, gap: number, r = 4.5): void {
  eyes(c, x, y, gap, r, '#ffe14a');
  eyes(c, x, y + 0.6, gap, r * 0.38, INK);
}

function legs(c: Ctx, color: string): void {
  for (const side of [-1, 1]) for (const dy of [4, 16, 28]) rod(c, side * 18, dy - 4, side * 36, dy + 6, 4, color);
}

const ENEMY_ART: Record<string, (c: Ctx) => void> = {
  sand_crawler(c) {
    legs(c, '#3a3540');
    oval(c, 0, 8, 28, 24, '#8c3b2a');
    stroke(c, INK, 3, () => { c.moveTo(0, -14); c.lineTo(0, 30); });
    ball(c, 0, -17, 16, '#463f4c');
    evilEyes(c, 0, -17, 6.5);
    gloss(c, -13, -2, 8, 4);
  },
  dune_hopper(c) {
    stroke(c, '#ffffff', 4, () => { for (const y of [-8, 6, 20]) { c.moveTo(30, y); c.lineTo(48, y); } });
    oval(c, -18, -24, 9, 20, '#5b3a7e', 3.6, -0.35);
    oval(c, 10, -26, 9, 20, '#5b3a7e', 3.6, 0.35);
    oval(c, -2, 10, 24, 22, '#6a4492');
    evilEyes(c, -5, 2, 8);
    ball(c, -6, 15, 4, '#ff8f9b', 2);
    oval(c, -14, 32, 10, 5, '#3f2957');
    oval(c, 12, 32, 10, 5, '#3f2957');
    gloss(c, -15, -3, 6, 3);
  },
  glass_swarm(c) {
    for (const [x, y, s] of [[-18, 10, 1], [16, 14, 0.9], [2, -14, 1.15]] as const) {
      poly(c, [x, y - 20 * s, x + 14 * s, y, x, y + 16 * s, x - 14 * s, y], '#4b3a78', 3.2);
      eyes(c, x, y, 4.5 * s, 2.8 * s, '#8ff4ff');
      gloss(c, x - 5 * s, y - 8 * s, 2, 5);
    }
  },
  clay_brute(c) {
    oval(c, -28, 14, 13, 18, '#8d3f28');
    oval(c, 28, 14, 13, 18, '#8d3f28');
    box(c, -26, -14, 52, 48, 15, '#a34b2c');
    box(c, -22, 6, 44, 16, 5, '#555a66');
    for (const x of [-14, 0, 14]) ball(c, x, 14, 3, '#cfd6dd', 1.6);
    box(c, -17, -32, 34, 24, 10, '#8d3f28');
    box(c, -19, -34, 38, 10, 4, '#555a66');
    evilEyes(c, 0, -17, 7);
    gloss(c, -17, -5, 7, 4);
  },
  brass_sentry(c) {
    rod(c, 27, 34, 27, -34, 5, '#5a4632');
    poly(c, [27, -50, 36, -32, 18, -32], '#c9d2d8');
    oval(c, -10, 33, 10, 5, '#3a3038');
    oval(c, 12, 33, 10, 5, '#3a3038');
    box(c, -21, -8, 42, 40, 10, '#7d5a2c');
    box(c, -18, -36, 36, 30, 13, '#93702f');
    box(c, -13, -24, 26, 9, 4, '#241c22', 2);
    evilEyes(c, 0, -20, 6, 3.4);
    ball(c, -22, 12, 18, '#6a4a26');
    ball(c, -22, 12, 7, '#b8923f', 2.4);
    gloss(c, -10, -31, 6, 3);
  },
  mini_scarab(c) {
    legs(c, '#2f2a35');
    oval(c, 0, 8, 31, 27, '#3f3562');
    stroke(c, '#ffc93c', 4, () => { c.moveTo(0, -16); c.lineTo(0, 33); });
    ball(c, 0, -20, 17, '#55467f');
    poly(c, [-8, -32, 0, -52, 8, -32], '#ffc93c');
    evilEyes(c, 0, -19, 7);
    gloss(c, -15, -4, 9, 4);
  },
  mini_twin_horn(c) {
    box(c, -25, -2, 50, 36, 15, '#6d6a74');
    ball(c, 0, -14, 22, '#85818d');
    stroke(c, INK, 14, () => { c.arc(-24, -20, 14, 0.4, 4.6); });
    stroke(c, '#f0dfc0', 8, () => { c.arc(-24, -20, 14, 0.4, 4.6); });
    stroke(c, INK, 14, () => { c.arc(24, -20, 14, -1.5, 2.7); });
    stroke(c, '#f0dfc0', 8, () => { c.arc(24, -20, 14, -1.5, 2.7); });
    evilEyes(c, 0, -16, 8);
    oval(c, 0, -2, 11, 8, '#55505c');
    gloss(c, -9, -27, 6, 3);
  },
  mini_lantern(c) {
    glow(c, 0, 0, 50, 'rgba(190,110,255,0.7)');
    poly(c, [-24, -20, 24, -20, 28, 18, 16, 36, 6, 24, -4, 38, -14, 24, -28, 30], '#5a2f7c');
    box(c, -17, -34, 34, 14, 5, '#8c3b2a');
    stroke(c, INK, 5, () => { c.arc(0, -36, 10, Math.PI, Math.PI * 2); });
    oval(c, 0, 2, 17, 16, '#ff9a3c');
    evilEyes(c, 0, -2, 7);
    stroke(c, INK, 3, () => { c.moveTo(-8, 9); c.lineTo(-3, 13); c.lineTo(3, 9); c.lineTo(8, 13); });
    gloss(c, -16, -14, 4, 8);
  },
  mini_anchor(c) {
    oval(c, -24, 30, 11, 7, '#3c4a46');
    oval(c, 24, 30, 11, 7, '#3c4a46');
    c.beginPath();
    c.arc(4, 20, 32, Math.PI, Math.PI * 2);
    c.closePath();
    paint(c, '#4e5f63');
    ball(c, -27, 14, 14, '#6a7b6e');
    evilEyes(c, -29, 10, 5, 3.8);
    stroke(c, INK, 13, () => { c.moveTo(12, -34); c.lineTo(12, 10); c.moveTo(-4, -2); c.quadraticCurveTo(12, 24, 28, -2); c.moveTo(2, -24); c.lineTo(22, -24); });
    stroke(c, '#a8563a', 7, () => { c.moveTo(12, -34); c.lineTo(12, 10); c.moveTo(-4, -2); c.quadraticCurveTo(12, 24, 28, -2); c.moveTo(2, -24); c.lineTo(22, -24); });
    gloss(c, -8, -2, 8, 4);
  },
  mini_prism(c) {
    for (const side of [-1, 1]) for (const [dx, dy] of [[36, -26], [46, -6], [44, 16], [32, 34]]) {
      rod(c, side * 12, 6, side * dx!, dy!, 4.5, '#3b2a55');
    }
    poly(c, [0, -30, 24, -2, 14, 26, -14, 26, -24, -2], '#7a2f8f');
    poly(c, [0, -30, 24, -2, 0, 4, -24, -2], '#b565c9', 2.4);
    evilEyes(c, 0, 9, 8);
    eyes(c, 0, -8, 5, 2.6, '#8ff4ff');
    gloss(c, -10, -13, 4, 8);
  },
  boss_golem(c) {
    horns(c, -32);
    ball(c, -36, 10, 17, '#7d5a45');
    ball(c, 36, 10, 17, '#7d5a45');
    box(c, -29, -10, 58, 46, 15, '#8e6a4e');
    box(c, -21, -38, 42, 32, 12, '#a07a58');
    evilEyes(c, 0, -23, 9, 5);
    star(c, 0, 12, 13, 6, 6, '#ff6a3a', 3);
    gloss(c, -18, 0, 8, 4);
  },
  boss_serpent(c) {
    oval(c, 0, 22, 36, 15, '#1d4d55');
    oval(c, 6, 9, 27, 13, '#236069');
    rod(c, 6, 8, -4, -18, 19, '#236069');
    oval(c, -6, -24, 22, 18, '#2b737c');
    horns(c, -38);
    evilEyes(c, -6, -28, 8, 5);
    poly(c, [-16, -12, -11, 0, -8, -10], '#fff6e2', 2);
    poly(c, [4, -12, 0, 0, -3, -10], '#fff6e2', 2);
    stroke(c, DICE_RED, 4, () => { c.moveTo(-6, -8); c.lineTo(-7, 8); c.lineTo(-13, 14); c.moveTo(-7, 8); c.lineTo(-1, 14); });
    gloss(c, -18, -33, 6, 3);
  },
  boss_bellkeeper(c) {
    horns(c, -34);
    poly(c, [-34, 36, -18, -14, 18, -14, 34, 36], '#3d3348');
    ball(c, 0, -20, 19, '#6b6278');
    evilEyes(c, 0, -22, 8, 5);
    c.beginPath();
    c.moveTo(-22, 28);
    c.quadraticCurveTo(-18, -4, 0, -4);
    c.quadraticCurveTo(18, -4, 22, 28);
    c.closePath();
    paint(c, '#a8772c');
    ball(c, 0, 31, 7, '#5a4632');
    gloss(c, -10, 8, 4, 9);
    rod(c, 30, 34, 36, -30, 5, '#5a4632');
  },
  boss_mirage(c) {
    glow(c, 0, 0, 54, 'rgba(150,90,220,0.6)');
    horns(c, -30);
    oval(c, -31, -8, 17, 22, '#5d4a86');
    oval(c, 31, -8, 17, 22, '#5d4a86');
    box(c, -24, -36, 48, 58, 22, '#6e57a0');
    rod(c, 0, -2, 2, 30, 13, '#6e57a0');
    rod(c, 2, 30, 16, 34, 10, '#6e57a0');
    poly(c, [-17, 6, -28, 32, -11, 12], '#f0dfc0');
    poly(c, [17, 6, 28, 32, 11, 12], '#f0dfc0');
    evilEyes(c, 0, -16, 10, 5);
    star(c, 0, -29, 8, 3.5, 4, '#8ff4ff', 2);
    gloss(c, -14, -27, 5, 8);
  },
  boss_dice_devourer(c) {
    glow(c, 0, 0, 56, 'rgba(220,50,50,0.65)');
    horns(c, -32);
    ball(c, 0, 4, 35, '#4a2436');
    oval(c, 0, 14, 27, 18, '#1b0d14');
    for (let x = -20; x <= 20; x += 10) {
      poly(c, [x - 5, -2, x + 5, -2, x, 10], '#fff6e2', 1.8);
      poly(c, [x - 5, 30, x + 5, 30, x, 19], '#fff6e2', 1.8);
    }
    c.save();
    c.translate(1, 15);
    c.scale(0.26, 0.26);
    drawDie(c, 1);
    c.restore();
    evilEyes(c, 0, -15, 12, 6);
    gloss(c, -21, -14, 8, 4, 0.5);
  },
};

export const ENEMY_ART_IDS = Object.keys(ENEMY_ART);

export function drawEnemy(c: Ctx, enemyId: string, kind: string): void {
  (ENEMY_ART[enemyId] ?? ENEMY_ART.sand_crawler!)(c);
  if (kind === 'miniboss') {
    box(c, -25, 17, 50, 9, 4, '#ffc93c', 2.6);
    ball(c, 0, 21.5, 7, DICE_RED, 2.4);
  }
  if (kind === 'boss') {
    poly(c, [-16, -38, -19, -55, -8, -47, 0, -56, 8, -47, 19, -55, 16, -38], '#ffc93c', 3);
    ball(c, 0, -43, 3.5, DICE_RED, 1.6);
  }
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
    paintFn(c);
    spriteCache.set(key, canvas);
  }
  return canvas;
}

export function unitSprite(unitId: string, px: number): HTMLCanvasElement {
  return render(`u:${unitId}:${px}`, px, SPRITE_SPAN, (c) => drawUnit(c, unitId));
}

export function enemySprite(enemyId: string, kind: string, px: number): HTMLCanvasElement {
  return render(`e:${enemyId}:${px}`, px, SPRITE_SPAN, (c) => drawEnemy(c, enemyId, kind));
}

export function iconSprite(name: IconName, px: number): HTMLCanvasElement {
  return render(`i:${name}:${px}`, px, 84, (c) => drawIcon(c, name));
}

export function dieSprite(face: number, px: number, skin = 'dice_ivory'): HTMLCanvasElement {
  return render(`d:${skin}:${face}:${px}`, px, 108, (c) => {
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

/** Ảnh thẻ UI: cùng nét vẽ với bàn cờ, thêm bóng tiếp xúc. */
export function unitIconUrl(unitId: string, px = 128): string {
  return toUrl(`u:${unitId}:${px}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const c = canvas.getContext('2d')!;
    c.translate(px / 2, px / 2);
    c.scale(px / SPRITE_SPAN, px / SPRITE_SPAN);
    c.fillStyle = 'rgba(40,20,10,0.28)';
    c.beginPath();
    c.ellipse(0, 36, 30, 9, 0, 0, Math.PI * 2);
    c.fill();
    drawUnit(c, unitId);
    return canvas;
  });
}

export function iconUrl(name: IconName, px = 96): string {
  return toUrl(`i:${name}:${px}`, () => iconSprite(name, px));
}
