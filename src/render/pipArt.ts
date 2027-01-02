// Pip: Cú Đồng Hồ thám hiểm. Thân tròn lông kem-quế, 2 chỏm tai, bụng mặt đồng hồ bạc, mỏ vàng tròn.
// 14 trang phục: mỗi bộ một dáng mũ / áo / vật cầm riêng.
import {
  GROUND, LINE_COOL, REST, blush, curve, darken, dot, drawContactShadow, drawGlossyEyes, drawRoundedPoly, halo, ink, lighten, limb, orb, pill,
  starShape, twinkle, type Pose,
} from './chibi.ts';
import { drawDie } from './icons.ts';
import type { Ctx } from './draw.ts';

const HEAD_Y = -10;

interface PipLook {
  body: string;
  wing: string;
  belly: string;
  iris: string;
  /** Sau lưng: áo choàng, cờ, hào quang. */
  back?: (c: Ctx, p: Pose) => void;
  /** Khăn / dây đeo: vẽ dưới mặt đồng hồ để đồng hồ vẫn lộ. */
  clockOnTop?: boolean;
  /** Trước thân, dưới đầu. */
  chest?: (c: Ctx, p: Pose) => void;
  /** Mũ; `y` = tâm đầu. */
  hat: (c: Ctx, p: Pose, y: number) => void;
  /** Kính, vật cầm tay, hạt bay. */
  front?: (c: Ctx, p: Pose, y: number) => void;
}

function swing(c: Ctx, x: number, y: number, angle: number, draw: () => void): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.translate(-x, -y);
  draw();
  c.restore();
}

function cape(c: Ctx, p: Pose, color: string, hem: string): void {
  const w = p.sway * 4;
  curve(c, `M-18 2Q-36 14 ${-40 + w} 35Q-28 28 ${-18 + w} 37Q-8 29 ${w / 2} 37Q8 29 ${18 + w} 37Q28 28 ${40 + w} 35Q36 14 18 2Z`, [-44, 2, 88, 35], color);
  ink(c, `M${-36 + w} 31Q-27 26 ${-19 + w} 33M${36 + w} 31Q27 26 ${19 + w} 33`, hem, 2.6);
}

const scarf = (c: Ctx, color: string, p: Pose, tail = true): void => {
  if (tail) curve(c, `M12 10Q30 12 ${42 + p.sway * 3} ${2 + p.sway * 4}L${40 + p.sway * 3} ${16 + p.sway * 3}Q28 20 14 17Z`, [12, 2, 32, 18], color);
  curve(c, 'M-22 7Q0 18 22 7Q24 14 20 17Q0 27 -20 17Q-24 14 -22 7Z', [-23, 7, 46, 18], color);
};

const roundGlasses = (c: Ctx, y: number, rim: string): void => {
  c.strokeStyle = rim;
  c.lineWidth = 2.2;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.arc(side * 10, y + 1, 10, 0, Math.PI * 2);
    c.stroke();
  }
  ink(c, `M-2 ${y}Q0 ${y - 3} 2 ${y}M-20 ${y}l-6 -3M20 ${y}l6 -3`, rim, 2);
};

