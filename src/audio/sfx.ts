// Hiệu ứng tổng hợp bằng Web Audio, chỉ sóng mềm (sine / triangle). Context và limiter nằm ở engine.ts.
import { output, setChannel } from './engine.ts';

/** Trần số nguồn âm đang kêu, để lúc đông quái không rè. */
const MAX_VOICES = 16;

let noise: AudioBuffer | null = null;
let voices = 0;
const lastPlayed: Record<string, number> = {};

export function setSfxEnabled(on: boolean): void {
  setChannel('sfx', on);
}

// Mọi nút bấm (kể cả đổi tab) đều kêu "click"; bắt ở pha capture vì hộp thoại chặn bubbling.
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('button')) playClick(); }, { capture: true });
}

function audio(): { ctx: AudioContext; bus: GainNode } | null {
  return voices >= MAX_VOICES ? null : output('sfx');
}

function track(source: AudioScheduledSourceNode, gain: GainNode): void {
  voices += 1;
  source.onended = () => { voices -= 1; gain.disconnect(); };
}

/** True nếu tiếng `name` chưa kêu trong `gap` ms vừa qua. */
function ready(name: string, gap: number): boolean {
  const now = performance.now();
  if (now - (lastPlayed[name] ?? -Infinity) < gap) return false;
  lastPlayed[name] = now;
  return true;
}

function envelope(c: AudioContext, bus: GainNode, at: number, dur: number, peak: number): GainNode {
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  gain.connect(bus);
  return gain;
}

function tone(freq: number, dur: number, peak: number, type: OscillatorType = 'sine', delay = 0, slideTo = freq): void {
  const out = audio();
  if (!out) return;
  const c = out.ctx;
  const at = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo !== freq) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  const gain = envelope(c, out.bus, at, dur, peak);
  osc.connect(gain);
  track(osc, gain);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function hiss(dur: number, peak: number, cutoff: number, delay = 0): void {
  const out = audio();
  if (!out) return;
  const c = out.ctx;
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
  const gain = envelope(c, out.bus, at, dur, peak);
  filter.connect(gain);
  track(source, gain);
  source.start(at);
  source.stop(at + dur + 0.02);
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

/** Tick gỗ–đá êm. */
export function playClick(): void {
  if (!ready('click', 60)) return;
  tone(420, 0.07, 0.22, 'triangle', 0, 240);
  hiss(0.03, 0.1, 1800);
}

/** Xúc xắc lăn lộc cộc rồi "póc". */
export function playRoll(): void {
  if (!ready('roll', 90)) return;
  [0, 0.045, 0.1].forEach((delay, i) => {
    hiss(0.025, 0.14, 1500 + i * 500, delay);
    tone(260 + i * 60, 0.04, 0.16, 'triangle', delay);
  });
  tone(520, 0.1, 0.18, 'sine', 0.15, 880);
}

/** Ba nốt đi lên: 3 con nhập một. */
export function playMerge(): void {
  if (!ready('merge', 90)) return;
  [0, 2, 4].forEach((step, i) => tone(pitch(523, step), 0.12, 0.2, 'triangle', i * 0.07));
  tone(pitch(1046, 5), 0.22, 0.1, 'sine', 0.21);
}

/** Búa rèn + hợp âm sáng. */
export function playMythic(): void {
  if (!ready('mythic', 300)) return;
  playSealCrack();
  playRoyalFanfare();
}

export function playHit(): void {
  if (!ready('hit', 110)) return;
  hiss(0.035, 0.08, 1100);
  tone(210, 0.045, 0.07, 'triangle', 0, 130);
}

export function playKill(): void {
  if (!ready('kill', 120)) return;
  tone(330, 0.09, 0.13, 'sine', 0, 760);
  hiss(0.05, 0.07, 2400);
}

/** Giãn thưa hơn hit/kill vì Xu về liên tục. */
export function playCoin(): void {
  if (!ready('coin', 250)) return;
  tone(1318, 0.06, 0.07);
  tone(1760, 0.12, 0.07, 'sine', 0.05);
}

/** Còi trầm hai hồi. */
export function playBoss(): void {
  if (!ready('boss', 1500)) return;
  [0, 0.28].forEach((delay) => {
    tone(147, 0.24, 0.45, 'triangle', delay, 110);
    tone(208, 0.24, 0.2, 'sine', delay, 156);
  });
}

export function playVictory(): void {
  if (!ready('victory', 500)) return;
  [0, 2, 4, 5].forEach((step, i) => tone(pitch(523, step), i === 3 ? 0.55 : 0.16, 0.22, 'triangle', i * 0.12));
}

export function playDefeat(): void {
  if (!ready('defeat', 500)) return;
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, i === 3 ? 0.6 : 0.2, 0.2, 'triangle', i * 0.15));
}
