// Nhạc nền tổng hợp: vòng 8 ô nhịp ngũ cung (C D E G A), chỉ sine / triangle qua lowpass, ADSR mềm.
import { output } from './engine.ts';

export type Scene = 'lobby' | 'battle';

export interface Note { midi: number; beats: number; peak: number; type: 'sine' | 'triangle'; attack: number }

const TEMPO: Record<Scene, number> = { lobby: 82, battle: 92 };
const CHORDS = [[48, 55, 64], [45, 52, 60], [50, 57, 64], [43, 50, 57]];
/** Mỗi dòng là một ô 4/4 chia 8 phách nhỏ; 0 = nghỉ. */
const MELODY = [
  [76, 0, 79, 0, 81, 0, 79, 0], [76, 0, 0, 72, 74, 0, 0, 0], [74, 0, 76, 0, 81, 0, 76, 0], [74, 0, 0, 0, 67, 0, 69, 0],
  [72, 0, 76, 0, 79, 0, 84, 0], [81, 0, 0, 79, 76, 0, 0, 0], [74, 0, 76, 0, 79, 0, 74, 0], [72, 0, 0, 0, 0, 0, 0, 0],
];
export const LOOP_STEPS = MELODY.length * 8;

/** Các nốt bắt đầu ở bước `step` (1 bước = nửa phách). */
export function notesAt(scene: Scene, step: number): Note[] {
  const bar = Math.floor(step / 8) % MELODY.length;
  const beat = step % 8;
  const chord = CHORDS[bar % CHORDS.length]!;
  const notes: Note[] = [];
  if (beat === 0) for (const midi of chord) notes.push({ midi, beats: 4, peak: 0.16, type: 'sine', attack: 0.35 });
  const lead = MELODY[bar]![beat]!;
  if (lead) notes.push({ midi: lead, beats: 1.6, peak: scene === 'battle' ? 0.22 : 0.26, type: scene === 'battle' ? 'triangle' : 'sine', attack: 0.03 });
  // Trong trận thêm nhịp bass nhẹ và rải hợp âm, cùng motif với Sảnh.
  if (scene === 'battle') {
    if (beat % 4 === 0) notes.push({ midi: chord[0]!, beats: 0.9, peak: 0.3, type: 'triangle', attack: 0.02 });
    else if (beat % 2 === 0) notes.push({ midi: chord[1 + (beat % 3 ? 0 : 1)]! + 12, beats: 0.7, peak: 0.1, type: 'triangle', attack: 0.02 });
  }
  return notes;
}

const FADE = 0.9;
const AHEAD = 0.6;

interface Layer { scene: Scene; gain: GainNode; filter: BiquadFilterNode; step: number; next: number }

let scene: Scene = 'lobby';
let playing = false;
let layer: Layer | null = null;
let timer: ReturnType<typeof setInterval> | undefined;

/** Hạ dần rồi tháo lớp đang phát, để chuyển cảnh không kêu "tách". */
function fadeOut(): void {
  const old = layer;
  if (!old) return;
  layer = null;
  const now = old.gain.context.currentTime;
  old.gain.gain.cancelScheduledValues(now);
  old.gain.gain.setValueAtTime(old.gain.gain.value, now);
  old.gain.gain.linearRampToValueAtTime(0, now + FADE);
  setTimeout(() => { old.gain.disconnect(); old.filter.disconnect(); }, (FADE + 0.2) * 1000);
}

function play(c: AudioContext, into: Layer, note: Note, at: number, beat: number): void {
  const osc = c.createOscillator();
  const env = c.createGain();
  const dur = note.beats * beat;
  const attack = Math.min(note.attack, dur / 3);
  osc.type = note.type;
  osc.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(note.peak, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(env);
  env.connect(into.filter);
  osc.onended = () => env.disconnect();
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

/** Xếp lịch trước một đoạn ngắn theo đồng hồ của AudioContext. */
function tick(): void {
  const out = output('bgm');
  if (!out) return;
  const { ctx, bus } = out;
  if (!layer) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = scene === 'battle' ? 2200 : 1600;
    filter.connect(gain);
    gain.connect(bus);
    layer = { scene, gain, filter, step: 0, next: ctx.currentTime + 0.05 };
  }
  const beat = 60 / TEMPO[layer.scene];
  // Timer bị trình duyệt hãm thì bỏ qua phần trễ, không phát dồn.
  if (layer.next < ctx.currentTime) layer.next = ctx.currentTime + 0.05;
  while (layer.next < ctx.currentTime + AHEAD) {
    for (const note of notesAt(layer.scene, layer.step)) play(ctx, layer, note, layer.next, beat);
    layer.step = (layer.step + 1) % LOOP_STEPS;
    layer.next += beat / 2;
  }
}

/** Gọi bao nhiêu lần cũng chỉ có một vòng lặp và một timer. */
export function setBgm(next: Scene, on: boolean): void {
  if (layer && (!on || layer.scene !== next)) fadeOut();
  scene = next;
  playing = on;
  if (playing && timer === undefined) timer = setInterval(tick, 150);
  else if (!playing && timer !== undefined) { clearInterval(timer); timer = undefined; }
}
