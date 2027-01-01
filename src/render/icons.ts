// Biểu tượng 3 lớp dùng chung cho HUD, nút bấm và canvas.
import { DICE_RED, INK, IVORY } from './palette.ts';
import { ball, box, gloss, oval, poly, rod, star, stroke, type Ctx } from './draw.ts';

export type IconName = 'die' | 'coin' | 'stone' | 'scroll' | 'book' | 'anvil' | 'pause' | 'play' | 'trophy' | 'broken' | 'up';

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
};

export function drawIcon(c: Ctx, name: IconName): void {
  ICONS[name](c);
}
