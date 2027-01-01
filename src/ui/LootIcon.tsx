// Icon 3 lớp và tên cho một món quà.
import { KeyIcon, RelicIcon, SpinIcon } from '../art/MetaIcons.tsx';
import { GameIcon } from '../components/Icon.tsx';
import { getRelic } from '../game/relics.ts';
import { t } from '../i18n/index.ts';
import type { LootItem } from './loot.ts';
import { ShardIcon, relicName, unitName } from './Rewards.tsx';
import { SkinThumb, skinName } from './SkinCards.tsx';

export function LootIcon({ item, size }: { item: LootItem; size: number }) {
  if (item.kind === 'coins') return <GameIcon name="coin" size={size} />;
  if (item.kind === 'gems') return <GameIcon name="stone" size={size} />;
  if (item.kind === 'key') return <KeyIcon tier={item.tier!} size={size} />;
  if (item.kind === 'spins') return <SpinIcon size={size} />;
  if (item.kind === 'shard') return <ShardIcon id={item.id!} size={size} />;
  if (item.kind === 'relic') return <RelicIcon id={item.id!} rarity={getRelic(item.id!)!.rarity} size={size} />;
  if (item.kind === 'skin') return <SkinThumb id={item.id!} size={size} />;
  return <GameIcon name="clock" size={size} />;
}

export function lootName(item: LootItem): string {
  if (item.kind === 'coins') return t('res.coins');
  if (item.kind === 'gems') return t('res.stones');
  if (item.kind === 'key') return t(`key.${item.tier!}`);
  if (item.kind === 'spins') return t('res.spins');
  if (item.kind === 'shard') return unitName(item.id!);
  if (item.kind === 'relic') return relicName(item.id!);
  if (item.kind === 'skin') return skinName(item.id!);
  return t('sku.dice_pass');
}
