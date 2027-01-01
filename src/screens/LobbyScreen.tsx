// Sảnh chính: TopBar tài nguyên · biển chặng · diorama Trạm Gác · Kho Rương · XUẤT TRẬN · Bottom Nav.
import { useEffect, useRef, useState } from 'react';
import { createPlatformAdapter } from '../adapters/index.ts';
import { Scene } from '../art/Scene.tsx';
import { GameIcon } from '../components/Icon.tsx';
import {
  anyCardUpgradable, canClaimLogin, chestState, claimLogin, claimMilestone, claimQuest, hasQuestReward, instantUnlock, openChest, speedUpUnlock,
  startUnlock, upgradeCard, type LoginClaim, type PayWith, type QuestScope, type RewardBundle,
} from '../game/meta.ts';
import { mulberry32 } from '../game/rng.ts';
import { WAVE_COUNT } from '../game/waves.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { STAGE_COUNT, claimGift, currentStage, exchangeGems, localDay, stageStatus } from '../meta/progress.ts';
import type { ChestTier, SaveData } from '../storage.ts';
import { BottomNav, type Tab } from '../ui/BottomNav.tsx';
import { CardDetailModal } from '../ui/CardDetailModal.tsx';
import { ChestModal } from '../ui/ChestModal.tsx';
import { ChestOpenModal } from '../ui/ChestOpenModal.tsx';
import { ChestTray } from '../ui/ChestTray.tsx';
import { FitText } from '../ui/FitText.tsx';
import { LoginRewardModal } from '../ui/LoginRewardModal.tsx';
import { QuestsModal } from '../ui/QuestsModal.tsx';
import { StageMapModal } from '../ui/StageMapModal.tsx';
import { CardsTab } from './tabs/CardsTab.tsx';
import { CodexTab } from './tabs/CodexTab.tsx';
import { ForgeTab } from './tabs/ForgeTab.tsx';
import { ShopTab } from './tabs/ShopTab.tsx';

interface Props {
  save: SaveData;
  update: (change: (save: SaveData) => void) => void;
  mapOpen?: boolean;
  initialTab?: Tab;
  initialPopup?: Popup;
  /** Mở thẳng màn đập rương ở ô này (link test). */
  initialOpening?: number;
  onSettings: () => void;
  onSortie: () => void;
}

export type Popup = 'days' | 'quests' | null;

const adapter = createPlatformAdapter();
const AD_SKIP = 2 * 60 * 60 * 1000;
const newRng = () => mulberry32(Date.now() >>> 0);

