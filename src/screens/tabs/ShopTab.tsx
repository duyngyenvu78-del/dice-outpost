// Cửa Hàng 6 mục: Ưu Đãi · Đặc Quyền · Skin · Rương · Chợ · Tiền Tệ.
import { GameIcon } from '../../components/Icon.tsx';
import { t } from '../../i18n/index.ts';
import type { IconName } from '../../render/icons.ts';
import type { SaveData } from '../../storage.ts';
import { FitText } from '../../ui/FitText.tsx';
import type { SkinActions } from '../../ui/SkinCards.tsx';
import { ChestsView, CurrencyView, DealsView, MarketView } from './ShopGoods.tsx';
import { PerksView } from './ShopPerks.tsx';
import { SkinsView } from './ShopSkins.tsx';
import type { GachaId } from '../../game/shop.ts';

export const SHOP_TABS = ['deals', 'perks', 'skins', 'chests', 'market', 'currency'] as const;
export type ShopSection = (typeof SHOP_TABS)[number];
const ICONS: Record<ShopSection, IconName> = { deals: 'gift', perks: 'shield', skins: 'wardrobe', chests: 'star', market: 'shop', currency: 'stone' };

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
  actions: Omit<SkinActions, 'onPreview'>;
}

export function ShopTab({ section, onSection, dots, ...props }: ShopProps & { section: ShopSection; onSection: (s: ShopSection) => void; dots: ShopSection[] }) {
  const { save } = props;
  return (
    <div className="shop">
      <header className="shop-head">
        <h1>{t('nav.shop')}</h1>
        <span className="keychip" title={t('res.keys')}><GameIcon name="key" size={20} /><b aria-label={t('res.keys')}>{save.goldenKeys}</b></span>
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
        {section === 'perks' && <PerksView {...props} />}
        {section === 'skins' && <SkinsView {...props} />}
        {section === 'chests' && <ChestsView {...props} />}
        {section === 'market' && <MarketView {...props} />}
        {section === 'currency' && <CurrencyView {...props} />}
      </div>
    </div>
  );
}
