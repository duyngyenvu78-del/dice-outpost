// Một AudioContext duy nhất cho cả SFX và BGM: 2 bus âm lượng → limiter mềm → loa. Không tải file.
const LEVEL = { sfx: 0.3, bgm: 0.12 } as const;
export type Channel = keyof typeof LEVEL;

let ctx: AudioContext | null = null;
const buses: Partial<Record<Channel, GainNode>> = {};
const enabled: Record<Channel, boolean> = { sfx: true, bgm: true };
let touched = false;
/** Lý do đang giữ tiếng: trang bị ẩn / đóng, app Android vào nền, đang chạy quảng cáo. */
const holds = new Set<string>();

const quiet = (): boolean => holds.size > 0 || document.hidden;

export function setAudioHold(reason: 'page' | 'app' | 'ad', on: boolean): void {
  if (on) holds.add(reason);
  else holds.delete(reason);
  if (ctx) void (quiet() ? ctx.suspend() : ctx.resume()).catch(() => {});
}

/** Tạo context nếu chưa có và đánh thức nó. Iframe chặn autoplay thì im lặng, không ném lỗi. */
function wake(): void {
  try {
    if (!ctx) {
      const next = new AudioContext();
      const limiter = next.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 12;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      limiter.connect(next.destination);
      for (const channel of ['sfx', 'bgm'] as const) {
        const gain = next.createGain();
        gain.gain.value = enabled[channel] ? LEVEL[channel] : 0;
        gain.connect(limiter);
        buses[channel] = gain;
      }
      ctx = next;
    }
    if (ctx.state !== 'running' && !quiet()) void ctx.resume().catch(() => {});
  } catch {
    // Không có Web Audio: chơi tiếp không tiếng.
  }
}

/** Context + bus của kênh, chỉ khi phát được ngay (không xếp hàng tiếng để rồi dồn ra một lúc). */
export function output(channel: Channel): { ctx: AudioContext; bus: GainNode } | null {
  if (!enabled[channel] || !touched || quiet()) return null;
  if (ctx?.state !== 'running') wake();
  const bus = buses[channel];
  return ctx?.state === 'running' && bus ? { ctx, bus } : null;
}

export function setChannel(channel: Channel, on: boolean): void {
  enabled[channel] = on;
  const bus = buses[channel];
  if (bus && ctx) bus.gain.setTargetAtTime(on ? LEVEL[channel] : 0, ctx.currentTime, 0.05);
}

function unlock(): void {
  // Cảm ứng: `pointerdown` chưa tính là thao tác người dùng, đợi `pointerup` / `touchend`.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  touched = true;
  wake();
}

// Gắn một lần ở cấp module nên StrictMode / re-render không nhân đôi listener.
if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(type, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    void (quiet() ? ctx.suspend() : ctx.resume()).catch(() => {});
  });
  window.addEventListener('pagehide', () => setAudioHold('page', true));
  window.addEventListener('pageshow', () => setAudioHold('page', false));
}
