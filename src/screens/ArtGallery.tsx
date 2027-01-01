// Phòng trưng bày soi nét (?artGallery=1): mọi nhân vật cỡ lớn trên nền sáng / tối. Chỉ đọc, không đụng save.
// Tham số link: tab, motion=0, silhouette=1, bg=dark.
import { useState, type ReactNode } from 'react';
import { ActorCanvas, type View } from '../art/ActorCanvas.tsx';
import { AvatarFrame, FRAME_IDS } from '../art/AvatarFrame.tsx';
import { BigDie } from '../art/BigDie.tsx';
import { PIP_VIEW, PipHead } from '../art/Pip.tsx';
import { SKINS } from '../game/shop.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { paintBoardPatch } from '../render/background.ts';
import { FOE_SHOWCASE } from '../render/foeArt.ts';
import { STAGES } from '../render/palette.ts';
import { drawPip, PIP_SKIN_IDS } from '../render/pipArt.ts';
import { fxStyle, paintParticle } from '../render/skins.ts';
import { BASE_ART_IDS, ENEMY_ART_IDS, MYTH_ART_IDS, drawEnemy, drawUnit } from '../render/unitArt.ts';
import { MYTH_VIEW } from '../ui/SkinCards.tsx';
import './gallery.css';

const TABS = ['pip', 'units', 'myth', 'foes', 'dice', 'extra'] as const;
type Tab = (typeof TABS)[number];

const UNIT_VIEW: View = [-56, -68, 112, 112];
const FOE_VIEW: View = [-58, -68, 116, 116];
const FOE_NAMES = ['normal', 'fast', 'armor', 'mini', 'boss'] as const;

const ids = (slot: string) => SKINS.filter((s) => s.slot === slot).map((s) => s.id);
const skinLabel = (id: string) => t(`skin.${id}` as MessageKey);
const foeLabel = (id: string): string => {
  const i = (FOE_SHOWCASE as readonly string[]).indexOf(id);
  if (i >= 0) return t(`foe.${FOE_NAMES[i]!}.name`);
  return t(`enemy.${id}` as MessageKey);
};

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li>
      <div className="art">{children}</div>
      <span>{label}</span>
    </li>
  );
}

