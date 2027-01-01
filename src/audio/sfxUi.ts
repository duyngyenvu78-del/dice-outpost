// Âm giao diện tổng hợp bằng Web Audio, không tải file. Chỉ mở AudioContext sau thao tác chạm đầu tiên.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = true;
let touched = false;

export function setSfxEnabled(on: boolean): void {
  enabled = on;
  if (master && ctx) master.gain.setValueAtTime(on ? 0.5 : 0, ctx.currentTime);
}

function unlock(): void {
  touched = true;
  if (ctx?.state === 'suspended') void ctx.resume();
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
}

function audio(): AudioContext | null {
  if (!enabled || !touched || typeof AudioContext === 'undefined') return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function envelope(c: AudioContext, at: number, dur: number, peak: number): GainNode {
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  gain.connect(master!);
  return gain;
}

function tone(freq: number, dur: number, peak: number, type: OscillatorType = 'sine', delay = 0, slideTo = freq): void {
  const c = audio();
  if (!c) return;
  const at = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo !== freq) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  osc.connect(envelope(c, at, dur, peak));
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function hiss(dur: number, peak: number, cutoff: number, delay = 0): void {
  const c = audio();
  if (!c) return;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate / 2, c.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const at = c.currentTime + delay;
  const source = c.createBufferSource();
  source.buffer = noise;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = cutoff;
  source.connect(filter);
  filter.connect(envelope(c, at, dur, peak));
  source.start(at);
  source.stop(at + dur + 0.02);
}

/** Tick gỗ–đá êm. */
export function playTap(): void {
  tone(420, 0.07, 0.22, 'triangle', 0, 240);
  hiss(0.03, 0.1, 1800);
}

/** Lắc hộp. */
export function playShake(): void {
  for (let i = 0; i < 4; i++) {
    hiss(0.05, 0.12 + i * 0.03, 900 + i * 220, i * 0.08);
    tone(150 + i * 18, 0.05, 0.1, 'triangle', i * 0.08);
  }
}

/** Vỡ sáp + chuông sáng. */
export function playSealCrack(): void {
  hiss(0.16, 0.45, 2600);
  tone(190, 0.18, 0.4, 'sine', 0, 60);
  tone(1318, 0.5, 0.16, 'sine', 0.04);
  tone(1976, 0.42, 0.1, 'sine', 0.08);
}

const STEPS = [0, 2, 4, 7, 9];
const pitch = (base: number, step: number): number => base * 2 ** ((STEPS[step % 5]! + 12 * Math.floor(step / 5)) / 12);

/** Món bật ra: bậc càng hiếm âm càng cao. */
export function playItemPop(rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic', delay = 0): void {
  const step = { common: 0, rare: 2, epic: 4, legendary: 6, mythic: 8 }[rarity];
  tone(pitch(392, step), 0.16, 0.2, 'triangle', delay);
  if (step >= 6) tone(pitch(784, step), 0.24, 0.08, 'sine', delay + 0.04);
}

/** Đinh pha lê, cao dần theo từng hạt đáp đích. */
export function playLootDing(index: number): void {
  const freq = pitch(1046, Math.min(index, 9));
  tone(freq, 0.14, 0.13);
  tone(freq * 2.01, 0.08, 0.04);
}

/** Hợp âm ấm cho gói lớn. */
export function playRoyalFanfare(): void {
  [261.6, 329.6, 392, 523.3].forEach((freq, i) => {
    tone(freq, 0.9 - i * 0.08, 0.14, 'triangle', i * 0.09);
    tone(freq * 2, 0.6, 0.04, 'sine', i * 0.09);
  });
}
