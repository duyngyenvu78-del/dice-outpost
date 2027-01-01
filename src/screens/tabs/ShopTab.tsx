// Cửa Hàng 6 mục: Ưu Đãi · Gói Nạp · Đặc Quyền · Skin · Cổ Vật · Tiền Tệ.
import { GameIcon } from '../../components/Icon.tsx';
import { t } from '../../i18n/index.ts';
import type { IconName } from '../../render/icons.ts';
import type { SaveData } from '../../storage.ts';
import { FitText } from '../../ui/FitText.tsx';
import type { SkinActions } from '../../ui/SkinCards.tsx';
import { CurrencyView, DealsView, PacksView, RelicShopView } from './ShopGoods.tsx';
import { KeyIcon, SpinIcon } from '../../art/MetaIcons.tsx';
import { keyCount } from '../../game/meta.ts';
import { PerksView } from './ShopPerks.tsx';
import { SkinsView } from './ShopSkins.tsx';
import type { GachaId } from '../../game/shop.ts';

export const SHOP_TABS = ['deals', 'packs', 'perks', 'skins', 'relics', 'currency'] as const;
export type ShopSection = (typeof SHOP_TABS)[number];
const ICONS: Record<ShopSection, IconName> = { deals: 'gift', packs: 'shop', perks: 'shield', skins: 'wardrobe', relics: 'star', currency: 'stone' };

export interface ShopProps {
  save: SaveData;
  today: string;
  reduced: boolean;
  run: <T>(change: (save: SaveData) => T) => T;
  say: (message: string) => void;
  /** Mở hộp xác nhận mua gói. */
  onBuySku: (sku: string) => void;
  onWardrobe: () => void;
  onPass: () => void;
  onGacha: (id: GachaId) => void;
  onFund: () => void;
  /** Thao tác có quà: chạy trên save rồi nổ hiệu ứng tại `source`. */
  earn: <T>(source: Element, change: (save: SaveData) => T) => T | undefined;
  now: number;
  actions: Omit<SkinActions, 'onPreview'>;
}

export function ShopTab({ section, onSection, dots, ...props }: ShopProps & { section: ShopSection; onSection: (s: ShopSection) => void; dots: ShopSection[] }) {
  const { save } = props;
  return (
    <div className="shop">
      <header className="shop-head">
        <h1>{t('nav.shop')}</h1>
        <span className="keychip left-chip" title={t('res.spins')}><SpinIcon size={18} /><b aria-label={t('res.spins')}>{save.spins}</b></span>
        <span className="keychip" title={t('vault.keys')}><KeyIcon tier="jade" size={18} /><b aria-label={t('vault.keys')}>{keyCount(save)}</b></span>
      </header>
      <nav className="shop-chips" role="tablist">
        {SHOP_TABS.map((id) => (
          <button key={id} role="tab" aria-selected={section === id} data-shop={id} className={section === id ? 'on' : ''} onClick={() => onSection(id)}>
            <GameIcon name={ICONS[id]} size={22} />
            <FitText text={t(`shop.tab.${id}`)} />
            {dots.includes(id) && <i className="dot" />}
          </button>
        ))}
      </nav>
      <div className="page shop-page" key={section}>
        {section === 'deals' && <DealsView {...props} />}
        {section === 'packs' && <PacksView {...props} />}
        {section === 'perks' && <PerksView {...props} />}
        {section === 'skins' && <SkinsView {...props} />}
        {section === 'relics' && <RelicShopView {...props} />}
        {section === 'currency' && <CurrencyView {...props} />}
      </div>
    </div>
  );
}
