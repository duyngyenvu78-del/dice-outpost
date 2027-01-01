// Lớp hạt bay theo đường cong Bézier từ thẻ quà về TopBar. Chỉ animate transform + opacity (WAAPI), tự dọn DOM.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { playLootDing } from '../audio/sfxUi.ts';
import { LootIcon } from './LootIcon.tsx';
import { hudTarget, particleCount, split, type HudTarget, type LootItem } from './loot.ts';
import type { HudStore } from './hudStore.ts';

export interface Point { x: number; y: number }
export interface Flight { item: LootItem; from: Point }
export interface FlyingLootHandle {
  /** `flights[i].item.amount` đã được giữ sẵn trong store; lớp này nhả dần khi hạt đáp. */
  fly: (flights: Flight[]) => void;
  /** Nổ tia vàng + confetti mini tại một điểm, kèm chip `+XX`. */
  spark: (at: Point, items?: LootItem[]) => void;
}

interface Particle { key: number; item: LootItem; from: Point; to: Point; target: HudTarget; share: number; delay: number }
interface Spark { key: number; at: Point; items: LootItem[] }
interface Hit { key: number; rect: DOMRect }

const FLIGHT_MS = 640;

/** Đích đang hiển thị; màn không có ô đó (vd. trận đấu không có Chìa) thì bay về góc trên. */
function targetOf(target: HudTarget): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(`[data-hud-target="${target}"]`);
  return all[all.length - 1] ?? null;
}

function centre(el: Element | null): Point {
  if (!el) return { x: window.innerWidth / 2, y: 20 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function Mote({ p, onLand }: { p: Particle; onLand: (p: Particle) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const { from, to } = p;
    // Điểm điều khiển lệch ngang và vồng lên để mỗi hạt một quỹ đạo.
    const swing = ((p.key * 37) % 100) - 50;
    const mid = { x: from.x + (to.x - from.x) * 0.25 + swing * 2.2, y: Math.min(from.y, to.y) + (from.y - to.y) * 0.45 + swing };
    const frames = Array.from({ length: 11 }, (_, i) => {
      const k = i / 10;
      const e = k * k * (1.6 - 0.6 * k);
      const q = 1 - e;
      const x = q * q * from.x + 2 * q * e * mid.x + e * e * to.x;
      const y = q * q * from.y + 2 * q * e * mid.y + e * e * to.y;
      const scale = k < 0.2 ? 0.6 + k * 3 : 1.2 - (k - 0.2) * 0.6;
      return { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`, opacity: 1, offset: k };
    });
    const anim = ref.current!.animate(frames, { duration: FLIGHT_MS, delay: p.delay, easing: 'linear', fill: 'both' });
    anim.onfinish = () => onLand(p);
    return () => { anim.onfinish = null; anim.cancel(); };
  }, []);
  return <span className="mote" ref={ref}><LootIcon item={p.item} size={28} /></span>;
}

export const FlyingLootLayer = forwardRef<FlyingLootHandle, { store: HudStore; reduced: boolean }>(({ store, reduced }, handle) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const serial = useRef(0);
  const landed = useRef(0);
  const live = useRef(new Map<number, Particle>());
  const timers = useRef(new Set<number>());

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  };

  useEffect(() => () => {
    for (const id of timers.current) window.clearTimeout(id);
    // Gỡ lớp giữa chừng thì trả hết phần đang giữ để số không bị hụt.
    for (const p of live.current.values()) store.add(p.target, -p.share);
    live.current.clear();
  }, [store]);

  function land(p: Particle) {
    if (!live.current.delete(p.key)) return;
    setParticles((list) => list.filter((q) => q.key !== p.key));
    store.add(p.target, -p.share);
    playLootDing(landed.current++);
    if (!live.current.size) landed.current = 0;
    const el = targetOf(p.target);
    if (!el) return;
    el.animate([{ scale: '1.24' }, { scale: '1' }], { duration: 240, easing: 'ease-out' });
    const key = ++serial.current;
    setHits((list) => [...list.slice(-5), { key, rect: el.getBoundingClientRect() }]);
    later(() => setHits((list) => list.filter((h) => h.key !== key)), 260);
  }

  useImperativeHandle(handle, () => ({
    fly(flights) {
      if (reduced) {
        for (const { item } of flights) store.add(hudTarget(item), -item.amount);
        return;
      }
      const next: Particle[] = [];
      for (const { item, from } of flights) {
        const target = hudTarget(item);
        const count = particleCount(item);
        const to = centre(targetOf(target));
        split(item.amount, count).forEach((share, i) => {
          const p = { key: ++serial.current, item, from: { x: from.x + ((i * 29) % 40) - 20, y: from.y + ((i * 17) % 24) - 12 }, to, target, share, delay: next.length * 38 };
          live.current.set(p.key, p);
          next.push(p);
        });
      }
      setParticles((list) => [...list, ...next]);
    },
    spark(at, items = []) {
      const key = ++serial.current;
      setSparks((list) => [...list.slice(-4), { key, at, items: items.slice(0, 4) }]);
      later(() => setSparks((list) => list.filter((s) => s.key !== key)), 900);
    },
  }), [reduced, store]);

  return (
    <div className={`fx-fly${reduced ? ' calm' : ''}`} aria-hidden>
      {hits.map((h) => <i key={h.key} className="hud-hit" style={{ left: h.rect.left, top: h.rect.top, width: h.rect.width, height: h.rect.height }} />)}
      {sparks.map((s) => (
        <div key={s.key} className="spark" style={{ left: s.at.x, top: s.at.y }}>
          {!reduced && Array.from({ length: 12 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}
          {s.items.length > 0 && (
            <span className="gain" style={{ left: Math.min(Math.max(s.at.x, 96), window.innerWidth - 96) - s.at.x }}>{s.items.map((item, i) => <b key={i}><LootIcon item={item} size={18} />+{item.amount}</b>)}</span>
          )}
        </div>
      ))}
      {particles.map((p) => <Mote key={p.key} p={p} onLand={land} />)}
    </div>
  );
});
