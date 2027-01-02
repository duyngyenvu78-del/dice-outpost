// Cửa Hàng 4 tab: Hằng Ngày · Skin · Vật Phẩm (Rương & Chợ, Tài Nguyên) · Gói Ưu Đãi (Gói Quà, Đặc Quyền).
import { GameIcon } from '../../components/Icon.tsx';
import { t } from '../../i18n/index.ts';
import type { IconName } from '../../render/icons.ts';
import type { SaveData } from '../../storage.ts';
import type { SkinActions } from '../../ui/SkinCards.tsx';
import { KeyIcon, SpinIcon } from '../../art/MetaIcons.tsx';
import { keyCount } from '../../game/meta.ts';
import { FeaturedView } from './ShopFeatured.tsx';
import { MarketView } from './ShopMarket.tsx';
import { PacksView } from './ShopPacks.tsx';
import { PerksView } from './ShopPerks.tsx';
import { ResourcesView } from './ShopResources.tsx';
import { SkinsView } from './ShopSkins.tsx';
import type { GachaId } from '../../game/shop.ts';
import type { AdPlacement } from '../../adapters/types.ts';
import type { GemUnlock } from '../../game/f2p.ts';

export const SHOP_TABS = ['featured', 'perks', 'packs', 'skins', 'market', 'currency'] as const;
export type ShopSection = (typeof SHOP_TABS)[number];
const GROUPS = [
  { id: 'featured', icon: 'gift', sections: ['featured'] },
  { id: 'skins', icon: 'wardrobe', sections: ['skins'] },
  { id: 'items', icon: 'key', sections: ['market', 'currency'] },
  { id: 'offers', icon: 'shop', sections: ['packs', 'perks'] },
] as const satisfies readonly { id: string; icon: IconName; sections: readonly ShopSection[] }[];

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
  /** Công thức đang chọn cho Rương Định Hướng. */
  recipe: string;
  onRecipe: (id: string) => void;
  onRecipeChest: () => void;
  /** Ăn mừng Bộ Tiêu Điểm vừa đổi. */
  onSpotlight: (bundleId: string) => void;
  onFund: () => void;
  /** Xem quảng cáo thưởng; tự báo nếu không có quảng cáo. */
  rewarded: (placement: AdPlacement) => Promise<boolean>;
  /** Mở nhánh trả phí bằng Đá. */
  onUnlock: (id: GemUnlock) => void;
  /** Thao tác có quà: chạy trên save rồi nổ hiệu ứng tại `source`. */
  earn: <T>(source: Element, change: (save: SaveData) => T) => T | undefined;
  now: number;
  actions: Omit<SkinActions, 'onPreview'>;
}

export function ShopTab({ section, onSection, dots, ...props }: ShopProps & { section: ShopSection; onSection: (s: ShopSection) => void; dots: ShopSection[] }) {
  const { save } = props;
  const group = GROUPS.find((g) => (g.sections as readonly ShopSection[]).includes(section))!;
  return (
    <div className="shop">
      <header className="shop-head">
        <h1>{t('nav.shop')}</h1>
        <span className="keychip left-chip" title={t('res.spins')}><SpinIcon size={18} /><b aria-label={t('res.spins')}>{save.spins}</b></span>
        <span className="keychip" title={t('vault.keys')}><KeyIcon tier="jade" size={18} /><b aria-label={t('vault.keys')}>{keyCount(save)}</b></span>
      </header>
      <nav className="shop-chips" role="tablist">
        {GROUPS.map((g) => (
          <button key={g.id} role="tab" aria-selected={group === g} data-shop={g.id} className={group === g ? 'on' : ''} onClick={() => onSection(g.sections[0])}>
            <GameIcon name={g.icon} size={22} />
            <span>{t(`shop.group.${g.id}`)}</span>
            {g.sections.some((id) => dots.includes(id)) && <i className="dot" />}
          </button>
        ))}
      </nav>
      {group.sections.length > 1 && (
        <div className="shop-sections" role="tablist">
          {group.sections.map((id) => (
            <button key={id} role="tab" aria-selected={section === id} data-section={id} className={section === id ? 'on' : ''} onClick={() => onSection(id)}>
              {t(`shop.tab.${id}`)}
              {dots.includes(id) && <i className="dot" />}
            </button>
          ))}
        </div>
      )}
      <div className="page shop-page" key={section}>
        {section === 'featured' && <FeaturedView {...props} />}
        {section === 'perks' && <PerksView {...props} />}
        {section === 'packs' && <PacksView {...props} />}
        {section === 'skins' && <SkinsView {...props} />}
        {section === 'market' && <MarketView {...props} />}
        {section === 'currency' && <ResourcesView {...props} />}
      </div>
    </div>
  );
}