const LOOKS: Record<string, PipLook> = {
  pip_explorer: {
    clockOnTop: true,
    body: '#b9773f', wing: '#96582e', belly: '#fff0d2', iris: '#c07a14',
    back: (c, p) => {
      // Ba lô kèm cuộn bản đồ chìa cao qua vai.
      swing(c, -22, 14, p.sway * 0.05, () => {
        limb(c, -22, 12, -40, -8, 14, '#f6e4bd');
        orb(c, -41, -9, 8.5, 8.5, '#fff1d0');
        ink(c, 'M-41 -9q3 0 3 -3q-1 -4 -5 -3q-4 2 -3 6q2 5 7 4', '#a8793c', 1.5);
        limb(c, -29, -1.5, -31.5, 1.5, 6, '#d8343f');
      });
      pill(c, -34, 6, 20, 24, 7, '#8a5a2a');
    },
    chest: (c, p) => {
      scarf(c, '#1f9a92', p, false);
      ink(c, 'M-20 13L18 30', '#7a4a22', 3.4);
    },
    hat: (c, p, y) => {
      // Mũ thám hiểm nhỏ đội lệch, kính gió.
      swing(c, 0, y - 20, -0.08 + p.sway * 0.02, () => {
        curve(c, `M-15 ${y - 18}Q-15 ${y - 39} 1 ${y - 39}Q17 ${y - 39} 17 ${y - 18}Z`, [-15, y - 39, 32, 21], '#f1ddb0');
        orb(c, 1, y - 18, 24, 5.5, '#e4c98e');
        ink(c, `M-13 ${y - 23}Q1 ${y - 27} 15 ${y - 23}`, '#8a5a2a', 3.4);
        starShape(c, 1, y - 30, 5.4, 2.6, 4, '#ffc93c', { line: 1.1 });
      });
    },
  },
  pip_sailor: {
    clockOnTop: true,
    body: '#c98f5c', wing: '#a86c42', belly: '#fff4dc', iris: '#2a5fb0',
    back: (c, p) => {
      // Cờ hiệu tam giác.
      limb(c, 22, 30, 42, -30, 3.5, '#8a5a30');
      curve(c, `M42 -30Q52 ${-31 + p.sway * 3} 60 ${-20 + p.sway * 4}Q50 ${-18 - p.sway * 2} 38 -15Z`, [38, -31, 22, 17], '#2563b8', { ink: LINE_COOL });
      orb(c, 43, -33, 3.4, 3.4, '#ffd45a');
    },
    chest: (c) => {
      curve(c, 'M-22 7Q0 16 22 7L18 22L0 27L-18 22Z', [-22, 7, 44, 20], '#f4f9ff', { line: 2 });
      ink(c, 'M-18 14L0 21L18 14', '#1c5fb8', 2.6);
      drawRoundedPoly(c, [-3, 17, 3, 17, 9, 28, 0, 23, -9, 28], 1.5, '#e4343f', { line: 1.4 });
    },
    hat: (c, p, y) => {
      curve(c, `M-20 ${y - 19}Q-26 ${y - 40} 0 ${y - 40}Q26 ${y - 40} 20 ${y - 19}Z`, [-24, y - 40, 48, 21], '#f8fbff', { ink: LINE_COOL });
      pill(c, -21, y - 23, 42, 7.5, 3.5, '#2563b8', { ink: LINE_COOL });
      orb(c, 0, y - 31, 5.5, 5.5, '#ffd45a', { line: 1.4 });
      ink(c, `M0 ${y - 35}V${y - 28}M-4 ${y - 30}Q0 ${y - 24} 4 ${y - 30}M-2.500 ${y - 33}H2.500`, '#1c4f9c', 1.4);
      swing(c, 20, y - 20, p.sway * 0.2, () => ink(c, `M20 ${y - 20}Q34 ${y - 14} 32 ${y}M22 ${y - 22}Q38 ${y - 20} 40 ${y - 8}`, '#2563b8', 3.4));
    },
  },
  pip_alchemist: {
    body: '#b57a48', wing: '#94603a', belly: '#fbe8c6', iris: '#b35a08',
    back: (c, p) => cape(c, p, '#8b46c9', '#ffd45a'),
    hat: (c, p, y) => {
      curve(c, `M-20 ${y - 20}Q-6 ${y - 28} 2 ${y - 50}Q14 ${y - 58} ${34 + p.sway * 2} ${y - 46}Q18 ${y - 46} 18 ${y - 38}L24 ${y - 20}Z`, [-20, y - 54, 54, 34], '#f0a023');
      orb(c, 0, y - 20, 32, 6.5, '#ffc23c');
      ink(c, `M-17 ${y - 25}Q2 ${y - 30} 21 ${y - 25}`, '#6a2fa8', 4);
      for (const side of [-1, 1]) orb(c, side * 9, y - 25, 6, 5.5, '#bff0ff', { line: 1.8 });
      twinkle(c, 14, y - 40, 5, '#fff6c2');
    },
    front: (c, p) => swing(c, 30, 14, p.sway * 0.14, () => {
      pill(c, 27, 4, 7, 11, 2, '#dff4ff', { ink: LINE_COOL, line: 2 });
      orb(c, 30.5, 22, 11, 11, '#cdefff', { ink: LINE_COOL, line: 2 });
      curve(c, 'M21 22Q30 17 40 22Q39 32 30.500 32Q22 32 21 22Z', [21, 18, 19, 14], '#3fe0a0', { line: 0 });
      pill(c, 26, 0, 9, 5, 2, '#9a6536', { line: 1.4 });
      dot(c, 33, -7 - p.breath * 2, 2.6, '#8dffcf');
      dot(c, 39, -15 + p.breath * 2, 1.8, '#8dffcf');
    }),
  },
  pip_scholar: {
    body: '#c08450', wing: '#9a6238', belly: '#fff0d2', iris: '#7a4a14',
    chest: (c) => {
      for (const side of [-1, 1]) drawRoundedPoly(c, [0, 12, side * 13, 7, side * 12, 18], 2, '#d8343f', { line: 1.6 });
      orb(c, 0, 12.5, 3.4, 3.4, '#ffd45a', { line: 1.2 });
    },
    hat: (c, p, y) => {
      pill(c, -16, y - 29, 32, 13, 6, '#2c3a6a', { ink: LINE_COOL });
      drawRoundedPoly(c, [0, y - 43, 34, y - 31, 0, y - 20, -34, y - 31], 3, '#3d4f8e', { ink: LINE_COOL });
      orb(c, 0, y - 31, 4, 3, '#ffd45a', { line: 1.2 });
      swing(c, 0, y - 31, p.sway * 0.07, () => {
        ink(c, `M0 ${y - 31}Q22 ${y - 30} 27 ${y - 20}V${y - 8}`, '#ffd45a', 2.4);
        drawRoundedPoly(c, [24, y - 10, 30, y - 10, 32, y + 1, 27, y - 2, 22, y + 1], 1, '#ffd45a', { line: 1.4 });
      });
    },
    front: (c, p, y) => {
      roundGlasses(c, y, '#a8620a');
      drawRoundedPoly(c, [-45, 8, -31, 4, -31, 30, -45, 34], 2, '#1f8f8a');
      drawRoundedPoly(c, [-31, 4, -17, 8, -17, 34, -31, 30], 2, '#2fb3a8');
      ink(c, 'M-42 14l8 -2M-42 20l8 -2M-28 12l8 2M-28 18l8 2', '#fff6e2', 1.5);
      twinkle(c, -34, -4 - p.breath * 2, 3.5, '#ffe9a8');
    },
  },
  pip_frost: {
    clockOnTop: true,
    body: '#bcd6ee', wing: '#8fb2d6', belly: '#f8fdff', iris: '#1668b8',
    back: (c, p) => cape(c, p, '#5cc4ef', '#f4fdff'),
    chest: (c, p) => scarf(c, '#3aa6dc', p),
    hat: (c, _p, y) => {
      curve(c, `M-26 ${y - 9}Q-30 ${y - 38} 0 ${y - 38}Q30 ${y - 38} 26 ${y - 9}Q14 ${y - 22} 0 ${y - 20}Q-14 ${y - 22} -26 ${y - 9}Z`, [-28, y - 38, 56, 29], '#52bde8', { ink: LINE_COOL });
      drawRoundedPoly(c, [-13, y - 33, -20, y - 52, -6, y - 42, 0, y - 59, 6, y - 42, 20, y - 52, 13, y - 33], 1.5, '#d8f7ff', { ink: LINE_COOL });
      for (const x of [-18, -6, 6, 18]) orb(c, x, y - 20 - (Math.abs(x) < 10 ? 3 : 0), 7, 5.5, '#ffffff', { line: 1.4, ink: LINE_COOL });
      drawRoundedPoly(c, [0, y - 31, 4.5, y - 26, 0, y - 21, -4.5, y - 26], 1, '#eafdff', { line: 1.2, ink: LINE_COOL });
    },
    front: (c, p) => {
      for (const [x, ty, r] of [[-38, -2, 6], [40, 20, 7], [36, -26, 4.5]] as const) twinkle(c, x, ty + p.sway * 3, r, '#eafdff');
    },
  },
  pip_aviator: {
    clockOnTop: true,
    body: '#b8804a', wing: '#90603a', belly: '#fbeac8', iris: '#5a3410',
    back: (c, p) => {
      // Cánh lượn bằng vải và gỗ.
      for (const side of [-1, 1]) swing(c, side * 16, 6, side * p.sway * 0.06, () => {
        curve(c, `M${side * 14} 2L${side * 50} -6Q${side * 56} 2 ${side * 49} 9Q${side * 40} 5 ${side * 35} 13Q${side * 27} 10 ${side * 22} 17L${side * 14} 14Z`, [side < 0 ? -54 : 14, -6, 40, 23], '#f0dcae');
        ink(c, `M${side * 16} 5L${side * 49} -4M${side * 35} -2L${side * 35} 12M${side * 24} 1L${side * 22} 16`, '#8a5a30', 1.8);
      });
    },
    chest: (c, p) => scarf(c, '#e4483f', p),
    hat: (c, _p, y) => {
      curve(c, `M-28 ${y + 9}Q-34 ${y - 34} 0 ${y - 34}Q34 ${y - 34} 28 ${y + 9}L19 ${y + 16}Q22 ${y - 16} 15 ${y - 18}Q0 ${y - 13} -15 ${y - 18}Q-22 ${y - 16} -19 ${y + 16}Z`, [-31, y - 34, 62, 50], '#8a4e28');
      ink(c, `M0 ${y - 33}V${y - 19}`, '#f0c690', 2);
      pill(c, -24, y - 26, 48, 6, 3, '#5a3114');
      for (const side of [-1, 1]) {
        orb(c, side * 10.5, y - 23, 10, 9, '#e0ac48');
        orb(c, side * 10.5, y - 23, 6.2, 5.6, '#7fd8f8', { line: 1.4, ink: LINE_COOL });
        twinkle(c, side * 10.5 - 2.500, y - 25, 2.600);
      }
    },
  },
  pip_moon_knight: {
    body: '#7d72b8', wing: '#5a5096', belly: '#e9e6ff', iris: '#5a2fd0',
    back: (c, p) => {
      cape(c, p, '#34357e', '#c9d6ff');
      for (const [x, ty] of [[-32, 24], [30, 20], [22, 31]] as const) twinkle(c, x + p.sway * 3, ty, 3.6, '#fff3b0');
    },
    chest: (c) => {
      curve(c, 'M-20 8Q0 16 20 8L17 26Q0 38 -17 26Z', [-20, 8, 40, 28], '#dfe6f4', { ink: LINE_COOL, line: 2 });
      curve(c, 'M4 16A7 7 0 1 0 7 27A5.500 5.500 0 1 1 4 16Z', [-7, 16, 15, 14], '#ffe07a', { line: 1.1 });
    },
    hat: (c, _p, y) => {
      for (const side of [-1, 1]) drawRoundedPoly(c, [side * 22, y - 12, side * 46, y - 30, side * 34, y - 28, side * 42, y - 44, side * 16, y - 27], 2, '#eef3fb', { ink: LINE_COOL, line: 2 });
      curve(c, `M-26 ${y - 8}Q-28 ${y - 37} 0 ${y - 37}Q28 ${y - 37} 26 ${y - 8}L19 ${y - 14}Q0 ${y - 22} -19 ${y - 14}Z`, [-27, y - 37, 54, 29], '#6a74bc', { ink: LINE_COOL });
      curve(c, `M3 ${y - 60}A14 14 0 1 0 13 ${y - 37}A11 11 0 1 1 3 ${y - 60}Z`, [-14, y - 60, 30, 28], '#ffd45a', { line: 2 });
      ink(c, `M-20 ${y - 20}Q0 ${y - 29} 20 ${y - 20}`, '#d5dde4', 3.4);
      drawRoundedPoly(c, [0, y - 29, 4.5, y - 24, 0, y - 19, -4.5, y - 24], 1, '#7ef0ff', { line: 1.2, ink: LINE_COOL });
    },
  },
  pip_emperor: {
    body: '#c99058', wing: '#a26a3c', belly: '#fff2d6', iris: '#a01428',
    back: (c, p) => cape(c, p, '#d8303f', '#ffd45a'),
    chest: (c) => {
      curve(c, 'M-27 6Q0 20 27 6Q30 14 25 18Q0 34 -25 18Q-30 14 -27 6Z', [-29, 6, 58, 27], '#ffffff', { line: 2 });
      for (const [x, ty] of [[-19, 14], [-8, 19], [8, 19], [19, 14]] as const) dot(c, x, ty, 1.8, '#3a2024');
      drawRoundedPoly(c, [0, 17, 6, 24, 0, 31, -6, 24], 1.5, '#e4343f', { line: 1.4 });
    },
    hat: (c, _p, y) => {
      drawRoundedPoly(c, [-20, y - 19, -27, y - 47, -10, y - 34, 0, y - 55, 10, y - 34, 27, y - 47, 20, y - 19], 2.500, '#ffc93c');
      pill(c, -21, y - 25, 42, 8, 4, '#e69a10');
      for (const [x, ty, color] of [[-27, y - 48, '#e4343f'], [0, y - 56, '#4ac6f5'], [27, y - 48, '#e4343f']] as const) orb(c, x, ty, 4, 4, color, { line: 1.4 });
      drawRoundedPoly(c, [0, y - 39, 5, y - 33, 0, y - 27, -5, y - 33], 1, '#e4343f', { line: 1.2 });
    },
    front: (c, p) => swing(c, 30, 30, p.sway * 0.08, () => {
      limb(c, 31, 34, 37, -2, 5, '#ffc93c');
      c.save();
      c.translate(38, -10);
      c.scale(0.28, 0.28);
      drawDie(c, 5);
      c.restore();
    }),
  },
  pip_lantern: {
    body: '#b0744a', wing: '#8a5632', belly: '#fde7c4', iris: '#c84a10',
    chest: (c) => {
      curve(c, 'M-21 7L0 22L21 7L24 30Q0 40 -24 30Z', [-24, 7, 48, 31], '#2f7a70', { line: 2 });
      ink(c, 'M-19 9L0 23L19 9', '#fff0b8', 3);
      pill(c, -19, 25, 38, 5.5, 2.6, '#d8343f', { line: 1.4 });
      orb(c, 0, 28, 4.6, 4.6, '#fff6e2', { line: 1.2 });
      ink(c, 'M0 23.500Q3 25.500 0 28Q-3 30.500 0 32.500', '#2a2a3a', 1.6);
    },
    hat: (c, p, y) => {
      // Mũ đạo sĩ vuông có dải lụa.
      drawRoundedPoly(c, [-15, y - 20, -18, y - 42, 0, y - 49, 18, y - 42, 15, y - 20], 3, '#2c3f5c', { ink: LINE_COOL });
      pill(c, -24, y - 24, 48, 7, 3, '#d9a441');
      orb(c, 0, y - 34, 6, 6, '#fff3c4', { line: 1.4 });
      ink(c, `M0 ${y - 39}v10M-5 ${y - 34}h10`, '#d8343f', 1.6);
      for (const side of [-1, 1]) curve(c, `M${side * 22} ${y - 21}Q${side * 40} ${y - 16} ${side * (38 + p.sway * 3)} ${y + 6}L${side * 32} ${y}Q${side * 34} ${y - 14} ${side * 22} ${y - 16}Z`, [side < 0 ? -41 : 22, y - 21, 19, 28], '#d8343f', { line: 2 });
    },
    front: (c, p) => {
      limb(c, -26, 20, -40, -20, 4, '#8a5a30');
      swing(c, -40, -20, p.sway * 0.25, () => {
        ink(c, 'M-40 -20v8', '#5a4632', 2);
        halo(c, -40, 2, 25, '#ffb84a', 0.85);
        orb(c, -40, 2, 11, 13, '#ff6a3a', { line: 2 });
        ink(c, 'M-45 -8Q-51 2 -45 12M-35 -8Q-29 2 -35 12', '#ffd45a', 1.6);
        dot(c, -40, 2, 4.5, '#fff3a8');
        pill(c, -47, -13, 14, 5, 2, '#d9a441', { line: 1.4 });
        pill(c, -47, 12, 14, 5, 2, '#d9a441', { line: 1.4 });
        ink(c, 'M-40 17v8', '#d8343f', 3);
      });
    },
  },
  pip_smith: {
    body: '#a8603a', wing: '#86462a', belly: '#f8dcb4', iris: '#d8440a',
    chest: (c) => {
      drawRoundedPoly(c, [-15, 8, 15, 8, 20, 33, -20, 33], 4, '#5a4652', { line: 2.2 });
      ink(c, 'M-15 10L-22 4M15 10L22 4', '#3a2a34', 3);
      for (const x of [-11, 11]) dot(c, x, 12, 2.2, '#ffc93c');
    },
    hat: (c, p, y) => {
      // Chỏm lửa và kính hàn.
      curve(c, `M-14 ${y - 20}Q-26 ${y - 38} -12 ${y - 40}Q-12 ${y - 50} ${-2 + p.sway * 3} ${y - 57}Q0 ${y - 44} 8 ${y - 44}Q14 ${y - 52} ${19 + p.sway * 3} ${y - 53}Q16 ${y - 40} 22 ${y - 34}Q24 ${y - 24} 14 ${y - 20}Z`, [-24, y - 57, 48, 37], '#ff7a1f');
      curve(c, `M-7 ${y - 23}Q-10 ${y - 34} ${p.sway * 2} ${y - 42}Q2 ${y - 32} 9 ${y - 33}Q12 ${y - 26} 7 ${y - 23}Z`, [-10, y - 42, 22, 19], '#ffd23f', { line: 0 });
      pill(c, -25, y - 23, 50, 7, 3.5, '#d8343f');
      for (const side of [-1, 1]) {
        pill(c, side * 10 - 9, y - 27, 18, 12, 5, '#3a3444', { ink: LINE_COOL });
        pill(c, side * 10 - 6, y - 24.500, 12, 7, 3, '#ffb02e', { line: 1, ink: LINE_COOL });
      }
    },
    front: (c, p) => swing(c, 28, 18, p.sway * 0.14, () => {
      limb(c, 28, 24, 40, -14, 5.5, '#8a5a30');
      pill(c, 28, -29, 26, 17, 5, '#8a96aa', { ink: LINE_COOL });
      pill(c, 25, -30, 7, 19, 3, '#ff8a2a', { line: 2 });
      halo(c, 40, -30, 13, '#ff9a24', 0.7);
      twinkle(c, 48, -36, 5, '#ffe36b');
    }),
  },
  pip_pharaoh: {
    body: '#c48a4c', wing: '#9c6636', belly: '#fff0cc', iris: '#0f7a86',
    back: (c, p) => {
      halo(c, 0, -10, 50, '#ffcf4a', 0.5);
      cape(c, p, '#1f8f9a', '#ffd45a');
    },
    chest: (c) => {
      // Vòng cổ bản rộng nhiều lớp.
      curve(c, 'M-26 5Q0 14 26 5Q26 30 0 32Q-26 30 -26 5Z', [-26, 5, 52, 27], '#ffc93c', { line: 2 });
      ink(c, 'M-22 12Q0 30 22 12', '#1f8f9a', 3.4);
      ink(c, 'M-18 9Q0 22 18 9', '#d8343f', 2.4);
      drawRoundedPoly(c, [0, 20, 5, 26, 0, 33, -5, 26], 1.5, '#4ac6f5', { line: 1.4 });
    },
    hat: (c, p, y) => {
      // Khăn Nemes sọc vàng xanh và rắn trán.
      for (const side of [-1, 1]) {
        curve(c, `M${side * 16} ${y - 26}Q${side * 40} ${y - 18} ${side * (38 + p.sway * 2)} ${y + 16}L${side * 25} ${y + 14}Q${side * 28} ${y - 8} ${side * 18} ${y - 16}Z`, [side < 0 ? -40 : 16, y - 26, 24, 42], '#ffc93c');
        ink(c, `M${side * 24} ${y - 14}L${side * 36} ${y - 12}M${side * 27} ${y - 4}L${side * 37} ${y - 2}M${side * 27} ${y + 6}L${side * 37} ${y + 8}`, '#1f5fa8', 3);
      }
      curve(c, `M-25 ${y - 13}Q-27 ${y - 45} 0 ${y - 45}Q27 ${y - 45} 25 ${y - 13}Q0 ${y - 27} -25 ${y - 13}Z`, [-26, y - 45, 52, 32], '#ffc93c');
      ink(c, `M-13 ${y - 41}Q-17 ${y - 32} -17 ${y - 21}M0 ${y - 44}V${y - 25}M13 ${y - 41}Q17 ${y - 32} 17 ${y - 21}`, '#1f5fa8', 3.4);
      orb(c, 0, y - 28, 4.6, 6, '#2fd0a8', { line: 1.4 });
      drawRoundedPoly(c, [0, y - 40, 4, y - 33, 0, y - 30, -4, y - 33], 1, '#d8343f', { line: 1.2 });
    },
    front: (c, p) => swing(c, 28, 24, p.sway * 0.1, () => {
      limb(c, 28, 34, 38, -8, 4, '#1f5fa8');
      ink(c, 'M38 -8Q38 -24 48 -20Q54 -14 46 -8', '#ffc93c', 5);
      twinkle(c, -38, -6 + p.sway * 3, 5, '#ffe9a0');
    }),
  },
  pip_bard: {
    body: '#b47a52', wing: '#8e5a3a', belly: '#fff3dc', iris: '#2a7a6a',
    back: (c, p) => {
      // Hộp đàn gió sau lưng, tay quay xoay.
      pill(c, -42, -2, 26, 30, 6, '#8a4a7a');
      orb(c, -29, 12, 7, 7, '#ffd45a', { line: 1.6 });
      c.save();
      c.translate(-29, 12);
      c.rotate(p.time * 2);
      ink(c, 'M0 0L10 0', '#5a2a4a', 3);
      dot(c, 10, 0, 2.6, '#fff0c0');
      c.restore();
    },
    chest: (c) => {
      curve(c, 'M-22 8Q0 18 22 8L20 30Q0 38 -20 30Z', [-22, 8, 44, 30], '#2f9c8a', { line: 2 });
      for (const ty of [16, 24]) for (const x of [-9, 9]) dot(c, x, ty, 2.2, '#ffd45a');
    },
    hat: (c, p, y) => {
      // Mũ phớt rộng vành cắm lông vũ.
      curve(c, `M-17 ${y - 20}Q-18 ${y - 40} 0 ${y - 41}Q18 ${y - 40} 17 ${y - 20}Z`, [-18, y - 41, 36, 21], '#6a3f8a');
      orb(c, 0, y - 20, 33, 6.5, '#7c4aa0');
      pill(c, -17, y - 27, 34, 6, 3, '#ffd45a', { line: 1.4 });
      curve(c, `M12 ${y - 28}Q${24 + p.sway * 3} ${y - 60} ${42 + p.sway * 4} ${y - 55}Q34 ${y - 44} 18 ${y - 24}Z`, [12, y - 60, 32, 36], '#ff7a8a', { line: 2 });
      ink(c, `M15 ${y - 27}Q26 ${y - 46} ${39 + p.sway * 4} ${y - 53}`, '#fff0f0', 1.6);
    },
    front: (c, p) => {
      // Nốt nhạc bay lên.
      for (const [x, ty, k] of [[34, 4, 0], [44, -20, 2], [-40, -26, 4]] as const) {
        const dy = Math.sin(p.time * 2 + k) * 4;
        orb(c, x, ty + dy, 4.4, 3.4, '#ffd45a', { line: 1.4 });
        ink(c, `M${x + 4} ${ty + dy}V${ty + dy - 14}q7 1 7 7`, '#ffd45a', 2.4);
      }
    },
  },
  pip_ninja: {
    body: '#8890a8', wing: '#646b86', belly: '#dfe4f0', iris: '#0f9a8a',
    back: (c, p) => {
      // Khăn mây bạc dài bay ngang.
      for (const [dy, k] of [[0, 1], [10, -0.6]] as const) {
        curve(c, `M10 ${-16 + dy}Q34 ${-34 + dy + p.sway * 7 * k} ${54} ${-22 + dy + p.sway * 6 * k}Q42 ${-20 + dy} 46 ${-12 + dy + p.sway * 4 * k}Q30 ${-18 + dy} 14 ${-6 + dy}Z`, [10, -34 + dy, 44, 28], '#dfe6f6', { ink: LINE_COOL, line: 2 });
      }
    },
    chest: (c) => {
      curve(c, 'M-22 10L0 24L22 10L22 30Q0 40 -22 30Z', [-22, 10, 44, 30], '#353a58', { ink: LINE_COOL, line: 2 });
      pill(c, -19, 25, 38, 6, 3, '#8a2f4a', { line: 1.4 });
    },
    hat: (c, _p, y) => {
      curve(c, `M-27 ${y - 5}Q-28 ${y - 35} 0 ${y - 35}Q28 ${y - 35} 27 ${y - 5}L20 ${y - 12}Q0 ${y - 16} -20 ${y - 12}Z`, [-28, y - 35, 56, 30], '#383d5e', { ink: LINE_COOL });
      pill(c, -24, y - 22, 48, 8, 3, '#b8c2d8', { ink: LINE_COOL });
      starShape(c, 0, y - 18, 6.5, 2.4, 4, '#eef4ff', { line: 1.2, ink: LINE_COOL });
    },
    front: (c, p, y) => {
      // Khăn che miệng.
      curve(c, `M-22 ${y + 10}Q0 ${y + 16} 22 ${y + 10}Q20 ${y + 24} 0 ${y + 25}Q-20 ${y + 24} -22 ${y + 10}Z`, [-22, y + 10, 44, 15], '#353a58', { ink: LINE_COOL, line: 2 });
      c.save();
      c.translate(-36, 12);
      c.rotate(p.time * 2.2);
      starShape(c, 0, 0, 13, 3.6, 4, '#dfe8f4', { line: 1.8, ink: LINE_COOL });
      dot(c, 0, 0, 2.4, '#3a4058');
      c.restore();
    },
  },
  pip_detective: {
    body: '#bd8858', wing: '#976640', belly: '#fff0d2', iris: '#3a7a3a',
    back: (c, p) => cape(c, p, '#b08650', '#6a4a24'),
    chest: (c) => {
      for (const side of [-1, 1]) drawRoundedPoly(c, [side * 3, 10, side * 24, 5, side * 19, 22], 2, '#c9a066', { line: 2 });
      orb(c, 0, 13, 3.4, 3.4, '#6a4a24', { line: 1.2 });
    },
    hat: (c, _p, y) => {
      // Mũ săn nai hai vành.
      for (const side of [-1, 1]) curve(c, `M${side * 16} ${y - 22}Q${side * 38} ${y - 24} ${side * 37} ${y - 13}Q${side * 28} ${y - 16} ${side * 15} ${y - 15}Z`, [side < 0 ? -38 : 15, y - 24, 23, 11], '#a87c48', { line: 2 });
      curve(c, `M-23 ${y - 16}Q-24 ${y - 42} 0 ${y - 42}Q24 ${y - 42} 23 ${y - 16}Q0 ${y - 24} -23 ${y - 16}Z`, [-24, y - 42, 48, 26], '#c9a066');
      ink(c, `M0 ${y - 41}V${y - 22}M-12 ${y - 38}Q-9 ${y - 29} -11 ${y - 21}M12 ${y - 38}Q9 ${y - 29} 11 ${y - 21}M-21 ${y - 30}Q0 ${y - 35} 21 ${y - 30}`, '#7a5428', 1.3);
      for (const side of [-1, 1]) orb(c, side * 3.4, y - 43, 4.4, 2.8, '#7a5428', { line: 1.4 }, side * 0.5);
    },
    front: (c, p) => swing(c, 26, 22, p.sway * 0.1, () => {
      limb(c, 24, 26, 32, 12, 6, '#6a3f22');
      orb(c, 39, 0, 14.500, 14.500, '#ffc93c');
      orb(c, 39, 0, 10.500, 10.500, '#c8f2ff', { line: 1.4, ink: LINE_COOL });
      ink(c, 'M33 -2Q35 -7 40 -8', '#ffffff', 2.6);
    }),
  },
  pip_star_mage: {
    body: '#9a78b8', wing: '#765896', belly: '#f8ecff', iris: '#6a28c8',
    back: (c, p) => {
      halo(c, 0, -8, 52, '#9a7aff', 0.55);
      cape(c, p, '#28306a', '#ffd45a');
      for (const [x, ty] of [[-28, 22], [26, 26], [12, 18]] as const) twinkle(c, x + p.sway * 2, ty, 3.4, '#ffe9a0');
    },
    chest: (c) => starShape(c, 0, 14, 8, 3.8, 5, '#ffd45a', { line: 1.4 }),
    hat: (c, p, y) => {
      curve(c, `M-19 ${y - 22}Q-8 ${y - 40} -6 ${y - 56}Q4 ${y - 64} 16 ${y - 58}Q8 ${y - 52} 10 ${y - 42}Q14 ${y - 32} 19 ${y - 22}Z`, [-19, y - 61, 38, 39], '#353f8a', { ink: LINE_COOL });
      orb(c, 0, y - 21, 31, 6.5, '#46529e', { ink: LINE_COOL });
      starShape(c, -3, y - 35, 6, 2.8, 5, '#ffd45a', { line: 1 });
      twinkle(c, 7, y - 47, 4, '#fff6c2');
      // Sao băng xoay quanh chóp mũ.
      const a = p.time * 1.6;
      const sx = Math.cos(a) * 26;
      const sy = y - 45 + Math.sin(a) * 7;
      ink(c, `M${sx - 13} ${sy - 3}L${sx - 3} ${sy}`, '#8fd8ff', 3);
      starShape(c, sx, sy, 5.5, 2.4, 5, '#fff08a', { line: 1.2 });
    },
    front: (c, p) => swing(c, 28, 24, p.sway * 0.12, () => {
      limb(c, 27, 30, 40, -4, 4.5, '#6a4a8a');
      halo(c, 42, -11, 15, '#ffe27a', 0.85);
      starShape(c, 42, -11, 11, 5, 5, '#ffd23f', { line: 2 });
    }),
  },
  pip_bean_king: {
    body: '#a8b858', wing: '#849440', belly: '#fbffd8', iris: '#3a6a14',
    back: (c, p) => {
      // Áo choàng lá đậu.
      for (const side of [-1, 1]) swing(c, side * 14, 6, side * p.sway * 0.08, () => {
        curve(c, `M${side * 10} 4Q${side * 44} 0 ${side * 46} 34Q${side * 24} 38 ${side * 10} 22Z`, [side < 0 ? -46 : 10, 2, 36, 36], '#4f9a3c');
        ink(c, `M${side * 14} 9Q${side * 32} 16 ${side * 42} 31`, '#c8f08a', 1.8);
      });
    },
    hat: (c, p, y) => {
      // Mầm đậu và vương miện xúc xắc.
      limb(c, -2, y - 38, -6 + p.sway * 2, y - 50, 3, '#4f9a3c');
      orb(c, -13 + p.sway * 2, y - 52, 9, 5, '#7cd04c', undefined, 0.45);
      orb(c, 2 + p.sway * 2, y - 55, 8, 4.6, '#8ee05c', undefined, -0.5);
      drawRoundedPoly(c, [-19, y - 21, -23, y - 37, -8, y - 31, 8, y - 31, 23, y - 37, 19, y - 21], 2.500, '#ffc93c');
      c.save();
      c.translate(1, y - 34);
      c.scale(0.25, 0.25);
      drawDie(c, 3);
      c.restore();
      for (const x of [-13, 13]) dot(c, x, y - 25, 2.600, '#e4343f');
    },
    front: (c, p) => {
      curve(c, 'M-44 10Q-30 2 -22 16Q-20 34 -36 34Q-46 30 -38 22Q-36 16 -44 10Z', [-46, 5, 26, 30], '#8ed04c', { line: 2 });
      for (const [x, ty] of [[-34, 13], [-29, 22], [-34, 29]] as const) orb(c, x, ty, 3.8, 3.8, '#d8f77a', { line: 1.1 });
      twinkle(c, 36, -18 + p.sway * 3, 5, '#f4ffb0');
    },
  },
  // Skin sự kiện: Pip chủ trì lễ hội, mũ chóp sọc, lồng đèn cầm tay và pháo giấy.
  pip_festival: {
    body: '#d9668a', wing: '#b84470', belly: '#fff4ec', iris: '#8a1f5a',
    back: (c, p) => {
      halo(c, 0, -14, 46, '#ffd76a', 0.5 + p.breath * 0.15);
      cape(c, p, '#5b3fa8', '#ffd45a');
    },
    chest: (c, p) => {
      scarf(c, '#ffc93c', p, false);
      for (const x of [-12, 0, 12]) dot(c, x, 16 - Math.abs(x) / 6, 2.4, '#e4343f');
    },
    hat: (c, p, y) => {
      swing(c, 0, y - 20, p.sway * 0.06, () => {
        drawRoundedPoly(c, [-17, y - 19, 2, y - 54, 19, y - 19], 3, '#ff5a6a');
        ink(c, `M-10 ${y - 31}L10 ${y - 27}M-4 ${y - 42}L7 ${y - 38}`, '#fff0a8', 3.2);
        pill(c, -20, y - 23, 42, 7, 3.5, '#ffd45a');
        starShape(c, 2, y - 56, 8, 3.6, 5, '#ffe27a', { line: 1.4 });
      });
    },
    front: (c, p) => {
      swing(c, 34, 2, p.sway * 0.18, () => {
        ink(c, 'M26 14L36 -2', '#7a4a22', 3);
        halo(c, 37, 8, 14, '#ffb02e', 0.8);
        orb(c, 37, 9, 9, 10.5, '#ff6a3a');
        pill(c, 31, -3, 12, 4.5, 2, '#ffd45a');
        pill(c, 31, 18, 12, 4.5, 2, '#ffd45a');
      });
      for (const [x, ty, color] of [[-40, -22, '#6dffa0'], [-34, 2, '#4ac6f5'], [30, -34, '#ff8ad8'], [42, -20, '#ffe27a']] as const) twinkle(c, x, ty + p.sway * 3, 4.5, color);
    },
  },
};

