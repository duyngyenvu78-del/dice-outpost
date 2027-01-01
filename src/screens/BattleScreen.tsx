// Màn chiến đấu: vòng lặp game, thao tác chuột/cảm ứng, HUD và 2 cánh tiện ích PC.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { StarSky } from '../art/StarSky.tsx';
import { playCombatSfx, playEventSfx, sampleCombat, type CombatSample } from '../audio/battleSfx.ts';
import { adapter } from '../adapters/platform.ts';
import { adNotice, adPaid, betweenMatches, watchAd } from '../ui/purchase.ts';
import type { Loadout, Perks } from '../game/shop.ts';
import { ActionBar, Inspector, TopBar } from '../components/BattleHud.tsx';
import { BotPanel, CoopTip } from '../components/BotPanel.tsx';
import { GameIcon, UnitIcon } from '../components/Icon.tsx';
import { Sheet } from '../components/Modals.tsx';
import { LoseModal, PauseModal, WinModal } from '../components/ResultModals.tsx';
import { BountyList, FeedList, RecipeList, UpgradeList } from '../components/Panels.tsx';
import { applyTestScene, jumpToWave } from '../demo.ts';
import { calcMatchRewards, isNearMiss, mergeBundle, emptyBundle, type MatchRewards, type RewardBundle, type Settlement } from '../game/meta.ts';
import { EVENT_RULES, type EventId } from '../game/events.ts';
import { mulberry32 } from '../game/rng.ts';
import type { Settings } from '../storage.ts';
import { feedLine, type FeedEntry } from '../eventText.ts';
import { AI_PROFILES } from '../game/ai.ts';
import { BOUNTIES, bountyValue } from '../game/bounties.ts';
import { allRecipeProgress } from '../game/recipes.ts';
import * as sim from '../game/sim.ts';
import type { ActionResult, AiDirective, AiProfileId, GambleTierId, SimEvent, SimState, UpgradeTrack } from '../game/types.ts';
import { getUnit } from '../game/units.ts';
import { BattleRenderer, type RenderUi } from '../render/battleCanvas.ts';
import { t } from '../i18n/index.ts';

const params = new URLSearchParams(window.location.search);
const DEBUG = adapter.capabilities.isMockIap && params.has('debug');

function newSeed(): number {
  const fromUrl = Number(params.get('seed'));
  return params.has('seed') && Number.isFinite(fromUrl) ? fromUrl >>> 0 : Date.now() >>> 0;
}

/** Quyền lợi và ngoại hình chốt cho một trận. */
export interface MatchKit {
  loadout: Loadout;
  perks: Perks;
  /** Lượt bảo hiểm Gamble còn lại hôm nay. */
  insurance: number;
  /** Bùa Cổ Vật đang trang bị và cấp của chúng. */
  relics: string[];
  relicLevels: Record<string, number>;
}

function createMatch(profile: AiProfileId, speed: 1 | 2 | 3, cardLevels: Record<string, number>, kit: MatchKit, event?: EventId): { state: SimState; intro: SimEvent[] } {
  const state = sim.createGame({ seed: newSeed(), aiProfile: profile, playerCardLevels: cardLevels, insurance: kit.insurance, equippedRelics: kit.relics, relicLevels: kit.relicLevels, event });
  speed = DEBUG ? speed : kit.perks.speeds.filter((s) => s <= speed).at(-1) ?? 1;
  const intro = applyTestScene(state, params);
  state.speed = speed;
  return { state, intro: [...intro, ...sim.drainEvents(state)] };
}

