// 4 công thức rèn Thần Thoại. Rèn chỉ tốn nguyên liệu trong trận, không bao giờ trả phí để mở.
import type { BoardCell, RecipeDef } from './types.ts';

export const RECIPES: readonly RecipeDef[] = [
  { id: 'recipe_tempest_rook', resultId: 'myth_tempest_rook', ingredients: ['mortar_pigeon', 'bolt_gear', 'tin_halberd'] },
  { id: 'recipe_glacier_king', resultId: 'myth_glacier_king', ingredients: ['frost_prism', 'chime_scout', 'obsidian_hammer'] },
  { id: 'recipe_solar_alchemist', resultId: 'myth_solar_alchemist', ingredients: ['sun_dialer', 'ember_piper', 'copper_digger'] },
  { id: 'recipe_dice_sovereign', resultId: 'myth_dice_sovereign', ingredients: ['chronos_owl', 'magma_anvil', 'silver_gambit'] },
];

export interface RecipeProgress {
  recipe: RecipeDef;
  /** 0, 33, 67 hoặc 100. */
  percent: number;
  have: string[];
  missing: string[];
}

export function countUnit(board: readonly BoardCell[], unitId: string): number {
  let total = 0;
  for (const cell of board) if (cell.unitId === unitId) total += cell.count;
  return total;
}

export function recipeProgress(board: readonly BoardCell[], recipe: RecipeDef): RecipeProgress {
  const have: string[] = [];
  const missing: string[] = [];
  for (const id of recipe.ingredients) (countUnit(board, id) > 0 ? have : missing).push(id);
  return { recipe, have, missing, percent: Math.round((have.length / recipe.ingredients.length) * 100) };
}

export function allRecipeProgress(board: readonly BoardCell[]): RecipeProgress[] {
  return RECIPES.map((r) => recipeProgress(board, r));
}