export function LobbyScreen({ save, update, mapOpen = false, initialTab = 'home', initialPopup = null, initialOpening, onSettings, onSortie }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [map, setMap] = useState<number | null>(() => (mapOpen ? currentStage(save.bestWave, save.totalClears) : null));
  const [popup, setPopup] = useState<Popup>(initialPopup);
  const [card, setCard] = useState<string | null>(null);
  const [chestAt, setChestAt] = useState<number | null>(null);
  const [opening, setOpening] = useState<{ index: number; tier: ChestTier } | null>(() => {
    const chest = initialOpening === undefined ? null : save.chests[initialOpening];
    return chest ? { index: initialOpening!, tier: chest.tier } : null;
  });
  const [toast, setToast] = useState('');
  const [now, setNow] = useState(Date.now);
  const toastTimer = useRef(0);
  const stage = currentStage(save.bestWave, save.totalClears);
  const counting = save.chests.some((c) => c && chestState(c, now) === 'unlocking');

  useEffect(() => {
    if (!counting) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [counting]);

  function say(message: string) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2200);
  }

  const today = localDay(new Date(now));

  /** Chạy một thao tác meta trên save và trả kết quả của nó. */
  function run<T>(change: (save: SaveData) => T): T {
    let result!: T;
    update((s) => { result = change(s); });
    setNow(Date.now());
    return result;
  }

  function beginOpen(index: number) {
    const chest = save.chests[index];
    if (!chest) return;
    setChestAt(null);
    setOpening({ index, tier: chest.tier });
  }

  function pickChest(index: number) {
    const chest = save.chests[index];
    if (!chest) return;
    if (chestState(chest, Date.now()) === 'ready') beginOpen(index);
    else {
      setNow(Date.now());
      setChestAt(index);
    }
  }

  async function speedUp(index: number) {
    const ad = await adapter.showRewarded('chest_speedup');
    if (ad.rewarded) run((s) => speedUpUnlock(s, index, AD_SKIP, Date.now()));
  }

  return (
    <div className="lobby">
      <header className="resbar">
        <div className="res" title={t('res.coins')}><GameIcon name="coin" size={28} /><b aria-label={t('res.coins')}>{save.coins}</b></div>
        <div className="res" title={t('res.stones')}><GameIcon name="stone" size={28} /><b aria-label={t('res.stones')}>{save.gems}</b></div>
        <div className="res" title={t('res.record')}><GameIcon name="trophy" size={24} /><b aria-label={t('res.record')}>W{save.bestWave}/{WAVE_COUNT}</b></div>
        <button className="gear" onClick={onSettings} aria-label={t('lobby.settings')}><GameIcon name="gear" size={28} /></button>
      </header>

      {tab === 'home' && (
        <div className="home-page">
          <button className="stage-sign" onClick={() => setMap(stage)}>
            <GameIcon name="compass" size={34} />
            <FitText text={`${t('lobby.stage', { n: stage })} · ${t(`stage.${stage}` as MessageKey)}`} />
            <span className="chev" aria-hidden>›</span>
            <span className="dots" aria-hidden>
              {Array.from({ length: STAGE_COUNT }, (_, i) => <i key={i} className={stageStatus(i + 1, save.bestWave, save.totalClears)} />)}
            </span>
          </button>

          <div className="diorama">
            <div className="side">
              <button className="float" onClick={() => setPopup('days')}>
                <GameIcon name="calendar" size={34} /><FitText text={t('lobby.days')} />{canClaimLogin(save.loginStreak, today) && <i className="dot" />}
              </button>
              <button className="float" onClick={() => setPopup('quests')}>
                <GameIcon name="scroll" size={34} /><FitText text={t('lobby.quests')} />{hasQuestReward(save, today) && <i className="dot" />}
              </button>
            </div>
            <div className="stage-art"><Scene align="xMidYMid" mascotLabel={t('lobby.mascot')} /></div>
            <div className="side">
              <button className="float boss" onClick={() => setMap(stage)}><GameIcon name="skull" size={34} /><FitText text={t('lobby.boss')} /></button>
            </div>
          </div>

          <ChestTray chests={save.chests} now={now} onPick={pickChest} onEmpty={() => say(t('chest.emptyToast'))} />

          <button className="btn sortie" onClick={onSortie}>
            <GameIcon name="die" size={30} />
            <span><FitText text={t('lobby.sortie')} /><small>{t('lobby.best', { n: save.bestWave })}</small></span>
            <GameIcon name="die" size={30} />
          </button>
        </div>
      )}
      {tab === 'shop' && (
        <ShopTab claimed={save.dailyGiftDay >= localDay(new Date())} gems={save.gems}
          onClaim={() => { update((s) => { claimGift(s, localDay(new Date())); }); say(t('shop.gotGift')); }}
          onExchange={() => update((s) => { exchangeGems(s); })} />
      )}
      {tab === 'cards' && <CardsTab save={save} onPick={setCard} />}
      {tab === 'forge' && <ForgeTab save={save} onPick={setCard} />}
      {tab === 'codex' && <CodexTab save={save} onPick={setCard} />}

      {toast && <div className="lobby-toast" role="status">{toast}</div>}
      <BottomNav tab={tab} dot={anyCardUpgradable(save) ? 'cards' : null} onTab={(next) => { setTab(next); setToast(''); }} />

      {map !== null && <StageMapModal bestWave={save.bestWave} totalClears={save.totalClears} focus={map} onSortie={onSortie} onClose={() => setMap(null)} />}
      {popup === 'days' && (
        <LoginRewardModal save={save} today={today} onClaim={() => run<LoginClaim | null>((s) => claimLogin(s, today, newRng()))} onClose={() => setPopup(null)} />
      )}
      {popup === 'quests' && (
        <QuestsModal save={save} today={today} onClose={() => setPopup(null)}
          onClaim={(scope: QuestScope, id) => run<RewardBundle | null>((s) => claimQuest(s, scope, id, today, newRng()))}
          onMilestone={(points) => run<RewardBundle | null>((s) => claimMilestone(s, points, today, newRng()))}
          onGo={(next) => { setPopup(null); setTab(next); }} />
      )}
      {card && <CardDetailModal key={card} save={save} unitId={card} onUpgrade={(pay: PayWith) => run((s) => upgradeCard(s, card, today, pay))} onClose={() => setCard(null)} />}
      {chestAt !== null && (
        <ChestModal save={save} index={chestAt} now={now} onClose={() => setChestAt(null)}
          onStart={() => { const time = Date.now(); if (!run((s) => startUnlock(s, chestAt, time))) say(t('chest.busy')); }}
          onSpeedUp={() => void speedUp(chestAt)}
          onInstant={() => run((s) => instantUnlock(s, chestAt, Date.now()))}
          onOpen={() => beginOpen(chestAt)} />
      )}
      {opening && (
        <ChestOpenModal tier={opening.tier} save={save} onClose={() => setOpening(null)}
          onOpen={() => run<RewardBundle | null>((s) => openChest(s, opening.index, Date.now(), today, newRng()))} />
      )}
    </div>
  );
}
