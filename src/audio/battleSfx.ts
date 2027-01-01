// Âm trong trận: đọc SimEvent và so sánh SimState giữa hai lần lấy mẫu. Lõi game không biết tới âm thanh.
import type { SimEvent, SimState } from '../game/types.ts';
import { playBoss, playCoin, playDefeat, playHit, playKill, playMerge, playMythic, playRoll, playVictory } from './sfx.ts';

/** Chỉ thao tác của Bạn mới kêu, để Bot AI không làm ồn. */
export function playEventSfx(events: SimEvent[]): void {
  for (const e of events) {
    if ('side' in e && e.side !== 'player') continue;
    switch (e.type) {
      case 'summon': case 'gamble_hit': case 'gamble_miss': case 'dice_roll': playRoll(); break;
      case 'merge': playMerge(); break;
      case 'forge_mythic': playMythic(); break;
      case 'sell': case 'bounty_complete': playCoin(); break;
      case 'boss_spawn': playBoss(); break;
      case 'boss_clear': playKill(); break;
      case 'match_win': playVictory(); break;
      case 'match_lose': playDefeat(); break;
    }
  }
}

export interface CombatSample { state: SimState; hp: Map<number, number>; coins: number }
export interface CombatCues { hit: boolean; kill: boolean; coin: boolean }

export function sampleCombat(state: SimState, before: CombatSample | null): { sample: CombatSample; cues: CombatCues } {
  const sample: CombatSample = { state, hp: new Map(), coins: state.sides.player.coins };
  const cues: CombatCues = { hit: false, kill: false, coin: false };
  for (const enemy of state.enemies) if (!enemy.dead) sample.hp.set(enemy.uid, enemy.hp);
  // Trận mới là một state khác: không so với trận cũ.
  if (before?.state === state) {
    for (const [uid, hp] of before.hp) {
      const now = sample.hp.get(uid);
      if (now === undefined) cues.kill = true;
      else if (now < hp) cues.hit = true;
    }
    cues.coin = sample.coins > before.coins;
  }
  return { sample, cues };
}

export function playCombatSfx(cues: CombatCues): void {
  if (cues.kill) playKill();
  else if (cues.hit) playHit();
  if (cues.coin) playCoin();
}
