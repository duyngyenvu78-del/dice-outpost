// Kho Tiền Đồn: Ống Xúc Xắc Tiết Kiệm + Kho Ấn Tức Thì (bấm là mở, không đếm giờ).
import { adapter } from '../adapters/platform.ts';
import { useEffect, useRef } from 'react';
import { Chest } from '../art/Chest.tsx';
import { KeyIcon, PiggyStation, SpinIcon } from '../art/MetaIcons.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { KEY_TIERS, type ChestTier } from '../game/meta.ts';
import { PIGGY_CAP, canPiggyWeekly, piggyContents, piggyFill, piggyFull } from '../game/outpost.ts';
import { t } from '../i18n/index.ts';
import type { SaveData } from '../storage.ts';
import { Dialog } from './Dialog.tsx';

interface Props {
  save: SaveData;
  today: string;
  focus: 'piggy' | 'keys';
  onBreak: (sku: string) => void;
  /** Đập ống Bạc bằng quảng cáo (nơi khóa quảng cáo thì miễn phí). */
  onAdBreak: (source: Element) => void;
  onWeekly: (source: Element) => void;
  onOpen: (tier: ChestTier) => void;
  onClose: () => void;
}

export function VaultModal({ save, today, focus, onBreak, onAdBreak, onWeekly, onOpen, onClose }: Props) {
  const fill = piggyFill(save);
  const full = piggyFull(save);
  const keys = useRef<HTMLElement>(null);
  // Chỉ cuộn trong hộp thoại, không dùng scrollIntoView (đẩy cả khung app trên màn thấp).
  useEffect(() => {
    const box = keys.current?.closest('.dialog');
    if (focus === 'keys' && box) box.scrollTop += Math.max(0, keys.current!.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom);
  }, [focus]);
  return (
    <Dialog title={t('vault.title')} onClose={onClose} className="vault-modal">
      <section className={`felt piggy-box${full ? ' full' : ''}`}>
        <h3>{t('vault.piggy')}</h3>
        <PiggyStation fill={fill} size={104} />
        <span className="bar gold"><i style={{ width: `${fill * 100}%` }} /><span>{t('vault.fill', { n: Math.floor(fill * 100) })}</span></span>
        <p className="prices">
          <span><GameIcon name="stone" size={22} />{save.piggy.gems}/{PIGGY_CAP.gems}</span>
          <span><GameIcon name="coin" size={22} />{save.piggy.coins}</span>
        </p>
        <small>{t('vault.piggyHow')}</small>
          <button className="btn gold wide ad-break" disabled={!full} onClick={(e) => onAdBreak(e.currentTarget)}>
            {adapter.capabilities.freeRewards ? t('piggy.freeBreak') : <><GameIcon name="video" size={18} />{t('piggy.adBreak')}</>}
            <span className="price"><GameIcon name="stone" size={16} />{piggyContents(save, false).gems}<GameIcon name="coin" size={16} />{piggyContents(save, false).coins}</span>
          </button>
        {adapter.capabilities.iap && <div className="break-row">
          {(['piggy_silver', 'piggy_royal'] as const).map((sku) => {
            const royal = sku === 'piggy_royal';
            const got = piggyContents(save, royal);
            return (
              <button key={sku} data-sku={sku} className={`btn ${royal ? 'gold' : ''}`} disabled={!full} onClick={() => onBreak(sku)}>
                <span>{t(royal ? 'vault.breakRoyal' : 'vault.breakSilver')}</span>
                <small><GameIcon name="stone" size={14} />{got.gems}<GameIcon name="coin" size={14} />{got.coins}{royal && <KeyIcon tier="royal" size={16} />}</small>
                <b>{adapter.getProductPrice(sku)?.label}</b>
              </button>
            );
          })}
        </div>}
        {!full && <small>{t('vault.needFull')}</small>}
        <button className="btn teal wide weekly" disabled={!canPiggyWeekly(save, today)} onClick={(e) => onWeekly(e.currentTarget)}>
          {t('vault.weekly')}<span className="price"><SpinIcon size={18} />+1</span>
        </button>
        <small>{t('vault.weeklyNeed')}</small>
      </section>
      <section className="felt key-vault" ref={keys}>
        <h3>{t('vault.keys')}</h3>
        <small>{t('vault.instant')}</small>
        <ul>
          {KEY_TIERS.map((tier) => (
            <li key={tier} data-key={tier}>
              <Chest tier={tier} size={62} />
              <b>{t(`chest.${tier}`)}</b>
              <span className="have"><KeyIcon tier={tier} size={20} />×{save.keys[tier]}</span>
              <button className="btn gold" disabled={save.keys[tier] < 1} onClick={() => onOpen(tier)}>{t('vault.open')}</button>
            </li>
          ))}
        </ul>
        <small>{t('vault.noKeys')}</small>
      </section>
    </Dialog>
  );
}