interface BattleProps {
  settings: Settings;
  cardLevels: Record<string, number>;
  onSpeed: (speed: 1 | 2 | 3) => void;
  onToggle: (key: 'reducedMotion') => void;
  silent: boolean;
  onMute: () => void;
  /** Sự kiện trận để tính nhiệm vụ; `countMatch` = lần kết thúc đầu của trận. */
  onEvents: (events: SimEvent[], countMatch: boolean) => void;
  /** Trao thưởng trận (gọi lại sau hồi sinh thì chỉ bù phần chênh). */
  onSettle: (wave: number, won: boolean, rewards: MatchRewards, previous: Settlement | null) => Settlement;
  onTriple: (settlement: Settlement) => Settlement;
  onExit: (wave: number, tab?: 'cards') => void;
  /** `fresh` = bắt đầu trận mới: đồ dùng thử của trận trước hết hiệu lực. */
  onKit: (fresh: boolean) => MatchKit;
  /** Trận Sự Kiện Tuần. */
  event?: EventId;
  /** Trao mốc sự kiện khi trận kết thúc; trả phần vừa nhận. */
  onEventGoals: (event: EventId, wave: number) => RewardBundle | null;
  onInsurance: () => void;
  /** Tính cách Bot AI đã chọn ở Sảnh. */
  aiProfile: AiProfileId;
  seenCoopTip: boolean;
  onCoopTipSeen: () => void;
}

type SheetId = 'recipes' | 'upgrades' | 'bounty' | 'log';
interface Drag { pointer: number; from: number | null; startX: number; startY: number; moved: boolean }

