// PRNG mulberry32. Trạng thái là một số nguyên nằm trong SimState nên trận đấu lưu/tái lập được.
// Lõi simulation TUYỆT ĐỐI không dùng Math.random().

export interface RngHolder {
  rngState: number;
}

export function seedRng(seed: number): number {
  return seed >>> 0;
}

/** Số thực trong [0, 1). Làm thay đổi holder.rngState. */
export function nextFloat(holder: RngHolder): number {
  holder.rngState = (holder.rngState + 0x6d2b79f5) >>> 0;
  let t = holder.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextInt(holder: RngHolder, maxExclusive: number): number {
  return maxExclusive <= 0 ? 0 : Math.floor(nextFloat(holder) * maxExclusive);
}

export function pick<T>(holder: RngHolder, list: readonly T[]): T {
  return list[nextInt(holder, list.length)] as T;
}

export function mulberry32(seed: number): () => number {
  const holder: RngHolder = { rngState: seedRng(seed) };
  return () => nextFloat(holder);
}
