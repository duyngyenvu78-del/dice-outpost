// Sự Kiện Xoay Tuần: 3 luật biến thể luân phiên theo tuần thực. Trận thường không bị ảnh hưởng.
export const EVENT_IDS = ['dice_rain', 'boss_rush', 'golden_fair'] as const;
export type EventId = (typeof EVENT_IDS)[number];

export const EVENT_RULES = {
  /** Mưa Xúc Xắc: mỗi 4 wave thưởng thêm 1 Đá, quái nhanh hơn. */
  dice_rain: { enemySpeed: 1.1, stoneEvery: 4, extraMinis: false, leaderHp: 1.18, summonDiscount: 0, coinRate: 1 },
  /** Săn Boss Tốc Chiến: thêm Mini-Boss ở wave x3 và x8, thủ lĩnh trâu hơn. */
  boss_rush: { enemySpeed: 1, stoneEvery: 0, extraMinis: true, leaderHp: 1.3, summonDiscount: 0, coinRate: 1 },
  /** Phiên Chợ Vàng: triệu hồi rẻ hơn, Xu thưởng ×1.5. */
  golden_fair: { enemySpeed: 1, stoneEvery: 0, extraMinis: false, leaderHp: 1, summonDiscount: 3, coinRate: 1.5 },
} as const;

export interface EventGoal {
  wave: number;
  spins: number;
  jadeKeys: number;
  coins: number;
}

export const EVENT_GOALS: Record<EventId, readonly EventGoal[]> = {
  dice_rain: [{ wave: 15, spins: 2, jadeKeys: 0, coins: 200 }, { wave: 30, spins: 3, jadeKeys: 1, coins: 0 }],
  boss_rush: [{ wave: 15, spins: 1, jadeKeys: 1, coins: 0 }, { wave: 30, spins: 2, jadeKeys: 2, coins: 0 }],
  golden_fair: [{ wave: 15, spins: 1, jadeKeys: 0, coins: 500 }, { wave: 30, spins: 2, jadeKeys: 1, coins: 1200 }],
};

const DAY_MS = 86_400_000;
/** Thứ Hai đầu tiên sau Unix epoch. */
const FIRST_MONDAY = Date.UTC(1970, 0, 5);

const utc = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const weekNumber = (day: string): number => Math.floor((utc(day) - FIRST_MONDAY) / (7 * DAY_MS));

export const eventFor = (today: string): EventId => EVENT_IDS[((weekNumber(today) % EVENT_IDS.length) + EVENT_IDS.length) % EVENT_IDS.length]!;
/** Số ngày còn lại của tuần, tính cả hôm nay. */
export const eventDaysLeft = (today: string): number => 7 - ((new Date(utc(today)).getUTCDay() + 6) % 7);
export const isWeekend = (today: string): boolean => [0, 5, 6].includes(new Date(utc(today)).getUTCDay());