export default function BattleScreen({ settings, cardLevels, onSpeed, onToggle, silent, onMute, onEvents, onSettle, onTriple, onExit, onKit, onInsurance, event, onEventGoals, aiProfile, seenCoopTip, onCoopTipSeen }: BattleProps) {
  const reducedMotion = settings.reducedMotion;
  const [first] = useState(() => onKit(false));
  const kitRef = useRef(first);
  const [initial] = useState(() => createMatch(aiProfile, settings.speed, cardLevels, first, event));
  const [eventReward, setEventReward] = useState<RewardBundle | null>(null);
  const bossKills = useRef(0);
  const revived = useRef(false);
  const settlementRef = useRef<Settlement | null>(null);
  const [settlement, setSettlement] = useState<Settlement | null>(null);
  const ended = useRef(false);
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
  const [botAnchor, setBotAnchor] = useState({ left: 0, top: 0 });
  const [tipAnchor, setTipAnchor] = useState({ left: 0, top: 0 });
  const [botOpen, setBotOpen] = useState(false);
  const [coopTip, setCoopTip] = useState(!seenCoopTip);

  const state = stateRef.current;
  const me = state.sides.player;
  const playing = state.status === 'playing';
  const kit = kitRef.current;
  const allowed: readonly (1 | 2 | 3)[] = DEBUG ? [1, 2, 3] : kit.perks.speeds;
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
    playEventSfx(events);
    const lines: FeedEntry[] = [];
    onEvents(events, !ended.current);
    for (const e of events) {
      if (e.type === 'gamble_miss' && e.refund) onInsurance();
      if (e.type === 'boss_clear' && !e.mini) bossKills.current += 1;
      if (e.type === 'match_win' || e.type === 'match_lose') {
        settle(current, e.type === 'match_win');
        ended.current = true;
        setSheet(null);
        setGambleOpen(false);
      }
      const line = feedLine(e);
      if (line) lines.unshift({ ...line, id: ++feedId.current });
    }
    if (lines.length) setFeed((old) => [...lines, ...old].slice(0, 30));
  }

  function settle(current: SimState, won: boolean) {
    const rewards = calcMatchRewards({
      wave: current.wave, won, time: current.time, forged: current.sides.player.stats.forged,
      // Link test nhảy cóc wave nên suy số Boss từ mốc 10.
      bossKills: Math.max(bossKills.current, params.has('winDemo') ? 5 : 0), revived: revived.current,
    }, mulberry32(current.seed ^ 0x5eed));
    if (current.event) {
      const rate = EVENT_RULES[current.event].coinRate;
      rewards.bonusCoins += Math.round((rewards.baseCoins + rewards.bonusCoins) * (rate - 1));
      const got = onEventGoals(current.event, current.wave);
      if (got) setEventReward((old) => mergeBundle(mergeBundle(emptyBundle(), got), old ?? emptyBundle()));
    }
    settlementRef.current = onSettle(current.wave, won, rewards, settlementRef.current);
    setSettlement(settlementRef.current);
  }

  const adFailed = (reason?: string) => { if (reason === 'ad_unavailable') say(t(adNotice(adapter))); };

  async function triple() {
    const held = settlementRef.current;
    const ad = await watchAd(adapter, 'match_x3_coins', kitRef.current.perks.noAds);
    if (!adPaid(ad)) adFailed(ad.reason);
    if (!adPaid(ad) || !held || held !== settlementRef.current) return 0;
    const next = onTriple(held);
    settlementRef.current = next;
    setSettlement(next);
    return next.tripled && !held.tripled ? 2 * (next.rewards.baseCoins + next.rewards.bonusCoins) : 0;
  }

  useEffect(() => { rendererRef.current?.setReducedMotion(reducedMotion); }, [reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const field = fieldRef.current!;
    const renderer = new BattleRenderer(canvas, reducedMotion);
    rendererRef.current = renderer;
    renderer.setSkins(kitRef.current.loadout);
    const resize = () => {
      renderer.resize(field.clientWidth, field.clientHeight, window.devicePixelRatio);
      // Nút RÈN nhanh bám góc trên bên phải bàn của Bạn.
      const p = renderer.toScreen(6.9, 5.52);
      setQuickAnchor({ right: field.clientWidth - p.x, top: p.y });
      const tag = renderer.toScreen(-0.92, -0.34);
      setBotAnchor({ left: Math.max(2, tag.x), top: Math.max(14, tag.y) });
      const mid = renderer.toScreen(3, 4.5);
      setTipAnchor({ left: mid.x, top: mid.y });
    };
    const observer = new ResizeObserver(resize);
    observer.observe(field);
    resize();
    publish(introRef.current);
    introRef.current = [];

    let frame = 0;
    let last = performance.now();
    let lastHud = 0;
    let heard: CombatSample | null = null;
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
        const { sample, cues } = sampleCombat(current, heard);
        heard = sample;
        playCombatSfx(cues);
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

  function closeCoopTip() {
    setCoopTip(false);
    onCoopTipSeen();
  }

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // Qua wave 2 thì thẻ hướng dẫn tự biến mất.
  useEffect(() => { if (coopTip && state.wave > 2) closeCoopTip(); }, [coopTip, state.wave]);

  function order(directive: AiDirective | null) {
    sim.setAiDirective(stateRef.current, directive);
    publish(sim.drainEvents(stateRef.current));
    setBotOpen(false);
    repaint();
  }

  function say(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 1800);
  }

  /** Chạy 1 action của người chơi rồi xả sự kiện (kể cả khi đang Pause). */
  function act(run: (s: SimState) => ActionResult): ActionResult {
    const result = run(stateRef.current);
    if (!result.ok) say(t(`fail.${result.reason}`));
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
    setBotOpen(false);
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

  /** Rời màn kết quả (chơi lại / về sảnh): chỗ duy nhất chen quảng cáo xen kẽ. */
  function afterMatch(next: () => void) {
    if (stateRef.current.status !== 'playing') betweenMatches(adapter, kitRef.current.perks.noAds);
    next();
  }

  // App vào nền giữa trận thì tạm dừng.
  useEffect(() => adapter.onAppPause(() => { if (stateRef.current.status === 'playing') pause(true); }), []);

  function reset(profile: AiProfileId = state.aiProfile) {
    kitRef.current = onKit(true);
    rendererRef.current?.setSkins(kitRef.current.loadout);
    const next = createMatch(profile, state.speed as 1 | 2 | 3, cardLevels, kitRef.current, event);
    setEventReward(null);
    ended.current = false;
    bossKills.current = 0;
    revived.current = false;
    settlementRef.current = null;
    setSettlement(null);
    stateRef.current = next.state;
    rendererRef.current?.reset();
    onPointerCancel();
    select(null);
    setFeed([]);
    setSheet(null);
    setGambleOpen(false);
    setBotOpen(false);
    setSeenBounties(next.state.sides.player.bounties.length);
    publish(next.intro);
    repaint();
  }

  async function revive() {
    const target = stateRef.current;
    const ad = await watchAd(adapter, 'revive_knockback', kitRef.current.perks.noAds || Boolean(adapter.capabilities.freeRewards));
    if (!adPaid(ad)) adFailed(ad.reason);
    if (!adPaid(ad) || target !== stateRef.current) return;
    if (sim.reviveKnockback(target).ok) revived.current = true;
    else say(t('battle.reviveUsed'));
    publish(sim.drainEvents(target));
    repaint();
  }

  function setSpeed(speed: 1 | 2 | 3) {
    sim.setSpeed(stateRef.current, speed);
    onSpeed(speed);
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
  const bossEnemy = state.boss ? state.enemies.find((e) => e.uid === state.boss!.uid) : undefined;
  const bossPercent = bossEnemy ? Math.max(1, Math.round((bossEnemy.hp / bossEnemy.maxHp) * 100)) : null;

  return (
    <main className="screen">
      <StarSky />
      <aside className="wing">
        <section className="frame panel">
          <h2><GameIcon name="anvil" size={26} />{t('battle.recipesTitle')}</h2>
          <RecipeList side={me} playing={playing} onForge={forge} />
        </section>
        <section className="frame panel">
          <h2><GameIcon name="up" size={22} />{t('battle.upgrades')}</h2>
          <UpgradeList side={me} playing={playing} onUpgrade={onUpgrade} />
        </section>
      </aside>

      <div className="phone">
        {DEBUG && (
          <div className="devbar">
            <button onClick={() => { me.coins += 500; repaint(); }}>+500 {t('res.coins')}</button>
            <button onClick={() => { me.stones += 10; repaint(); }}>+10 {t('res.stones')}</button>
            <button onClick={() => { publish(jumpToWave(state, state.wave + 1)); repaint(); }}>+Wave</button>
            <button onClick={() => { publish(jumpToWave(state, Math.floor(state.wave / 10) * 10 + 10)); repaint(); }}>Trigger Boss</button>
            <select value={state.aiProfile} onChange={(e) => reset(e.target.value as AiProfileId)} aria-label="Profile AI">
              {Object.values(AI_PROFILES).map((p) => <option key={p.id} value={p.id}>AI {t(`ai.${p.id}`)}</option>)}
            </select>
          </div>
        )}
        <TopBar state={state} allowed={allowed} vip={kit.perks.noAds} onSpeed={setSpeed} onPause={() => pause(true)} silent={silent} onMute={onMute} />
        <div className="field" ref={fieldRef}>
          <canvas ref={canvasRef} aria-label={t('battle.field')} role="img"
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel} onContextMenu={(e) => e.preventDefault()} />
          {playing && ready[0] && (
            <button className="btn quick-forge" style={quickAnchor} onClick={() => forge(ready[0]!.recipe.id)}>
              <UnitIcon id={ready[0].recipe.resultId} size={28} />{t('battle.forge')}
            </button>
          )}
          <BotPanel profile={state.aiProfile} directive={state.aiDirective} open={botOpen} playing={playing} anchor={botAnchor}
            onToggle={() => { setGambleOpen(false); setBotOpen((v) => !v); }} onDirective={order} />
          {coopTip && playing && !botOpen && state.wave <= 2 && <CoopTip anchor={tipAnchor} onDone={closeCoopTip} />}
          {toast && <div className="toast" role="status">{toast}</div>}
        </div>
        <div className="strip">
          {showInspector ? (
            <Inspector side={me} index={selected!} playing={playing} sellArmed={sellArmed}
              onMerge={doMerge} onSell={doSell} onForge={forge} onClose={() => select(null)} />
          ) : (
            <>
              <button className="btn round" onClick={() => openSheet('bounty')} aria-label={t('battle.bounties')}>
                <GameIcon name="scroll" size={26} />{bountyDot && <i className="dot" />}
              </button>
              <p className="ticker">{feed[0]?.text ?? t('battle.hint')}</p>
              <button className="btn round" onClick={() => openSheet('log')} aria-label={t('battle.log')}><GameIcon name="book" size={26} /></button>
            </>
          )}
        </div>
        <ActionBar state={state} gambleOpen={gambleOpen} forgeReady={ready.length > 0}
          onSummon={() => { select(null); act((s) => sim.summon(s, 'player')); }}
          onToggleGamble={() => { select(null); setBotOpen(false); setGambleOpen((v) => !v); }}
          onGamble={onGamble} onRecipes={() => openSheet('recipes')} dice={kit.loadout.dice}
          insurance={kit.perks.insurance > 0 ? me.insurance ?? 0 : null} />
      </div>

      <aside className="wing">
        <section className="frame panel">
          <h2><GameIcon name="scroll" size={24} />{t('battle.bounties')}</h2>
          <BountyList side={me} />
        </section>
        <section className="frame panel grow">
          <h2><GameIcon name="book" size={24} />{t('battle.log')}</h2>
          <FeedList feed={feed} />
        </section>
      </aside>

      {sheet && (
        <Sheet
          title={t(sheet === 'bounty' ? 'battle.bounties' : sheet === 'log' ? 'battle.log' : 'battle.recipesTab')}
          onClose={() => setSheet(null)}
          tabs={sheet === 'recipes' || sheet === 'upgrades' ? (
            <div className="tabs">
              <button className={`btn${sheet === 'recipes' ? ' on' : ''}`} onClick={() => setSheet('recipes')}>{t('battle.recipesTab')}</button>
              <button className={`btn${sheet === 'upgrades' ? ' on' : ''}`} onClick={() => setSheet('upgrades')}>{t('battle.upgrades')}</button>
            </div>
          ) : undefined}
        >
          {sheet === 'recipes' && <RecipeList side={me} playing={playing} onForge={forge} />}
          {sheet === 'upgrades' && <UpgradeList side={me} playing={playing} onUpgrade={onUpgrade} />}
          {sheet === 'bounty' && <BountyList side={me} />}
          {sheet === 'log' && <FeedList feed={feed} />}
        </Sheet>
      )}
      {state.paused && playing && (
        <PauseModal speed={state.speed as 1 | 2 | 3} allowed={allowed} sound={!silent} reducedMotion={reducedMotion}
          onSpeed={setSpeed} onSound={onMute} onMotion={() => onToggle('reducedMotion')}
          onResume={() => pause(false)} onRestart={() => reset()} onExit={() => onExit(state.wave)} />
      )}
      {state.status === 'won' && settlement && (
        <WinModal eventReward={eventReward} settlement={settlement} time={state.time} forged={me.stats.forged} bossKills={Math.max(bossKills.current, params.has('winDemo') ? 5 : 0)}
          reducedMotion={reducedMotion} onTriple={adapter.capabilities.freeRewards ? undefined : triple} onRestart={() => afterMatch(reset)} onExit={() => afterMatch(() => onExit(state.wave))} />
      )}
      {state.status === 'lost' && settlement && (
        <LoseModal eventReward={eventReward} settlement={settlement} wave={state.wave} reason={state.loseReason ?? 'overrun'} bossPercent={bossPercent}
          nearMiss={isNearMiss(state.wave, state.loseReason, bossPercent)} canRevive={sim.canRevive(state)} reducedMotion={reducedMotion}
          freeRevive={Boolean(adapter.capabilities.freeRewards)}
          onRevive={revive} onRestart={() => afterMatch(reset)} onCards={() => afterMatch(() => onExit(state.wave, 'cards'))} onExit={() => afterMatch(() => onExit(state.wave))} />
      )}
    </main>
  );
}
