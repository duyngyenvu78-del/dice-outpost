// Trung tâm hiệu ứng ăn mừng: `celebratePurchase` (gói lớn) và `burstQuickReward` (quà nhỏ, không chặn).
// Chỉ diễn hoạt: save đã được cộng trước khi gọi vào đây.
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { playRoyalFanfare, playSealCrack, playTap, setSfxEnabled } from '../audio/sfxUi.ts';
import { FlyingLootLayer, type FlyingLootHandle, type Point } from './FlyingLootLayer.tsx';
import { createHudStore, type HudStore } from './hudStore.ts';
import { hudTarget, type HudTarget, type LootItem } from './loot.ts';
import { PurchaseCelebrationModal, type CelebratePayload } from './PurchaseCelebrationModal.tsx';
import './rewardFx.css';

export interface LootHold {
  /** Phóng quà đang giữ từ `source` về TopBar (chỉ chạy 1 lần). */
  collect: (source?: Element | DOMRect | null) => void;
  /** Bỏ hiệu ứng, trả số ngay (đóng hộp thoại giữa chừng). */
  release: () => void;
}

export interface RewardFx {
  celebratePurchase: (payload: CelebratePayload) => void;
  burstQuickReward: (items: LootItem[], source?: Element | DOMRect | null) => void;
  /** Giữ số trên TopBar cho tới lúc người chơi thật sự thấy quà (mở ấn, vòng quay). */
  hold: (items: LootItem[]) => LootHold;
  /** false = nút này vừa được bấm, bỏ qua để chống bấm đúp. */
  once: (source: Element) => boolean;
  reduced: boolean;
}

const FxContext = createContext<RewardFx | null>(null);
const StoreContext = createContext<HudStore | null>(null);

export function useRewardFx(): RewardFx {
  return useContext(FxContext)!;
}

const OS_REDUCED = '(prefers-reduced-motion: reduce)';

function useOsReduced(): boolean {
  return useSyncExternalStore((onChange) => {
    const query = window.matchMedia(OS_REDUCED);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, () => window.matchMedia(OS_REDUCED).matches);
}

const pointOf = (source?: Element | DOMRect | null): Point => {
  const r = source instanceof Element ? source.getBoundingClientRect() : source;
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
};

const LEAVE_MS = 240;

export function RewardFxProvider({ sound, reducedMotion, children }: { sound: boolean; reducedMotion: boolean; children: ReactNode }) {
  const reduced = useOsReduced() || reducedMotion;
  const [store] = useState(createHudStore);
  const [queue, setQueue] = useState<{ id: number; payload: CelebratePayload }[]>([]);
  const layer = useRef<FlyingLootHandle>(null);
  const serial = useRef(0);
  const pressed = useRef(new WeakMap<Element, number>());

  useEffect(() => { setSfxEnabled(sound); }, [sound]);

  const fx = useMemo<RewardFx>(() => {
    const keep = (items: LootItem[], sign: 1 | -1) => { for (const item of items) store.add(hudTarget(item), sign * item.amount); };
    const hold = (items: LootItem[]): LootHold => {
      let held = true;
      keep(items, 1);
      return {
        collect(source) {
          if (!held) return;
          held = false;
          const from = pointOf(source);
          layer.current?.spark(from, items);
          layer.current?.fly(items.map((item) => ({ item, from })));
        },
        release() {
          if (!held) return;
          held = false;
          keep(items, -1);
        },
      };
    };
    return {
      reduced,
      hold,
      celebratePurchase(payload) {
        keep(payload.items, 1);
        setQueue((q) => [...q, { id: ++serial.current, payload }]);
      },
      burstQuickReward(items, source) {
        if (!items.length) return;
        playSealCrack();
        if (items.some((i) => i.rarity === 'mythic')) playRoyalFanfare();
        hold(items).collect(source);
      },
      once(source) {
        const now = performance.now();
        if (now - (pressed.current.get(source) ?? -1000) < 450) return false;
        pressed.current.set(source, now);
        playTap();
        return true;
      },
    };
  }, [reduced, store]);

  const current = queue[0];
  return (
    <FxContext.Provider value={fx}>
      <StoreContext.Provider value={store}>
        {children}
        {current && (
          <PurchaseCelebrationModal key={current.id} payload={current.payload} reduced={reduced}
            onSpark={(at) => layer.current?.spark(at)}
            onCollect={(flights) => {
              layer.current?.fly(flights);
              window.setTimeout(() => setQueue((q) => q.filter((e) => e.id !== current.id)), reduced ? 0 : LEAVE_MS);
            }} />
        )}
        <FlyingLootLayer ref={layer} store={store} reduced={reduced} />
      </StoreContext.Provider>
    </FxContext.Provider>
  );
}

/** Số trên TopBar: trừ phần còn đang bay, và cuộn từng nấc khi đổi. */
export function useHudValue(target: HudTarget, value: number): number {
  const store = useContext(StoreContext)!;
  const { reduced } = useRewardFx();
  const held = useSyncExternalStore(store.subscribe, () => store.get(target));
  const goal = Math.max(0, value - held);
  const [shown, setShown] = useState(goal);
  const from = useRef(goal);
  useEffect(() => {
    if (reduced) { from.current = goal; setShown(goal); return; }
    const start = from.current;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - began) / 260));
      from.current = Math.round(start + (goal - start) * k);
      setShown(from.current);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [goal, reduced]);
  return reduced ? goal : shown;
}