export default function ArtGallery() {
  const params = new URLSearchParams(window.location.search);
  const [tab, setTab] = useState<Tab>(TABS.find((id) => id === params.get('tab')) ?? 'pip');
  const [motion, setMotion] = useState(params.get('motion') !== '0');
  const [silhouette, setSilhouette] = useState(params.get('silhouette') === '1');
  const [dark, setDark] = useState(params.get('bg') === 'dark');
  const size = window.innerWidth < 480 ? 104 : 128;
  const actor = { width: size, height: size, animate: motion, silhouette };

  const foe = (id: string, i: number) => {
    const kind = id.startsWith('boss') ? 'boss' : id.startsWith('mini') ? 'miniboss' : 'normal';
    return (
      <Cell key={id} label={foeLabel(id)}>
        <ActorCanvas {...actor} id={id} view={FOE_VIEW} seed={i} draw={(c, p) => drawEnemy(c, id, kind, p)} />
      </Cell>
    );
  };

  const tabLabel: Record<Tab, string> = {
    pip: `${t('wardrobe.mascot')} (${PIP_SKIN_IDS.length})`,
    units: `${t('gallery.units')} (${BASE_ART_IDS.length})`,
    myth: `${t('gallery.myth')} (${MYTH_ART_IDS.length})`,
    foes: `${t('gallery.foes')} (${FOE_SHOWCASE.length})`,
    dice: `${t('wardrobe.dice')} (${ids('dice').length})`,
    extra: t('gallery.extra'),
  };

  return (
    <div className={`gallery${dark ? ' dark' : ''}`}>
      <header>
        <h1>{t('gallery.title')}</h1>
        <nav>
          {TABS.map((id) => <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{tabLabel[id]}</button>)}
        </nav>
        <div className="switches">
          <button className={motion ? 'on' : ''} aria-pressed={motion} onClick={() => setMotion(!motion)}>{t('gallery.motion')}</button>
          <button className={silhouette ? 'on' : ''} aria-pressed={silhouette} onClick={() => setSilhouette(!silhouette)}>{t('gallery.silhouette')}</button>
          <button className={dark ? 'on' : ''} aria-pressed={dark} onClick={() => setDark(!dark)}>{t('gallery.dark')}</button>
        </div>
      </header>

      {tab === 'pip' && (
        <ul>
          {PIP_SKIN_IDS.map((id, i) => (
            <Cell key={id} label={skinLabel(id)}>
              <ActorCanvas {...actor} id={id} view={PIP_VIEW} seed={i} draw={(c, p) => drawPip(c, id, p)} />
            </Cell>
          ))}
        </ul>
      )}
      {tab === 'units' && (
        <ul>
          {BASE_ART_IDS.map((id, i) => (
            <Cell key={id} label={t(`unit.${id}.name` as MessageKey)}>
              <ActorCanvas {...actor} id={id} view={UNIT_VIEW} seed={i} draw={(c, p) => drawUnit(c, id, p)} />
            </Cell>
          ))}
        </ul>
      )}
      {tab === 'myth' && (
        <ul>
          {MYTH_ART_IDS.map((id, i) => (
            <Cell key={id} label={skinLabel(id)}>
              <ActorCanvas {...actor} id={id} view={MYTH_VIEW} seed={i} draw={(c, p) => drawUnit(c, id, p)} />
            </Cell>
          ))}
        </ul>
      )}
      {tab === 'foes' && (
        <>
          <ul>{FOE_SHOWCASE.map(foe)}</ul>
          <h2>{t('gallery.others')}</h2>
          <ul>{ENEMY_ART_IDS.filter((id) => !(FOE_SHOWCASE as readonly string[]).includes(id)).map(foe)}</ul>
        </>
      )}
      {tab === 'dice' && (
        <ul>
          {ids('dice').map((id) => (
            <Cell key={id} label={skinLabel(id)}><BigDie size={size} skin={id} /></Cell>
          ))}
        </ul>
      )}
      {tab === 'extra' && (
        <>
          <h2>{t('wardrobe.frame')}</h2>
          <ul>
            {FRAME_IDS.map((id) => (
              <Cell key={id} label={skinLabel(id)}><AvatarFrame id={id} size={96}><PipHead size={74} /></AvatarFrame></Cell>
            ))}
          </ul>
          <h2>{t('wardrobe.fx')}</h2>
          <ul>
            {ids('fx').map((id) => (
              <Cell key={id} label={skinLabel(id)}>
                <ActorCanvas id={id} width={size} height={size} view={[-50, -50, 100, 100]} animate={motion} draw={(c, p) => {
                  const style = fxStyle(id);
                  c.fillStyle = '#17323f';
                  c.beginPath();
                  c.roundRect(-48, -48, 96, 96, 18);
                  c.fill();
                  const color = style.color ?? '#5cf0dc';
                  paintParticle(c, style.shape, 0, 0, style.shape === 'square' ? 22 : 16, color, p.time);
                  for (let i = 0; i < 6; i++) {
                    const a = i * 1.05 + p.time * 0.8;
                    paintParticle(c, style.shape, Math.cos(a) * 32, Math.sin(a) * 32, style.shape === 'square' ? 8 : 6.5, style.accent, a);
                  }
                }} />
              </Cell>
            ))}
          </ul>
          <h2>{t('wardrobe.board')}</h2>
          <ul className="boards">
            {ids('board').map((id) => (
              <Cell key={id} label={skinLabel(id)}>
                <ActorCanvas id={id} width={220} height={132} view={[-0.4, -0.4, 4.2, 2.52]} draw={(c) => paintBoardPatch(c, STAGES[0]!, id, 3)} />
              </Cell>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

