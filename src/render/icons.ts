// Biểu tượng 3 lớp dùng chung cho HUD, nút bấm và canvas.
import { DICE_RED, INK, IVORY } from './palette.ts';
import { ball, box, gloss, oval, poly, rod, star, stroke, type Ctx } from './draw.ts';

export type IconName = 'die' | 'coin' | 'stone' | 'scroll' | 'book' | 'anvil' | 'pause' | 'play' | 'trophy' | 'broken' | 'up'
  | 'shop' | 'cards' | 'gear' | 'compass' | 'sound' | 'mute' | 'gift' | 'skull' | 'calendar' | 'clock'
  | 'shard' | 'key' | 'wardrobe' | 'home' | 'video' | 'lock' | 'shield' | 'check' | 'star' | 'crackdie';

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Xúc xắc ngà-đỏ nhìn hơi nghiêng, mặt trước hiện `face`. Vừa khung ±34. */
export function drawDie(c: Ctx, face: number): void {
  poly(c, [-26, -17, -12, -31, 32, -31, 18, -17], '#fffaf0');
  poly(c, [18, -17, 32, -31, 32, 13, 18, 27], '#b92b37');
  box(c, -28, -18, 46, 46, 9, IVORY);
  for (const [px, py] of PIPS[face] ?? PIPS[5]!) {
    ball(c, -5 + px * 12, 5 + py * 12, face === 1 ? 8 : 4.8, DICE_RED, 1.6);
  }
  gloss(c, -18, -9, 8, 4);
}

