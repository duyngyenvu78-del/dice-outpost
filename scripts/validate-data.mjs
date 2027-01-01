// Kiểm định dữ liệu game. Thoát mã 1 nếu có lỗi.
import { BOUNTIES } from '../src/game/bounties.ts';
import { RECIPES } from '../src/game/recipes.ts';
import { GAMBLE_TIERS, SUMMON_ODDS } from '../src/game/sim.ts';
import { UNITS, UNIT_BY_ID } from '../src/game/units.ts';
import { ENEMIES, ENEMY_BY_ID, WAVES, WAVE_COUNT, leaderHp } from '../src/game/waves.ts';

const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };
const positive = (v) => Number.isFinite(v) && v > 0;
const notNegative = (v) => Number.isFinite(v) && v >= 0;
function unique(list, label) {
  const ids = list.map((x) => x.id);
  check(new Set(ids).size === ids.length, `${label}: trùng ID`);
}
/** Mọi số trong cây dữ liệu phải hữu hạn. */
function finiteDeep(value, path) {
  if (typeof value === 'number') check(Number.isFinite(value), `${path} không hữu hạn: ${value}`);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) finiteDeep(v, `${path}.${k}`);
}

unique(UNITS, 'unit');
unique(ENEMIES, 'enemy');
unique(RECIPES, 'recipe');
unique(BOUNTIES, 'bounty');
check(new Set(UNITS.map((u) => u.name)).size === UNITS.length, 'unit: trùng tên');

const base = UNITS.filter((u) => u.rarity !== 'mythic');
const mythic = UNITS.filter((u) => u.rarity === 'mythic');
check(base.length === 14, `cần 14 đơn vị gốc, có ${base.length}`);
check(mythic.length === 4, `cần 4 Thần Thoại, có ${mythic.length}`);
for (const [rarity, n] of Object.entries({ common: 4, rare: 4, epic: 3, legendary: 3 })) {
  check(UNITS.filter((u) => u.rarity === rarity).length === n, `bậc ${rarity} phải có ${n} đơn vị`);
}
for (const u of UNITS) {
  finiteDeep(u, u.id);
  for (const key of ['damage', 'rate', 'range', 'projectileSpeed']) check(positive(u.attack[key]), `${u.id}.${key} phải > 0`);
}

check(RECIPES.length === 4, 'cần 4 công thức');
for (const r of RECIPES) {
  check(UNIT_BY_ID.get(r.resultId)?.rarity === 'mythic', `${r.id}: kết quả phải là Thần Thoại`);
  check(r.ingredients.length === 3 && new Set(r.ingredients).size === 3, `${r.id}: cần 3 nguyên liệu khác nhau`);
  for (const id of r.ingredients) {
    check(UNIT_BY_ID.has(id), `${r.id}: thiếu đơn vị ${id}`);
    check(UNIT_BY_ID.get(id)?.rarity !== 'mythic', `${r.id}: nguyên liệu không được là Thần Thoại`);
  }
}
for (const m of mythic) check(RECIPES.filter((r) => r.resultId === m.id).length === 1, `${m.id}: cần đúng 1 công thức`);
// Vòng lặp công thức: đi theo nguyên liệu không được quay lại chính nó.
const visit = (id, seen) => {
  if (seen.has(id)) return false;
  const next = new Set(seen).add(id);
  return RECIPES.filter((r) => r.resultId === id).every((r) => r.ingredients.every((i) => visit(i, next)));
};
for (const r of RECIPES) check(visit(r.resultId, new Set()), `${r.id}: công thức bị vòng lặp`);

check(WAVE_COUNT === 50 && WAVES.length === 50, 'cần 50 wave');
WAVES.forEach((w, i) => {
  const n = i + 1;
  finiteDeep(w, `wave${n}`);
  check(w.index === n, `wave ${n}: sai index`);
  check(w.stage === Math.ceil(n / 10), `wave ${n}: sai chặng`);
  check(positive(w.baseHp) && positive(w.spawnInterval) && positive(w.duration), `wave ${n}: HP/nhịp/thời lượng phải > 0`);
  check(notNegative(w.clearCoins) && notNegative(w.clearStones), `wave ${n}: thưởng âm`);
  check(w.groups.length > 0, `wave ${n}: không có quái`);
  for (const g of w.groups) check(ENEMY_BY_ID.has(g.enemyId) && positive(g.count), `wave ${n}: nhóm quái sai (${g.enemyId})`);
  check(Boolean(w.bossId) === (n % 10 === 0), `wave ${n}: Boss sai vị trí`);
  check(Boolean(w.miniBossId) === (n % 10 === 5), `wave ${n}: Mini-Boss sai vị trí`);
  if (w.bossId) {
    check(ENEMY_BY_ID.get(w.bossId)?.kind === 'boss', `wave ${n}: bossId không phải boss`);
    check(w.bossTimeLimit === (n === 50 ? 60 : 45), `wave ${n}: đồng hồ Boss sai`);
    check(positive(leaderHp(n, 'boss')), `wave ${n}: HP Boss sai`);
  }
  if (w.miniBossId) check(ENEMY_BY_ID.get(w.miniBossId)?.kind === 'miniboss' && positive(leaderHp(n, 'miniboss')), `wave ${n}: Mini-Boss sai`);
});
for (const e of ENEMIES) {
  finiteDeep(e, e.id);
  check(positive(e.hpScale) && positive(e.speed) && positive(e.coinReward), `${e.id}: HP/tốc/thưởng phải > 0`);
  check(e.armor >= 0 && e.armor < 1, `${e.id}: giáp phải trong [0,1)`);
}

check(BOUNTIES.length === 5, 'cần 5 bounty');
for (const b of BOUNTIES) {
  finiteDeep(b, b.id);
  check(positive(b.target) && notNegative(b.coins) && notNegative(b.stones) && b.coins + b.stones > 0, `${b.id}: mục tiêu/thưởng sai`);
}

const odds = SUMMON_ODDS.reduce((s, o) => s + o.percent, 0);
check(odds === 100, `tổng tỷ lệ triệu hồi = ${odds}, phải 100`);
for (const t of Object.values(GAMBLE_TIERS)) {
  finiteDeep(t, `gamble.${t.id}`);
  check(t.chance > 0 && t.chance < 1 && positive(t.pity) && positive(t.stoneCost), `gamble ${t.id}: thông số sai`);
}

if (errors.length) {
  console.error(errors.map((e) => `FAIL  ${e}`).join('\n'));
  process.exit(1);
}
console.log(`PASS  ${base.length} đơn vị gốc + ${mythic.length} Thần Thoại, ${RECIPES.length} công thức, ${WAVES.length} wave, ${BOUNTIES.length} bounty, tỷ lệ triệu hồi ${odds}%`);
