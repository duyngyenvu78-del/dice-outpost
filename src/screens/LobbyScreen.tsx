// Sảnh chính: TopBar tài nguyên · biển chặng · diorama Trạm Gác · Kho Rương · XUẤT TRẬN · Bottom Nav.
import { useEffect, useRef, useState } from 'react';
import { Scene } from '../art/Scene.tsx';
import { Chest } from '../art/Chest.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { BOUNTIES } from '../game/bounties.ts';
import { WAVE_COUNT } from '../game/waves.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { chestState, openChest, startUnlock } from '../meta/chests.ts';
import { GIFT, STAGE_COUNT, claimGift, currentStage, exchangeGems, localDay, stageStatus } from '../meta/progress.ts';
import type { ChestTier, SaveData } from '../storage.ts';
import { BottomNav, type Tab } from '../ui/BottomNav.tsx';
import { ChestTray } from '../ui/ChestTray.tsx';
import { Dialog } from '../ui/Dialog.tsx';
import { FitText } from '../ui/FitText.tsx';
import { StageMapModal } from '../ui/StageMapModal.tsx';
import { CardsTab } from './tabs/CardsTab.tsx';
import { CodexTab } from './tabs/CodexTab.tsx';
import { ForgeTab } from './tabs/ForgeTab.tsx';
import { ShopTab } from './tabs/ShopTab.tsx';

interface Props {
  save: SaveData;
  update: (change: (save: SaveData) => void) => void;
  mapOpen?: boolean;
  onSettings: () => void;
  onSortie: () => void;
}

type Popup = 'days' | 'quests' | { tier: ChestTier; coins: number; gems: number } | null;

export function LobbyScreen({ save, update, mapOpen = false, onSettings, onSortie }: Props) {
  const [tab, setTab] = useState<Tab>('home');
  const [map, setMap] = useState<number | null>(() => (mapOpen ? currentStage(save.bestWave, save.totalClears) : null));
  const [popup, setPopup] = useState<Popup>(null);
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

  function open(index: number) {
    const tier = save.chests[index]?.tier;
    let reward: ReturnType<typeof openChest> = null;
    update((s) => { reward = openChest(s, index, Date.now()); });
    const got = reward as { coins: number; gems: number } | null;
    if (tier && got) setPopup({ tier, ...got });
  }

  function start(index: number) {
    const time = Date.now();
    let ok = false;
    update((s) => { ok = startUnlock(s, index, time); });
    setNow(time);
    if (!ok) say(t('chest.busy'));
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
              <button className="float" onClick={() => setPopup('days')}><GameIcon name="calendar" size={34} /><FitText text={t('lobby.days')} /></button>
              <button className="float" onClick={() => setPopup('quests')}><GameIcon name="scroll" size={34} /><FitText text={t('lobby.quests')} /></button>
            </div>
            <div className="stage-art"><Scene align="xMidYMid" mascotLabel={t('lobby.mascot')} /></div>
            <div className="side">
              <button className="float boss" onClick={() => setMap(stage)}><GameIcon name="skull" size={34} /><FitText text={t('lobby.boss')} /></button>
            </div>
          </div>

          <ChestTray chests={save.chests} now={now} onOpen={open} onStart={start} onEmpty={() => say(t('chest.emptyToast'))} />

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
      {tab === 'cards' && <CardsTab cards={save.cards} />}
      {tab === 'forge' && <ForgeTab />}
      {tab === 'codex' && <CodexTab />}

      {toast && <div className="lobby-toast" role="status">{toast}</div>}
      <BottomNav tab={tab} onTab={(next) => { setTab(next); setToast(''); }} />

      {map !== null && <StageMapModal bestWave={save.bestWave} totalClears={save.totalClears} focus={map} onSortie={onSortie} onClose={() => setMap(null)} />}
      {popup === 'days' && (
        <Dialog title={t('days.title')} onClose={() => setPopup(null)}>
          <p className="note">{t('days.body', { coins: GIFT.coins, stones: GIFT.gems })}</p>
          <button className="btn gold wide" onClick={() => { setPopup(null); setTab('shop'); }}><GameIcon name="gift" size={24} />{t('days.go')}</button>
        </Dialog>
      )}
      {popup === 'quests' && (
        <Dialog title={t('quests.title')} onClose={() => setPopup(null)}>
          <p className="note">{t('quests.body')}</p>
          <ul className="felt quest-list">
            {BOUNTIES.map((b) => (
              <li key={b.id}>
                <span>{t(`bounty.${b.id}.desc` as MessageKey)}</span>
                {b.coins > 0 && <b>+{b.coins}<GameIcon name="coin" size={18} /></b>}
                {b.stones > 0 && <b>+{b.stones}<GameIcon name="stone" size={18} /></b>}
              </li>
            ))}
          </ul>
        </Dialog>
      )}
      {popup && typeof popup === 'object' && (
        <Dialog title={t(`chest.${popup.tier}`)} onClose={() => setPopup(null)} className="reward-pop">
          <Chest tier={popup.tier} size={140} />
          <p className="note">{t('chest.got')}</p>
          <p className="prices"><span><GameIcon name="coin" size={32} />+{popup.coins}</span><span><GameIcon name="stone" size={32} />+{popup.gems}</span></p>
          <button className="btn gold wide" onClick={() => setPopup(null)}>{t('chest.take')}</button>
        </Dialog>
      )}
    </div>
  );
}