const ICONS: Record<IconName, (c: Ctx) => void> = {
  die: (c) => drawDie(c, 5),
  coin: (c) => {
    oval(c, 3, 3, 33, 33, '#c8780f');
    ball(c, -1, -1, 31, '#ffc93c');
    ball(c, -1, -1, 21, '#ffdd6b', 2.5);
    star(c, -1, -1, 14, 6, 4, '#fff1b0', 2);
    gloss(c, -15, -17, 10, 5);
  },
  stone: (c) => {
    poly(c, [0, -36, 24, -14, 20, 18, 0, 36, -20, 18, -24, -14], '#4ac6f5');
    poly(c, [0, -36, 24, -14, 0, -6, -24, -14], '#b6efff', 2.4);
    poly(c, [0, -6, 24, -14, 20, 18, 0, 36], '#7d5ce6', 2.4);
    gloss(c, -12, -12, 5, 11, 0.8);
  },
  scroll: (c) => {
    box(c, -24, -26, 48, 56, 6, '#fbeec9');
    box(c, -32, -34, 64, 14, 7, '#c9924a');
    box(c, -32, 24, 64, 14, 7, '#c9924a');
    stroke(c, '#8a6234', 4, () => { for (const y of [-10, 2, 14]) { c.moveTo(-13, y); c.lineTo(13, y); } });
    ball(c, 20, 18, 10, DICE_RED);
    gloss(c, -14, -18, 8, 4);
  },
  book: (c) => {
    box(c, -30, -30, 58, 62, 7, '#1f8f8a');
    box(c, -20, -24, 44, 50, 4, '#fbeec9', 2.5);
    box(c, -30, -34, 14, 66, 5, '#14605f');
    star(c, 3, 1, 14, 6, 4, '#ffc93c');
    gloss(c, -10, -15, 9, 4);
  },
  anvil: (c) => {
    poly(c, [-34, -8, 30, -8, 30, 4, 12, 10, 14, 22, 24, 32, -20, 32, -10, 22, -8, 10, -24, 4], '#7d8894');
    box(c, -18, -18, 50, 12, 4, '#b9c4ce');
    rod(c, -4, -18, 16, -34, 7, '#b5783c');
    poly(c, [6, -40, 22, -44, 30, -30, 16, -24], '#d5dde4');
    gloss(c, -8, -13, 10, 3);
  },
  pause: (c) => {
    box(c, -22, -28, 17, 56, 7, '#fff3d6');
    box(c, 5, -28, 17, 56, 7, '#fff3d6');
    gloss(c, -16, -18, 3, 8);
  },
  play: (c) => {
    poly(c, [-18, -30, 28, 0, -18, 30], '#fff3d6');
    gloss(c, -9, -12, 4, 9);
  },
  trophy: (c) => {
    stroke(c, INK, 11, () => { c.arc(-22, -14, 14, 0.6, 5); });
    stroke(c, INK, 11, () => { c.arc(22, -14, 14, -1.9, 2.5); });
    poly(c, [-24, -30, 24, -30, 18, 2, 6, 12, -6, 12, -18, 2], '#ffc93c');
    box(c, -6, 10, 12, 14, 3, '#c8860f');
    box(c, -18, 22, 36, 12, 4, '#1f8f8a');
    star(c, 0, -12, 10, 4.5, 5, '#fff1b0', 2);
    gloss(c, -14, -21, 5, 9);
  },
  broken: (c) => {
    poly(c, [-28, -26, 0, -30, -8, -8, 6, 6, -6, 30, -30, 26], '#aeb9c2');
    poly(c, [6, -30, 30, -24, 28, 28, 4, 30, 16, 6, 2, -8], '#8f9ca8');
    gloss(c, -18, -14, 8, 4);
  },
  up: (c) => {
    poly(c, [0, -34, 30, -2, 13, -2, 13, 30, -13, 30, -13, -2, -30, -2], '#3fd0a0');
    gloss(c, -8, -14, 5, 9);
  },
  shop: (c) => {
    box(c, -27, -6, 54, 38, 5, '#f3e4bd');
    box(c, -9, 8, 18, 24, 4, '#8a5a30', 2.5);
    poly(c, [-34, -8, -26, -30, 26, -30, 34, -8], '#d8343f');
    for (const x of [-15, 5]) poly(c, [x, -30, x + 10, -30, x + 13, -8, x - 1, -8], '#fff6e2', 2);
    box(c, -34, -10, 68, 8, 4, '#c9924a', 2.5);
    gloss(c, -18, -22, 7, 3);
  },
  cards: (c) => {
    poly(c, [-32, -22, -4, -32, 10, 20, -18, 30], '#1f9fd0');
    poly(c, [-8, -30, 28, -24, 20, 32, -16, 26], '#fff6e2');
    star(c, 6, 0, 13, 6, 4, '#ffc93c');
    gloss(c, -1, -20, 7, 3);
  },
  gear: (c) => {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * Math.PI) / 4);
      box(c, -7, -34, 14, 16, 4, '#d5dde4', 3);
      c.restore();
    }
    ball(c, 0, 0, 24, '#c3ced8');
    ball(c, 0, 0, 9, '#6d7a86', 3);
    gloss(c, -10, -13, 7, 4);
  },
  compass: (c) => {
    ball(c, 0, 0, 33, '#dfe7ee');
    ball(c, 0, 0, 24, '#1f8f8a', 2.5);
    poly(c, [0, -22, 8, 0, -8, 0], '#d8343f', 2);
    poly(c, [0, 22, 8, 0, -8, 0], '#fff6e2', 2);
    ball(c, 0, 0, 4, '#ffc93c', 2);
    gloss(c, -15, -17, 8, 4);
  },
  sound: (c) => {
    poly(c, [-30, -11, -16, -11, 2, -27, 2, 27, -16, 11, -30, 11], '#fff3d6');
    stroke(c, '#1fa99c', 7, () => { c.arc(4, 0, 15, -0.85, 0.85); });
    stroke(c, '#1fa99c', 7, () => { c.arc(4, 0, 28, -0.8, 0.8); });
  },
  mute: (c) => {
    poly(c, [-30, -11, -16, -11, 2, -27, 2, 27, -16, 11, -30, 11], '#c3ced8');
    stroke(c, '#d8343f', 8, () => { c.moveTo(12, -12); c.lineTo(34, 12); c.moveTo(34, -12); c.lineTo(12, 12); });
  },
  gift: (c) => {
    box(c, -27, -6, 54, 36, 5, '#d8343f');
    box(c, -31, -18, 62, 15, 5, '#ef5560');
    box(c, -6, -18, 12, 48, 2, '#ffc93c', 2.5);
    oval(c, -11, -25, 11, 7, '#ffc93c', 3, 0.4);
    oval(c, 11, -25, 11, 7, '#ffc93c', 3, -0.4);
    gloss(c, -19, -12, 6, 3);
  },
  skull: (c) => {
    poly(c, [-22, -16, -36, -36, -10, -26], '#ffc93c');
    poly(c, [22, -16, 36, -36, 10, -26], '#ffc93c');
    ball(c, 0, -3, 27, '#c9414d');
    box(c, -15, 16, 30, 15, 6, '#c9414d');
    ball(c, -10, -3, 7, '#ffe07a', 2.5);
    ball(c, 10, -3, 7, '#ffe07a', 2.5);
    gloss(c, -11, -20, 8, 4);
  },
  calendar: (c) => {
    box(c, -29, -26, 58, 58, 8, '#fff6e2');
    box(c, -29, -26, 58, 18, 8, '#d8343f');
    for (const x of [-15, 15]) box(c, x - 4, -35, 8, 17, 4, '#c3ced8', 2.5);
    star(c, 0, 11, 15, 7, 5, '#ffc93c');
  },
  shard: (c) => {
    poly(c, [-14, -34, 26, -22, 16, 32, -24, 22], '#fff6e2');
    poly(c, [-14, -34, 26, -22, 4, -2], '#b6efff', 2.6);
    poly(c, [4, -2, 26, -22, 16, 32], '#1fd0ee', 2.6);
    star(c, -4, 6, 13, 6, 4, '#ffc93c');
    gloss(c, -10, -18, 6, 3);
  },
  key: (c) => {
    stroke(c, INK, 17, () => { c.moveTo(-2, 2); c.lineTo(26, 28); c.moveTo(16, 19); c.lineTo(26, 9); });
    stroke(c, '#ffc93c', 9, () => { c.moveTo(-2, 2); c.lineTo(26, 28); c.moveTo(16, 19); c.lineTo(26, 9); });
    ball(c, -14, -12, 21, '#ffc93c');
    ball(c, -14, -12, 9, '#6b4a2c', 3);
    gloss(c, -22, -23, 7, 4);
  },
  wardrobe: (c) => {
    box(c, -29, -28, 58, 56, 7, '#c9924a');
    box(c, -23, -21, 21, 42, 3, '#f3e4bd', 2.5);
    box(c, 2, -21, 21, 42, 3, '#f3e4bd', 2.5);
    ball(c, -7, 1, 3.4, '#1fa99c', 2);
    ball(c, 7, 1, 3.4, '#1fa99c', 2);
    box(c, -33, -35, 66, 11, 5, '#1f8f8a');
    for (const x of [-23, 15]) box(c, x, 27, 8, 9, 2, '#7a4a1f', 2.5);
    star(c, 0, -30, 7, 3, 4, '#ffd45a', 1.6);
    gloss(c, -17, -13, 4, 8);
  },
  home: (c) => {
    box(c, -24, -4, 48, 36, 5, '#f3e4bd');
    box(c, -8, 10, 16, 22, 4, '#1f8f8a', 2.5);
    poly(c, [-36, 0, 0, -33, 36, 0, 24, 2, 0, -18, -24, 2], '#d8343f');
    gloss(c, -14, 6, 5, 7);
  },
  video: (c) => {
    box(c, -34, -20, 50, 42, 9, '#3a4a58');
    poly(c, [16, -6, 34, -18, 34, 20, 16, 8], '#c3ced8');
    poly(c, [-18, -10, 4, 1, -18, 12], '#ffe07a', 2.5);
    gloss(c, -22, -12, 8, 3);
  },
  lock: (c) => {
    stroke(c, INK, 14, () => { c.arc(0, -8, 16, Math.PI, 0); c.moveTo(16, -8); c.lineTo(16, 4); c.moveTo(-16, -8); c.lineTo(-16, 4); });
    stroke(c, '#d5dde4', 7, () => { c.arc(0, -8, 16, Math.PI, 0); c.moveTo(16, -8); c.lineTo(16, 4); c.moveTo(-16, -8); c.lineTo(-16, 4); });
    box(c, -28, -2, 56, 36, 8, '#d8343f');
    ball(c, 0, 12, 7, '#fff1b0', 2.5);
    box(c, -3, 14, 6, 12, 2, '#fff1b0', 2);
    gloss(c, -18, 6, 6, 3);
  },
  shield: (c) => {
    poly(c, [0, -36, 30, -24, 26, 12, 0, 36, -26, 12, -30, -24], '#dfe7ee');
    poly(c, [0, -27, 21, -18, 18, 8, 0, 26, -18, 8, -21, -18], '#3fb8e8', 2.5);
    star(c, 0, -3, 14, 6, 6, '#fff', 2);
    gloss(c, -14, -20, 6, 4);
  },
  check: (c) => {
    poly(c, [-24, -26, 24, -26, 34, 0, 0, 34, -34, 0], '#22c58b');
    stroke(c, INK, 13, () => { c.moveTo(-15, -4); c.lineTo(-3, 9); c.lineTo(17, -13); });
    stroke(c, '#fff', 7, () => { c.moveTo(-15, -4); c.lineTo(-3, 9); c.lineTo(17, -13); });
    gloss(c, -16, -19, 7, 3);
  },
  star: (c) => {
    star(c, 0, 2, 37, 18, 5, '#ffc93c', 3.6);
    star(c, 0, 2, 20, 10, 5, '#ffe47a', 0);
    gloss(c, -9, -8, 6, 4);
  },
  crackdie: (c) => {
    drawDie(c, 5);
    stroke(c, INK, 7, () => { c.moveTo(6, -30); c.lineTo(-8, -10); c.lineTo(6, 2); c.lineTo(-10, 27); });
    stroke(c, '#fff', 2, () => { c.moveTo(6, -30); c.lineTo(-8, -10); c.lineTo(6, 2); c.lineTo(-10, 27); });
  },
  clock: (c) => {
    ball(c, 0, 2, 31, '#dfe7ee');
    ball(c, 0, 2, 22, '#fff6e2', 2.5);
    box(c, -7, -38, 14, 10, 3, '#c9924a', 2.5);
    stroke(c, INK, 5, () => { c.moveTo(0, -13); c.lineTo(0, 2); c.lineTo(12, 9); });
  },
};

export function drawIcon(c: Ctx, name: IconName): void {
  ICONS[name](c);
}
