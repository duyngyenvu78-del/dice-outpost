// Bản Đồ 5 Chặng: đọc động từ waves.ts (dải wave, Boss mỗi mốc 10).
import { useEffect, useRef } from 'react';
import { WAVES } from '../game/waves.ts';
import { t, type MessageKey } from '../i18n/index.ts';
import { STAGE_COUNT, stageStatus } from '../meta/progress.ts';
import { STAGES } from '../render/palette.ts';
import { enemySprite } from '../render/unitArt.ts';
import { Dialog } from './Dialog.tsx';
import { CtaButton } from './CtaButton.tsx';

const bossUrls = new Map<string, string>();
function bossUrl(id: string): string {
  let url = bossUrls.get(id);
  if (!url) bossUrls.set(id, (url = enemySprite(id, 'boss', 128).toDataURL()));
  return url;
}

interface Props {
  bestWave: number;
  totalClears: number;
  /** Chặng được cuộn tới khi mở. */
  focus: number;
  onSortie: () => void;
  onClose: () => void;
}

export function StageMapModal({ bestWave, totalClears, focus, onSortie, onClose }: Props) {
  const focusRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    focusRef.current?.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <Dialog title={t('map.title')} onClose={onClose} className="map">
      <ol className="felt map-list">
        {Array.from({ length: STAGE_COUNT }, (_, i) => i + 1).map((stage) => {
          const waves = WAVES.filter((w) => w.stage === stage);
          const boss = waves.find((w) => w.bossId)!;
          const status = stageStatus(stage, bestWave, totalClears);
          const theme = STAGES[stage - 1]!;
          return (
            <li key={stage} ref={stage === focus ? focusRef : undefined} className={`stage-card ${status}${stage === focus ? ' focus' : ''}`}>
              <i className="biome" style={{ background: `linear-gradient(${theme.accent}, ${theme.slotDeep})` }} />
              <div>
                <small>{t('lobby.stage', { n: stage })} · {t('map.waves', { a: waves[0]!.index, b: waves.at(-1)!.index })}</small>
                <b>{t(`stage.${stage}` as MessageKey)}</b>
                <span className="status">{status === 'cleared' ? '✓ ' : ''}{t(`map.${status}`)}</span>
              </div>
              <figure>
                <img src={bossUrl(boss.bossId!)} alt={t(`enemy.${boss.bossId}` as MessageKey)} width="54" height="54" />
                <figcaption>W{boss.index}</figcaption>
              </figure>
            </li>
          );
        })}
      </ol>
      <p className="note">{t('map.note')}</p>
      <div className="cta-wrap"><CtaButton className="sortie" onClick={onSortie}>{t('lobby.sortie')}</CtaButton></div>
    </Dialog>
  );
}