export const PIP_SKIN_IDS = Object.keys(LOOKS);

function wing(c: Ctx, side: number, color: string, angle: number): void {
  swing(c, side * 19, 9, side * angle, () => {
    curve(c, `M${side * 16} 5Q${side * 32} 8 ${side * 32} 26Q${side * 29} 24 ${side * 27} 27Q${side * 25} 23 ${side * 22} 26Q${side * 16} 20 ${side * 16} 5Z`, [side < 0 ? -32 : 16, 5, 16, 22], color, { line: 2.4 });
    ink(c, `M${side * 20} 13q${side * 5} 3 ${side * 8} 0M${side * 21} 19q${side * 3} 2.500 ${side * 6} 0`, darken(color, 0.3), 1.2);
  });
}

function drawClock(c: Ctx, pose: Pose): void {
  // Đồng hồ bạc chạm trổ, phát sáng dịu.
  halo(c, 0, 23, 17, '#aef6ff', 0.55 + pose.breath * 0.15);
  orb(c, 0, 23, 9.500, 9.500, '#cdd8e6', { ink: LINE_COOL, line: 1.8 });
  orb(c, 0, 23, 6.6, 6.6, '#f4feff', { ink: LINE_COOL, line: 1, flat: true });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    dot(c, Math.cos(a) * 8, 23 + Math.sin(a) * 8, 0.65, '#5a6a84');
    if (i % 3 === 0) dot(c, Math.cos(a) * 4.8, 23 + Math.sin(a) * 4.8, 0.8, '#1f8f8a');
  }
  const hand = pose.time * 0.9 - 2.2;
  ink(c, `M0 23L${Math.cos(hand) * 4.8} ${23 + Math.sin(hand) * 4.8}M0 23L3 21`, '#2a3450', 1.3);
  dot(c, 0, 23, 1.2, '#d8343f');
}

