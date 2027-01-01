// 14 đơn vị gốc + 4 Thần Thoại. Tên và bộ chiêu là nguyên bản của Trạm Gác Xúc Xắc.
import type { UnitDef, UnitRarity } from './types.ts';

export const UNITS: readonly UnitDef[] = [
  // ---- Thường ----
  { id: 'pebble_sling', name: 'Lính Ná Đá', rarity: 'common', short: 'Ná', description: 'Tầm xa, bắn nhanh.',
    attack: { damage: 13, rate: 1.3, range: 4.4, projectileSpeed: 11 } },
  { id: 'tin_halberd', name: 'Lính Giáo Thiếc', rarity: 'common', short: 'Giáo', description: 'Cận chiến quét cụm nhỏ.',
    attack: { damage: 13, rate: 1.0, range: 2.4, splash: 0.8, projectileSpeed: 14 } },
  { id: 'copper_digger', name: 'Thợ Đào Xu', rarity: 'common', short: 'Đào', description: 'Mỗi đòn đánh sinh thêm Xu Vàng.',
    attack: { damage: 6, rate: 0.9, range: 4.2, coinPerShot: 0.2, projectileSpeed: 10 } },
  { id: 'chime_scout', name: 'Trinh Sát Chuông', rarity: 'common', short: 'Chuông', description: 'Bắn nhẹ, làm chậm 15%.',
    attack: { damage: 7, rate: 1.1, range: 4.0, slow: 0.15, slowDuration: 1.5, projectileSpeed: 11 } },
  // ---- Hiếm ----
  { id: 'frost_prism', name: 'Lăng Kính Băng', rarity: 'rare', short: 'Băng', description: 'Nổ lan làm chậm 28%.',
    attack: { damage: 24, rate: 0.9, range: 4.2, splash: 1.0, slow: 0.28, slowDuration: 1.8, projectileSpeed: 10 } },
  { id: 'bolt_gear', name: 'Bánh Răng Sét', rarity: 'rare', short: 'Sét', description: 'Tia sét nhảy qua 3 mục tiêu.',
    attack: { damage: 32, rate: 0.9, range: 4.2, chain: 3, projectileSpeed: 20 } },
  { id: 'mortar_pigeon', name: 'Pháo Cối Chim', rarity: 'rare', short: 'Cối', description: 'Pháo tầm xa nổ lan.',
    attack: { damage: 55, rate: 0.55, range: 6.5, splash: 1.2, projectileSpeed: 8 } },
  { id: 'banner_drummer', name: 'Trống Cổ Vũ', rarity: 'rare', short: 'Trống', description: 'Ô xung quanh đánh nhanh hơn 18%.',
    auraHaste: 0.18, attack: { damage: 20, rate: 1.0, range: 3.8, projectileSpeed: 10 } },
  // ---- Sử Thi ----
  { id: 'obsidian_hammer', name: 'Búa Hắc Diệu', rarity: 'epic', short: 'Búa', description: 'Nện mạnh, có thể làm choáng 0.9s.',
    attack: { damage: 200, rate: 0.6, range: 3.0, splash: 0.7, stunChance: 0.2, stunDuration: 0.9, projectileSpeed: 16 } },
  { id: 'sun_dialer', name: 'Pháp Sư Đồng Hồ', rarity: 'epic', short: 'Dial', description: 'Tia xuyên, mục tiêu nhận thêm 20% sát thương.',
    attack: { damage: 95, rate: 0.9, range: 5.2, pierce: 3, vulnerable: 0.2, projectileSpeed: 18 } },
  { id: 'ember_piper', name: 'Ống Thổi Tro Than', rarity: 'epic', short: 'Tro', description: 'Bắn nhanh, gây cháy theo thời gian.',
    attack: { damage: 45, rate: 2.0, range: 4.2, dotDps: 50, dotDuration: 3, projectileSpeed: 12 } },
  // ---- Huyền Thoại ----
  { id: 'chronos_owl', name: 'Cú Đồng Hồ', rarity: 'legendary', short: 'Cú', description: 'Đạn đuổi siêu xa, cả bàn đánh nhanh hơn 8%.',
    globalHaste: 0.08, attack: { damage: 360, rate: 1.0, range: 9, projectileSpeed: 14 } },
  { id: 'magma_anvil', name: 'Đe Nham Thạch', rarity: 'legendary', short: 'Đe', description: 'Chấn động dung nham diện rộng, phá giáp.',
    attack: { damage: 330, rate: 0.7, range: 4.0, splash: 1.6, armorBreak: true, projectileSpeed: 12 } },
  { id: 'silver_gambit', name: 'Hiệp Sĩ Bạc', rarity: 'legendary', short: 'Bạc', description: 'Bạo kích mạnh; hạ Tinh Anh/Boss rơi thêm Đá Phép.',
    eliteStoneBonus: 1, attack: { damage: 370, rate: 0.9, range: 4.2, critChance: 0.3, critMultiplier: 3, projectileSpeed: 18 } },
  // ---- Thần Thoại ----
  { id: 'myth_tempest_rook', name: 'Xe Thành Bão Tố', rarity: 'mythic', short: 'BÃO', description: 'Mưa bão diện rộng, sét lan, đẩy lùi cụm quái.',
    attack: { damage: 520, rate: 1.0, range: 6.5, splash: 1.4, chain: 4, knockback: 0.35, projectileSpeed: 16 } },
  { id: 'myth_glacier_king', name: 'Vua Băng Pha Lê', rarity: 'mythic', short: 'VUA', description: 'Đóng băng vùng rộng, +50% vào mục tiêu chậm/choáng.',
    attack: { damage: 620, rate: 0.8, range: 6.5, splash: 2.0, slow: 0.45, slowDuration: 2, stunChance: 0.12, stunDuration: 0.8, bonusVsControlled: 0.5, projectileSpeed: 12 } },
  { id: 'myth_solar_alchemist', name: 'Giả Kim Mặt Trời', rarity: 'mythic', short: 'KIM', description: 'Tia xuyên giáp đốt Boss, sinh Xu khi bắn.',
    attack: { damage: 560, rate: 1.2, range: 7, pierce: 4, ignoreArmor: true, dotDps: 220, dotDuration: 3, bonusVsBoss: 0.6, coinPerShot: 0.6, projectileSpeed: 20 } },
  { id: 'myth_dice_sovereign', name: 'Đại Đế Xúc Xắc', rarity: 'mythic', short: 'ĐẾ', description: 'Mỗi 6s tung xúc xắc: nổ bạo kích / tăng tốc toàn sân / mưa Xu và Đá.',
    diceInterval: 6, attack: { damage: 1000, rate: 0.9, range: 9, splash: 1.0, projectileSpeed: 16 } },
];

export const UNIT_BY_ID: ReadonlyMap<string, UnitDef> = new Map(UNITS.map((u) => [u.id, u]));

export function getUnit(id: string): UnitDef {
  const unit = UNIT_BY_ID.get(id);
  if (!unit) throw new Error(`Không có đơn vị: ${id}`);
  return unit;
}

export function unitsOfRarity(rarity: UnitRarity): UnitDef[] {
  return UNITS.filter((u) => u.rarity === rarity);
}

export const BASE_UNITS: readonly UnitDef[] = UNITS.filter((u) => u.rarity !== 'mythic');
export const MYTHIC_UNITS: readonly UnitDef[] = UNITS.filter((u) => u.rarity === 'mythic');
