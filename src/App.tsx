// SANDBOX DEBUG — harness kiểm lõi simulation. Prompt 2 sẽ thay bằng đồ họa studio hoàn chỉnh.
import { useEffect, useMemo, useRef, useState } from 'react';
import Arena from './Arena.tsx';
import { createPlatformAdapter } from './adapters/index.ts';
import { eventText } from './eventText.ts';
import { AI_PROFILES } from './game/ai.ts';
import { BOUNTIES, bountyValue } from './game/bounties.ts';
import { allRecipeProgress } from './game/recipes.ts';
import * as sim from './game/sim.ts';
import type { ActionResult, AiProfileId, GambleTierId, SimEvent, SimState, UpgradeTrack } from './game/types.ts';
import { getUnit } from './game/units.ts';
import { browserStore, loadSave, writeSave, type SaveData } from './storage.ts';

const adapter = createPlatformAdapter();
const SPEEDS = [1, 2, 3] as const;
const TIERS: GambleTierId[] = ['safe', 'risky', 'all_in'];
const TRACKS: { id: UpgradeTrack; label: string }[] = [
  { id: 'common_rare', label: 'Thường + Hiếm' },
  { id: 'epic', label: 'Sử Thi' },
  { id: 'legendary_mythic', label: 'Huyền + Thần' },
];
const FAILS: Record<string, string> = {
  not_playing: 'Trận đã kết thúc', not_enough_coins: 'Thiếu Xu', not_enough_stones: 'Thiếu Đá Phép', board_full: 'Bàn đã đầy',
  invalid_cell: 'Ô không hợp lệ', empty_cell: 'Ô trống', not_enough_stack: 'Cần đủ 3 quân giống nhau',
  not_mergeable: 'Bậc này không hợp nhất', missing_ingredients: 'Thiếu nguyên liệu', max_level: 'Đã tối đa cấp', need_confirm: 'Bấm lần nữa để bán Thần Thoại',
};

const params = new URLSearchParams(window.location.search);
const DEBUG = params.has('debug');

function newSeed(): number {
  const fromUrl = Number(params.get('seed'));
  return params.has('seed') && Number.isFinite(fromUrl) ? fromUrl >>> 0 : Date.now() >>> 0;
}

function persist(change: (save: SaveData) => void): void {
  const store = browserStore();
  const save = loadSave(store);
  change(save);
  writeSave(store, save, window.location.search);
}

