// Đặc quyền mở khóa theo từng gói, dùng lại đúng câu chữ trên thẻ cửa hàng.
import { t, type MessageKey } from '../i18n/index.ts';

const PERKS: Record<string, MessageKey[]> = {
  weekly_pass: ['weekly.daily', 'weekly.coins'],
  monthly_vip: ['monthly.daily', 'monthly.speed', 'monthly.coins', 'monthly.insurance', 'monthly.pip'],
  no_ads_vip: ['noads.skip', 'noads.speed', 'noads.gems', 'noads.market', 'noads.trial', 'noads.frame'],
  lifetime_charter: ['charter.spins', 'charter.speed', 'charter.market', 'charter.trial', 'charter.frame'],
  dice_pass: ['pass.perkKeys', 'pass.perkSkins', 'pass.perkBonus'],
  dice_pass_plus: ['passplus.all', 'passplus.tiers', 'passplus.frame'],
  wave_fund: ['pack.fundGold'],
};

export const perkLines = (sku: string): string[] => (PERKS[sku] ?? []).map((key) => t(key));
