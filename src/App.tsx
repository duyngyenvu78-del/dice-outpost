// Màn chiến đấu: vòng lặp game, thao tác chuột/cảm ứng, HUD và 2 cánh tiện ích PC.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPlatformAdapter } from './adapters/index.ts';
import { ActionBar, Inspector, TopBar } from './components/BattleHud.tsx';
import { GameIcon, UnitIcon } from './components/Icon.tsx';
import { PauseModal, ResultModal, Sheet } from './components/Modals.tsx';
import { BountyList, FeedList, RecipeList, UpgradeList } from './components/Panels.tsx';
import { applyTestScene, jumpToWave } from './demo.ts';
import { feedLine, type FeedEntry } from './eventText.ts';
import { AI_PROFILES } from './game/ai.ts';
import { BOUNTIES, bountyValue } from './game/bounties.ts';
import { allRecipeProgress } from './game/recipes.ts';
import * as sim from './game/sim.ts';
import type { ActionResult, AiProfileId, GambleTierId, SimEvent, SimState, UpgradeTrack } from './game/types.ts';
import { getUnit } from './game/units.ts';
import { BattleRenderer, type RenderUi } from './render/battleCanvas.ts';
import { browserStore, loadSave, writeSave, type SaveData } from './storage.ts';

const adapter = createPlatformAdapter();
const FAILS: Record<string, string> = {
  not_playing: 'Trận đã kết thúc', not_enough_coins: 'Chưa đủ Xu', not_enough_stones: 'Chưa đủ Đá Phép', board_full: 'Bàn đã đầy, hãy bán hoặc hợp nhất',
  invalid_cell: 'Ô không hợp lệ', empty_cell: 'Ô này chưa có quân', not_enough_stack: 'Cần đủ 3 quân giống nhau',
  not_mergeable: 'Bậc này không hợp nhất được', missing_ingredients: 'Thiếu nguyên liệu', max_level: 'Đã tối đa cấp', need_confirm: 'Bấm lần nữa để bán Thần Thoại',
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

function createMatch(profile: AiProfileId, speed: 1 | 2 | 3): { state: SimState; intro: SimEvent[] } {
  const state = sim.createGame({ seed: newSeed(), aiProfile: profile });
  const intro = applyTestScene(state, params);
  state.speed = speed;
  return { state, intro: [...intro, ...sim.drainEvents(state)] };
}

type SheetId = 'recipes' | 'upgrades' | 'bounty' | 'log';
interface Drag { pointer: number; from: number | null; startX: number; startY: number; moved: boolean }

export default function App() {
  const [initial] = useState(() => createMatch('balanced', loadSave(browserStore()).settings.speed));
  const stateRef = useRef(initial.state);
  const introRef = useRef(initial.intro);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<BattleRenderer | null>(null);
  const uiRef = useRef<RenderUi>({ selected: null, drag: null });
  const dragRef = useRef<Drag | null>(null);
  const feedId = useRef(0);
  const toastTimer = useRef(0);

  const [, setFrame] = useState(0);
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [sellArmed, setSellArmed] = useState(false);
  const [gambleOpen, setGambleOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetId | null>(null);
  const [toast, setToast] = useState('');
  const [seenBounties, setSeenBounties] = useState(() => initial.state.sides.player.bounties.length);
  const [quickAnchor, setQuickAnchor] = useState({ right: 0, top: 0 });

  const state = stateRef.current;
  const me = state.sides.player;
  const playing = state.status === 'playing';
  const repaint = () => setFrame((n) => n + 1);

  function select(cell: number | null) {
    uiRef.current.selected = cell;
    setSelected(cell);
    setSellArmed(false);
  }

  /** Đưa sự kiện tới lớp hình, nhật ký và save. */
  function publish(events: SimEvent[]) {
    if (events.length === 0) return;
    const current = stateRef.current;
    rendererRef.current?.consume(events, current);
    const lines: FeedEntry[] = [];
    for (const e of events) {
      if (e.type === 'match_win' || e.type === 'match_lose') {
        persist((save) => {
          save.bestWave = Math.max(save.bestWave, current.wave);
          if (e.type === 'match_win') save.totalClears += 1;
        });
        setSheet(null);
        setGambleOpen(false);
      }
      const line = feedLine(e);
      if (line) lines.unshift({ ...line, id: ++feedId.current });
    }
    if (lines.length) setFeed((old) => [...lines, ...old].slice(0, 30));
  }

  useEffect(() => {
    const canvas = canvasRef.current!;
    const field = fieldRef.current!;
    const renderer = new BattleRenderer(canvas);
    rendererRef.current = renderer;
    const resize = () => {
      renderer.resize(field.clientWidth, field.clientHeight, window.devicePixelRatio);
      // Nút RÈN nhanh bám góc trên bên phải bàn của Bạn.
      const p = renderer.toScreen(6.9, 5.52);
      setQuickAnchor({ right: field.clientWidth - p.x, top: p.y });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(field);
    resize();
    publish(introRef.current);
    introRef.current = [];

    let frame = 0;
    let last = performance.now();
    let lastHud = 0;
    const loop = (now: number) => {
      const current = stateRef.current;
      // Hit-stop ngắn khi rèn Thần Thoại: dừng mô phỏng, vẫn vẽ.
      const events = renderer.isHitStopped() ? sim.drainEvents(current) : sim.tick(current, (now - last) / 1000);
      last = now;
      publish(events);
      renderer.draw(current, uiRef.current);
      // HUD React chỉ cần ~10 lần/giây, canvas mới chạy 60 FPS.
      if (events.length || now - lastHud > 100) {
        lastHud = now;
        const picked = uiRef.current.selected;
        if (picked !== null && !current.sides.player.board[picked]?.unitId) select(null);
        repaint();
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    if (DEBUG) Object.assign(window, { __outpost: () => stateRef.current });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  function say(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 1800);
  }

  /** Chạy 1 action của người chơi rồi xả sự kiện (kể cả khi đang Pause). */
  function act(run: (s: SimState) => ActionResult): ActionResult {
    const result = run(stateRef.current);
    if (!result.ok) say(FAILS[result.reason] ?? result.reason);
    publish(sim.drainEvents(stateRef.current));
    repaint();
    return result;
  }

  function move(from: number, to: number) {
    act((s) => sim.moveUnit(s, 'player', from, to));
    select(null);
  }

  function tap(cell: number | null) {
    const current = uiRef.current.selected;
    if (cell === null || cell === current) select(null);
    else if (current !== null) move(current, cell);
    else if (stateRef.current.sides.player.board[cell]!.unitId) select(cell);
  }

  function pointerPos(e: ReactPointerEvent) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e: ReactPointerEvent) {
    if (dragRef.current || !e.isPrimary || e.button !== 0 || !playing) return;
    const p = pointerPos(e);
    const cell = rendererRef.current!.hitCell(p.x, p.y);
    const occupied = cell !== null && Boolean(stateRef.current.sides.player.board[cell]!.unitId);
    dragRef.current = { pointer: e.pointerId, from: occupied ? cell : null, startX: p.x, startY: p.y, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setGambleOpen(false);
  }

  function onPointerMove(e: ReactPointerEvent) {
    const drag = dragRef.current;
    if (!drag || drag.pointer !== e.pointerId || drag.from === null) return;
    const p = pointerPos(e);
    if (!drag.moved && Math.hypot(p.x - drag.startX, p.y - drag.startY) < 9) return;
    drag.moved = true;
    uiRef.current.drag = { from: drag.from, x: p.x, y: p.y, over: rendererRef.current!.hitCell(p.x, p.y) };
  }

  function onPointerUp(e: ReactPointerEvent) {
    const drag = dragRef.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    dragRef.current = null;
    uiRef.current.drag = null;
    const p = pointerPos(e);
    const cell = rendererRef.current!.hitCell(p.x, p.y);
    if (!drag.moved) tap(cell);
    else if (cell !== null && drag.from !== null && cell !== drag.from) move(drag.from, cell);
  }

  function onPointerCancel() {
    dragRef.current = null;
    uiRef.current.drag = null;
  }

  function reset(profile: AiProfileId = state.aiProfile) {
    const next = createMatch(profile, state.speed);
    stateRef.current = next.state;
    rendererRef.current?.reset();
    onPointerCancel();
    select(null);
    setFeed([]);
    setSheet(null);
    setGambleOpen(false);
    setSeenBounties(next.state.sides.player.bounties.length);
    publish(next.intro);
    repaint();
  }

  async function revive() {
    const target = stateRef.current;
    const ad = await adapter.showRewarded('revive_knockback');
    if (!ad.rewarded || target !== stateRef.current) return;
    if (!sim.reviveKnockback(target).ok) say('Đã dùng lượt hồi sinh');
    publish(sim.drainEvents(target));
    repaint();
  }

  function setSpeed(speed: 1 | 2 | 3) {
    sim.setSpeed(stateRef.current, speed);
    persist((save) => { save.settings.speed = speed; });
    repaint();
  }

  function pause(paused: boolean) {
    sim.setPaused(stateRef.current, paused);
    onPointerCancel();
    setGambleOpen(false);
    repaint();
  }

  function forge(recipeId: string) {
    const result = act((s) => sim.forgeMythic(s, 'player', recipeId));
    if (result.ok) {
      select(null);
      setSheet(null);
      setGambleOpen(false);
    }
  }

  function doMerge() {
    const cell = uiRef.current.selected!;
    const result = act((s) => sim.merge(s, 'player', cell));
    if (result.ok) select(null);
  }

  function doSell() {
    const cell = uiRef.current.selected!;
    const unitId = stateRef.current.sides.player.board[cell]!.unitId;
    const result = act((s) => sim.sell(s, 'player', cell, { confirmMythic: sellArmed }));
    setSellArmed(!result.ok && result.reason === 'need_confirm');
    if (!result.ok || !unitId) return;
    const value = sim.SELL_VALUE[getUnit(unitId).rarity];
    rendererRef.current?.fxSell(cell, value.coins, value.stones);
    if (!stateRef.current.sides.player.board[cell]!.unitId) select(null);
  }

  function openSheet(id: SheetId) {
    setSheet(id);
    setGambleOpen(false);
    if (id === 'bounty') setSeenBounties(stateRef.current.sides.player.bounties.length);
  }

  const onUpgrade = (track: UpgradeTrack) => act((s) => sim.upgrade(s, 'player', track));
  const onGamble = (tier: GambleTierId) => act((s) => sim.gamble(s, 'player', tier));
  const ready = allRecipeProgress(me.board).filter((r) => r.missing.length === 0);
  const bountyDot = me.bounties.length > seenBounties
    || BOUNTIES.some((b) => !me.bounties.includes(b.id) && b.target > 1 && bountyValue(me, b) / b.target >= 0.75);
  const showInspector = selected !== null && Boolean(me.board[selected]?.unitId);

  return (
    <main className="screen">
      <aside className="wing">
        <section className="frame panel">
          <h2><GameIcon name="anvil" size={26} />Công Thức Thần Thoại</h2>
          <RecipeList side={me} playing={playing} onForge={forge} />
        </section>
        <section className="frame panel">
          <h2><GameIcon name="up" size={22} />Nâng Cấp Bậc</h2>
          <UpgradeList side={me} playing={playing} onUpgrade={onUpgrade} />
        </section>
      </aside>

      <div className="phone">
        {DEBUG && (
          <div className="devbar">
            <button onClick={() => { me.coins += 500; repaint(); }}>+500 Xu</button>
            <button onClick={() => { me.stones += 10; repaint(); }}>+10 Đá</button>
            <button onClick={() => { publish(jumpToWave(state, state.wave + 1)); repaint(); }}>+Wave</button>
            <button onClick={() => { publish(jumpToWave(state, Math.floor(state.wave / 10) * 10 + 10)); repaint(); }}>Trigger Boss</button>
            <select value={state.aiProfile} onChange={(e) => reset(e.target.value as AiProfileId)} aria-label="Profile AI">
              {Object.values(AI_PROFILES).map((p) => <option key={p.id} value={p.id}>AI {p.name}</option>)}
            </select>
          </div>
        )}
        <TopBar state={state} onSpeed={() => setSpeed(state.speed === 3 ? 1 : ((state.speed + 1) as 2 | 3))} onPause={() => pause(true)} />
        <div className="field" ref={fieldRef}>
          <canvas ref={canvasRef} aria-label="Sân đấu" role="img"
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel} onContextMenu={(e) => e.preventDefault()} />
          {playing && ready[0] && (
            <button className="btn quick-forge" style={quickAnchor} onClick={() => forge(ready[0]!.recipe.id)}>
              <UnitIcon id={ready[0].recipe.resultId} size={28} />RÈN
            </button>
          )}
          {toast && <div className="toast" role="status">{toast}</div>}
        </div>
        <div className="strip">
          {showInspector ? (
            <Inspector side={me} index={selected!} playing={playing} sellArmed={sellArmed}
              onMerge={doMerge} onSell={doSell} onForge={forge} onClose={() => select(null)} />
          ) : (
            <>
              <button className="btn round" onClick={() => openSheet('bounty')} aria-label="Nhiệm Vụ">
                <GameIcon name="scroll" size={26} />{bountyDot && <i className="dot" />}
              </button>
              <p className="ticker">{feed[0]?.text ?? 'Chạm quân để xem, kéo để đổi chỗ.'}</p>
              <button className="btn round" onClick={() => openSheet('log')} aria-label="Nhật Ký"><GameIcon name="book" size={26} /></button>
            </>
          )}
        </div>
        <ActionBar state={state} gambleOpen={gambleOpen} forgeReady={ready.length > 0}
          onSummon={() => { select(null); act((s) => sim.summon(s, 'player')); }}
          onToggleGamble={() => { select(null); setGambleOpen((v) => !v); }}
          onGamble={onGamble} onRecipes={() => openSheet('recipes')} />
      </div>

      <aside className="wing">
        <section className="frame panel">
          <h2><GameIcon name="scroll" size={24} />Nhiệm Vụ Nóng</h2>
          <BountyList side={me} />
        </section>
        <section className="frame panel grow">
          <h2><GameIcon name="book" size={24} />Nhật Ký May Rủi</h2>
          <FeedList feed={feed} />
        </section>
      </aside>

      {sheet && (
        <Sheet
          title={sheet === 'bounty' ? 'Nhiệm Vụ Nóng' : sheet === 'log' ? 'Nhật Ký May Rủi' : 'Công Thức'}
          onClose={() => setSheet(null)}
          tabs={sheet === 'recipes' || sheet === 'upgrades' ? (
            <div className="tabs">
              <button className={`btn${sheet === 'recipes' ? ' on' : ''}`} onClick={() => setSheet('recipes')}>Công Thức</button>
              <button className={`btn${sheet === 'upgrades' ? ' on' : ''}`} onClick={() => setSheet('upgrades')}>Nâng Cấp Bậc</button>
            </div>
          ) : undefined}
        >
          {sheet === 'recipes' && <RecipeList side={me} playing={playing} onForge={forge} />}
          {sheet === 'upgrades' && <UpgradeList side={me} playing={playing} onUpgrade={onUpgrade} />}
          {sheet === 'bounty' && <BountyList side={me} />}
          {sheet === 'log' && <FeedList feed={feed} />}
        </Sheet>
      )}
      {state.paused && playing && <PauseModal speed={state.speed} onResume={() => pause(false)} onRestart={() => reset()} onSpeed={setSpeed} />}
      {!playing && <ResultModal state={state} canRevive={sim.canRevive(state)} onRevive={revive} onRestart={() => reset()} />}
    </main>
  );
}