export default function App() {
  const initialSpeed = useMemo(() => loadSave(browserStore()).settings.speed, []);
  const create = (profile: AiProfileId, speed: 1 | 2 | 3) => {
    const state = sim.createGame({ seed: newSeed(), aiProfile: profile });
    state.speed = speed;
    return state;
  };
  const stateRef = useRef<SimState | null>(null);
  stateRef.current ??= create('balanced', initialSpeed);
  const state = stateRef.current;

  const [, setFrame] = useState(0);
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [sellArmed, setSellArmed] = useState(false);
  const [notice, setNotice] = useState('Chọn một quân ở bàn dưới để bán, hợp nhất hoặc đổi chỗ.');
  const logId = useRef(0);
  const repaint = () => setFrame((n) => n + 1);

  function publish(events: SimEvent[]) {
    if (events.length === 0) return;
    const current = stateRef.current!;
    for (const e of events) {
      if (e.type === 'match_win' || e.type === 'match_lose') {
        persist((save) => {
          save.bestWave = Math.max(save.bestWave, current.wave);
          if (e.type === 'match_win') save.totalClears += 1;
        });
      }
    }
    // Log bỏ qua summon/move của AI cho đỡ ngập.
    const lines = events
      .filter((e) => !((e.type === 'summon' || e.type === 'move') && e.side === 'ally'))
      .map((e) => ({ id: ++logId.current, text: eventText(e) }))
      .reverse();
    setLog((old) => [...lines, ...old].slice(0, 60));
  }

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      publish(sim.tick(stateRef.current!, (now - last) / 1000));
      last = now;
      repaint();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    if (DEBUG) Object.assign(window, { __outpost: () => stateRef.current });
    return () => cancelAnimationFrame(frame);
  }, []);

  /** Chạy 1 action của người chơi rồi xả sự kiện (kể cả khi đang Pause). */
  function act(run: (s: SimState) => ActionResult, success?: string) {
    const result = run(stateRef.current!);
    setNotice(result.ok ? success ?? 'OK' : FAILS[result.reason] ?? result.reason);
    publish(sim.drainEvents(stateRef.current!));
    setSellArmed(!result.ok && result.reason === 'need_confirm');
    repaint();
  }

  function onCell(index: number) {
    setSellArmed(false);
    const board = stateRef.current!.sides.player.board;
    if (selected === null) {
      if (board[index]!.unitId) setSelected(index);
    } else if (selected === index) {
      setSelected(null);
    } else {
      act((s) => sim.moveUnit(s, 'player', selected, index), 'Đã đổi chỗ');
      setSelected(null);
    }
  }

  function reset(profile: AiProfileId = state.aiProfile) {
    stateRef.current = create(profile, state.speed);
    setLog([]);
    setSelected(null);
    setSellArmed(false);
    setNotice('Trận mới.');
    repaint();
  }

  async function revive() {
    const target = stateRef.current!;
    const ad = await adapter.showRewarded('revive');
    if (!ad.rewarded || target !== stateRef.current) return;
    const result = sim.reviveKnockback(target);
    setNotice(result.ok ? `Hồi sinh: xóa ${result.removed} quái` : 'Đã dùng lượt hồi sinh');
    publish(sim.drainEvents(target));
    repaint();
  }

  function setSpeed(speed: 1 | 2 | 3) {
    sim.setSpeed(state, speed);
    persist((save) => { save.settings.speed = speed; });
    repaint();
  }

  const me = state.sides.player;
  const ally = state.sides.ally;
  const picked = selected === null ? null : me.board[selected]!;
  const pickedUnit = picked?.unitId ? getUnit(picked.unitId) : null;
  const playing = state.status === 'playing';

  return (
    <main className="sandbox">
      <header>
        <h1>Trạm Gác Xúc Xắc <span>Sandbox lõi</span></h1>
        <p>Harness kiểm simulation, chưa phải đồ họa game. Seed {state.seed}.</p>
      </header>

      <section className="stage">
        <div className="hud">
          <b className="coin">{me.coins} Xu</b>
          <b className="stone">{me.stones} Đá</b>
          <span>Wave {state.wave}/50</span>
          <span className={state.capLevel === 2 ? 'danger' : state.capLevel === 1 ? 'warn' : ''}>{state.enemies.length}/100</span>
          <span className="muted">AI: {ally.coins} Xu · {ally.stones} Đá</span>
        </div>
        <div className="arena-wrap">
          <Arena state={state} selected={selected} onCell={onCell} />
          {!playing && (
            <div className="result">
              <strong>{state.status === 'won' ? 'CHIẾN THẮNG' : 'THẤT THỦ'}</strong>
              <span>Wave {state.wave}{state.loseReason === 'overrun' ? ' · tràn quái' : state.loseReason ? ' · hết giờ Boss' : ''}</span>
              {sim.canRevive(state) && <button onClick={revive}>Revive (xem quảng cáo thử)</button>}
              <button onClick={() => reset()}>Chơi lại</button>
            </div>
          )}
        </div>
      </section>

      <section className="controls">
        <div className="row">
          {SPEEDS.map((v) => (
            <button key={v} className={state.speed === v ? 'on' : ''} onClick={() => setSpeed(v)}>×{v}</button>
          ))}
          <button className={state.paused ? 'on' : ''} onClick={() => { sim.setPaused(state, !state.paused); repaint(); }}>
            {state.paused ? 'Tiếp tục' : 'Pause'}
          </button>
          <button onClick={() => reset()}>Reset</button>
          <button onClick={revive} disabled={!sim.canRevive(state)}>Revive</button>
          <select value={state.aiProfile} onChange={(e) => reset(e.target.value as AiProfileId)} aria-label="Profile AI">
            {Object.values(AI_PROFILES).map((p) => <option key={p.id} value={p.id}>AI {p.name}</option>)}
          </select>
        </div>

        <button className="summon" disabled={!playing} onClick={() => act((s) => sim.summon(s, 'player'), 'Đã triệu hồi')}>
          TRIỆU HỒI <small>{sim.summonCost(me)} Xu</small>
        </button>

        <div className="grid3">
          {TIERS.map((id) => {
            const tier = sim.GAMBLE_TIERS[id];
            return (
              <button key={id} disabled={!playing} onClick={() => act((s) => sim.gamble(s, 'player', id), `Đã cược: ${tier.name}`)}>
                {tier.name}
                <small>{tier.stoneCost} Đá · {Math.round(tier.chance * 100)}% · bảo hiểm {me.pity[id]}/{tier.pity}</small>
              </button>
            );
          })}
        </div>

        <div className="grid3">
          {TRACKS.map(({ id, label }) => (
            <button key={id} disabled={!playing} onClick={() => act((s) => sim.upgrade(s, 'player', id), `Đã nâng cấp ${label}`)}>
              NÂNG {label}
              <small>cấp {me.upgrades[id]} · {sim.upgradeCost(me, id)} {sim.UPGRADES[id].currency === 'coins' ? 'Xu' : 'Đá'}</small>
            </button>
          ))}
        </div>

        <div className="row picked">
          <span>{pickedUnit ? `${pickedUnit.name} ×${picked!.count}` : 'Chưa chọn quân'}</span>
          <button disabled={!playing || !pickedUnit || !sim.canMerge(picked ?? undefined)}
            onClick={() => { act((s) => sim.merge(s, 'player', selected!), 'Đã hợp nhất'); setSelected(null); }}>
            HỢP NHẤT
          </button>
          <button disabled={!playing || !pickedUnit} className={sellArmed ? 'armed' : ''}
            onClick={() => act((s) => sim.sell(s, 'player', selected!, { confirmMythic: sellArmed }), 'Đã bán')}>
            {sellArmed ? 'XÁC NHẬN BÁN' : 'BÁN'}
          </button>
        </div>
        <p className="notice" role="status">{notice}</p>

        <div className="panels">
          <article>
            <h2>Công thức Thần Thoại</h2>
            {allRecipeProgress(me.board).map(({ recipe, percent, missing }) => (
              <div key={recipe.id} className="item">
                <div>
                  <b>{getUnit(recipe.resultId).name}</b> <em>{percent}%</em>
                  <small>{missing.length ? `Thiếu: ${missing.map((id) => getUnit(id).name).join(', ')}` : 'Đủ nguyên liệu'}</small>
                </div>
                <button disabled={!playing || missing.length > 0}
                  onClick={() => { act((s) => sim.forgeMythic(s, 'player', recipe.id), 'Đã rèn!'); setSelected(null); }}>
                  RÈN
                </button>
              </div>
            ))}
          </article>
          <article>
            <h2>Nhiệm vụ nóng</h2>
            {BOUNTIES.map((b) => {
              const done = me.bounties.includes(b.id);
              return (
                <div key={b.id} className={`item ${done ? 'done' : ''}`}>
                  <div>
                    <b>{b.name}</b> <em>{done ? '✓' : `${Math.min(b.target, bountyValue(me, b))}/${b.target}`}</em>
                    <small>{b.description} · {b.coins ? `+${b.coins} Xu ` : ''}{b.stones ? `+${b.stones} Đá` : ''}</small>
                  </div>
                </div>
              );
            })}
          </article>
          <article className="log">
            <h2>Log sự kiện</h2>
            <ul>{log.map((line) => <li key={line.id}>{line.text}</li>)}</ul>
          </article>
        </div>
      </section>
    </main>
  );
}