/** `raised` = giơ cánh ăn mừng (khung mở đầu). */
export function drawPip(c: Ctx, skinId: string, pose: Pose = REST, opt: { raised?: boolean; shadow?: boolean } = {}): void {
  const k = LOOKS[skinId] ?? LOOKS.pip_explorer!;
  if (opt.shadow !== false) drawContactShadow(c, 30);
  c.save();
  c.translate(0, GROUND);
  c.scale(1 - pose.breath * 0.014, 1 + pose.breath * 0.02);
  c.translate(0, -GROUND);
  const y = HEAD_Y - pose.breath * 1.1;
  k.back?.(c, pose);
  for (const side of [-1, 1]) {
    orb(c, side * 9, 33, 8, 4.6, '#f2a428');
    ink(c, `M${side * 9 - 3} 32v4M${side * 9 + 3} 32v4`, '#a8620a', 1.2);
  }
  // Thân tròn.
  orb(c, 0, 17, 22, 19, k.body);
  orb(c, 0, 20, 15, 14.500, k.belly, { line: 1.2, flat: true });
  const flap = opt.raised ? 2.1 : 0.08 + pose.sway * 0.14;
  for (const side of [-1, 1]) wing(c, side, k.wing, -flap);
  if (!k.clockOnTop) drawClock(c, pose);
  k.chest?.(c, pose);
  if (k.clockOnTop) drawClock(c, pose);
  // Chỏm tai rồi tới đầu to.
  for (const side of [-1, 1]) {
    swing(c, side * 17, y - 14, side * pose.sway * 0.07, () => {
      curve(c, `M${side * 9} ${y - 17}Q${side * 20} ${y - 22} ${side * 35} ${y - 34}Q${side * 34} ${y - 27} ${side * 30} ${y - 23}Q${side * 34} ${y - 22} ${side * 32} ${y - 17}Q${side * 28} ${y - 9} ${side * 24} ${y - 2}Z`, [side < 0 ? -35 : 9, y - 34, 26, 32], k.body);
    });
  }
  orb(c, 0, y, 28, 23, k.body);
  // Đĩa mặt kem hình tim.
  c.fillStyle = k.belly;
  c.fill(new Path2D(`M0 ${y - 7}C6 ${y - 18} 25 ${y - 15} 24 ${y + 2}C24 ${y + 16} 10 ${y + 20} 0 ${y + 20}C-10 ${y + 20} -24 ${y + 16} -24 ${y + 2}C-25 ${y - 15} -6 ${y - 18} 0 ${y - 7}Z`));
  ink(c, `M-4 ${y - 20}q4 5 0 9M3 ${y - 19}q3 3 2 6`, lighten(k.body, 0.4), 1.4);
  drawGlossyEyes(c, 0, y + 1, 11, 7.8, { iris: k.iris, blink: pose.blink, shut: pose.lid, look: pose.look });
  blush(c, 0, y + 11.5, 18, 4);
  // Mỏ vàng bo tròn.
  curve(c, `M-5.500 ${y + 8}Q0 ${y + 5} 5.500 ${y + 8}Q4 ${y + 13} 0 ${y + 16}Q-4 ${y + 13} -5.500 ${y + 8}Z`, [-5.5, y + 6, 11, 10], '#ffb62e', { line: 1.6 });
  k.hat(c, pose, y);
  k.front?.(c, pose, y);
  c.restore();
}
