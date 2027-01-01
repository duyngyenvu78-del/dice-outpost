// Unit test lõi game, chạy thẳng trên Node (type stripping có sẵn, không cần thêm công cụ).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { BOUNTIES } from '../src/game/bounties.ts';
import { mulberry32 } from '../src/game/rng.ts';
import { RECIPES, recipeProgress } from '../src/game/recipes.ts';
import * as sim from '../src/game/sim.ts';
import { AI_PROFILES, aiThink } from '../src/game/ai.ts';
import { defaultSave, isReadOnlySession, loadSave, migrate, writeSave, SAVE_KEY } from '../src/storage.ts';
import { UNITS } from '../src/game/units.ts';
import { ENEMIES } from '../src/game/waves.ts';
import geo from '../api/geo.ts';
import { resolveLocale } from '../src/i18n/detect.ts';
import { LOCALES } from '../src/i18n/index.ts';
import * as meta from '../src/game/meta.ts';
import * as shop from '../src/game/shop.ts';
import { WEB_SKUS, createWebPreviewAdapter } from '../src/adapters/webPreview.ts';
import { watchAd } from '../src/adapters/index.ts';
import { UNIT_ROLE, claimGift, currentStage, stageStatus } from '../src/meta/progress.ts';

const game = (seed = 1) => sim.createGame({ seed, aiEnabled: false });
const put = (state, index, unitId, count = 1) => {
  state.sides.player.board[index] = { unitId, count, cooldown: 0, diceTimer: 0 };
};
const cell = (state, index) => state.sides.player.board[index];
const total = (state) => state.sides.player.board.reduce((n, c) => n + c.count, 0);
function assertClean(state) {
  for (const side of Object.values(state.sides)) {
    assert.ok(Number.isInteger(side.coins) && side.coins >= 0, `coins ${side.coins}`);
    assert.ok(Number.isInteger(side.stones) && side.stones >= 0, `stones ${side.stones}`);
  }
  for (const e of state.enemies) assert.ok([e.hp, e.x, e.y, e.dist].every(Number.isFinite), 'quái có NaN');
}

test('PRNG: cùng seed cho cùng chuỗi, khác seed cho chuỗi khác', () => {
  const take = (seed) => { const r = mulberry32(seed); return Array.from({ length: 20 }, r); };
  assert.deepEqual(take(42), take(42));
  assert.notDeepEqual(take(42), take(43));
  assert.ok(take(7).every((v) => v >= 0 && v < 1));
});

test('Simulation xác định: cùng seed, cùng thao tác → cùng trạng thái', () => {
  const play = () => {
    const s = sim.createGame({ seed: 99 });
    for (let i = 0; i < 400; i++) {
      if (i % 20 === 0) sim.summon(s, 'player');
      sim.tick(s, 0.25);
    }
    return JSON.stringify(s);
  };
  assert.equal(play(), play());
});

test('Kết quả không phụ thuộc khung hình (fixed timestep)', () => {
  const run = (dt, frames) => {
    const s = sim.createGame({ seed: 5 });
    for (let i = 0; i < frames; i++) sim.tick(s, dt);
    return [s.wave, s.enemies.length, s.rngState, s.sides.ally.coins];
  };
  assert.deepEqual(run(0.05, 1200), run(0.2, 300));
});

test('src/game không dùng Math.random hay DOM/React', () => {
  const dir = new URL('../src/game/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const code = readFileSync(new URL(file, dir), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(code, /Math\.random|\bwindow\b|\bdocument\b|localStorage|from ['"]react/, file);
  }
});

test('Stack tối đa 3, Thần Thoại tối đa 1, không quá 18 ô', () => {
  const s = game();
  const side = s.sides.player;
  for (let i = 0; i < 4; i++) sim.placeUnit(side, 'pebble_sling');
  assert.deepEqual(side.board.slice(0, 2).map((c) => c.count), [3, 1]);
  sim.placeUnit(side, 'myth_tempest_rook');
  sim.placeUnit(side, 'myth_tempest_rook');
  assert.deepEqual(side.board.slice(2, 4).map((c) => c.count), [1, 1]);
  side.coins = 1_000_000;
  for (let i = 0; i < 300; i++) sim.summon(s, 'player');
  assert.equal(side.board.length, 18);
  assert.ok(side.board.every((c) => c.count <= (c.unitId?.startsWith('myth_') ? 1 : 3)));
  assert.equal(sim.summon(s, 'player').reason, 'board_full');
});

test('Triệu hồi: trừ đúng giá, giá tăng +2, thiếu Xu thì từ chối', () => {
  const s = game();
  assert.equal(sim.summonCost(s.sides.player), 20);
  assert.ok(sim.summon(s, 'player').ok);
  assert.equal(s.sides.player.coins, 100);
  assert.equal(sim.summonCost(s.sides.player), 22);
  s.sides.player.coins = 5;
  assert.equal(sim.summon(s, 'player').reason, 'not_enough_coins');
  assert.equal(s.sides.player.coins, 5);
});

test('Đổi chỗ 2 ô đúng; cùng loại thì dồn stack', () => {
  const s = game();
  put(s, 0, 'pebble_sling', 2);
  put(s, 7, 'frost_prism', 1);
  assert.ok(sim.moveUnit(s, 'player', 0, 7).ok);
  assert.equal(cell(s, 0).unitId, 'frost_prism');
  assert.equal(cell(s, 7).unitId, 'pebble_sling');
  assert.equal(cell(s, 7).count, 2);
  put(s, 1, 'pebble_sling', 2);
  sim.moveUnit(s, 'player', 1, 7);
  assert.deepEqual([cell(s, 7).count, cell(s, 1).count], [3, 1]);
  assert.equal(sim.moveUnit(s, 'player', 17, 0).reason, 'empty_cell');
  assert.equal(sim.moveUnit(s, 'player', 0, 18).reason, 'invalid_cell');
});

test('Hợp nhất 3→1 lên đúng bậc; không hợp nhất Huyền Thoại/Thần Thoại', () => {
  for (const [from, to] of [['pebble_sling', 'rare'], ['frost_prism', 'epic'], ['sun_dialer', 'legendary']]) {
    const s = game(3);
    put(s, 4, from, 3);
    const result = sim.merge(s, 'player', 4);
    assert.ok(result.ok);
    assert.equal(total(s), 1);
    assert.equal(sim.SELL_VALUE[to] !== undefined, true);
    assert.equal(s.sides.player.stats.merges, 1);
    assert.equal(s.events.find((e) => e.type === 'merge').unitId, result.unitId);
    assert.equal(rarityOf(result.unitId), to);
  }
  const s = game();
  put(s, 0, 'chronos_owl', 3);
  assert.equal(sim.merge(s, 'player', 0).reason, 'not_mergeable');
  put(s, 1, 'pebble_sling', 2);
  assert.equal(sim.merge(s, 'player', 1).reason, 'not_enough_stack');
});

function rarityOf(id) {
  return unitById.get(id).rarity;
}
const unitById = (await import('../src/game/units.ts')).UNIT_BY_ID;

test('forgeMythic trừ đúng 3 nguyên liệu, thiếu thì không rèn', () => {
  for (const recipe of RECIPES) {
    const s = game();
    const [a, b, c] = recipe.ingredients;
    put(s, 0, a, 2);
    put(s, 1, b, 1);
    assert.equal(recipeProgress(s.sides.player.board, recipe).percent, 67);
    assert.equal(sim.forgeMythic(s, 'player', recipe.id).reason, 'missing_ingredients');
    assert.equal(total(s), 3);
    put(s, 2, c, 3);
    assert.ok(sim.forgeMythic(s, 'player', recipe.id).ok);
    assert.equal(total(s), 6 - 3 + 1);
    assert.equal(cell(s, 0).count, 1);
    assert.equal(cell(s, 2).count, 2);
    assert.equal(cell(s, 1).unitId, recipe.resultId);
  }
});

test('forgeMythic khi bàn đầy và không giải phóng được ô thì không mất nguyên liệu', () => {
  const s = game();
  for (let i = 0; i < 18; i++) put(s, i, 'pebble_sling', 3);
  put(s, 0, 'mortar_pigeon', 2);
  put(s, 1, 'bolt_gear', 2);
  put(s, 2, 'tin_halberd', 2);
  const before = total(s);
  assert.equal(sim.forgeMythic(s, 'player', 'recipe_tempest_rook').reason, 'board_full');
  assert.equal(total(s), before);
});

test('Gamble cả 3 mức: trừ Đá, Pity chắc chắn nổ sau đúng số lượt xịt', () => {
  for (const tier of Object.values(sim.GAMBLE_TIERS)) {
    // Xịt `pity` lần liên tiếp thì lượt kế phải trúng, dù xúc xắc ra gì.
    for (let seed = 1; seed <= 60; seed++) {
      const s = game(seed);
      s.sides.player.pity[tier.id] = tier.pity;
      s.sides.player.stones = tier.stoneCost;
      const r = sim.gamble(s, 'player', tier.id);
      assert.equal(rarityOf(r.unitId), tier.rarity);
      assert.equal(s.sides.player.pity[tier.id], 0);
      assert.equal(s.sides.player.stones, 0);
    }
    // Chuỗi thật: không bao giờ xịt quá `pity` lần liên tiếp.
    const s = game(1234);
    let misses = 0;
    let longest = 0;
    let pityHits = 0;
    for (let i = 0; i < 3000; i++) {
      s.sides.player.board = s.sides.player.board.map(() => ({ unitId: null, count: 0, cooldown: 0, diceTimer: 0 }));
      s.sides.player.stones = tier.stoneCost;
      s.events = [];
      sim.gamble(s, 'player', tier.id);
      const event = s.events.find((e) => e.type.startsWith('gamble_'));
      if (event.type === 'gamble_miss') longest = Math.max(longest, ++misses);
      else {
        if (event.pity) { assert.equal(misses, tier.pity); pityHits++; }
        misses = 0;
      }
    }
    assert.equal(longest, tier.pity, tier.id);
    assert.ok(pityHits > 0, tier.id);
  }
});

test('Gamble xịt: trả an ủi đúng mức', () => {
  const miss = (tierId, fill) => {
    for (let seed = 1; seed < 200; seed++) {
      const s = game(seed);
      if (fill) for (let i = 0; i < 18; i++) put(s, i, 'chronos_owl', 1);
      s.sides.player.stones = 2;
      const coins = s.sides.player.coins;
      sim.gamble(s, 'player', tierId);
      if (s.events.some((e) => e.type === 'gamble_miss')) return { s, gained: s.sides.player.coins - coins };
    }
    throw new Error('không có lượt xịt');
  };
  assert.equal(miss('safe').gained, 15);
  assert.equal(miss('risky').gained, 10);
  const allIn = miss('all_in');
  assert.equal(allIn.gained, 0);
  assert.equal(total(allIn.s), 1);
  assert.equal(miss('all_in', true).gained, 20);
  const s = game();
  s.sides.player.stones = 1;
  assert.equal(sim.gamble(s, 'player', 'all_in').reason, 'not_enough_stones');
});

test('Bán: đúng giá, Thần Thoại phải confirm', () => {
  const s = game();
  const side = s.sides.player;
  side.bounties = BOUNTIES.map((b) => b.id);
  const cases = [['pebble_sling', 12, 0], ['frost_prism', 0, 1], ['sun_dialer', 0, 2], ['chronos_owl', 0, 4]];
  for (const [id, coins, stones] of cases) {
    put(s, 0, id, 1);
    const before = [side.coins, side.stones];
    assert.ok(sim.sell(s, 'player', 0).ok);
    assert.deepEqual([side.coins - before[0], side.stones - before[1]], [coins, stones]);
  }
  put(s, 0, 'myth_dice_sovereign', 1);
  assert.equal(sim.sell(s, 'player', 0).reason, 'need_confirm');
  assert.equal(cell(s, 0).count, 1);
  assert.ok(sim.sell(s, 'player', 0, { confirmMythic: true }).ok);
});

test('Nâng cấp: đúng loại tiền, giá tăng, không âm', () => {
  const s = game();
  const side = s.sides.player;
  side.bounties = BOUNTIES.map((b) => b.id);
  side.coins = 40;
  assert.ok(sim.upgrade(s, 'player', 'common_rare').ok);
  assert.equal(side.coins, 0);
  assert.equal(sim.upgradeCost(side, 'common_rare'), 70);
  assert.equal(sim.upgrade(s, 'player', 'common_rare').reason, 'not_enough_coins');
  side.stones = 2;
  assert.equal(sim.upgrade(s, 'player', 'legendary_mythic').ok, true);
  assert.equal(sim.upgrade(s, 'player', 'epic').reason, 'not_enough_stones');
  side.upgrades.epic = sim.UPGRADES.epic.maxLevel;
  assert.equal(sim.upgrade(s, 'player', 'epic').reason, 'max_level');
  assertClean(s);
});

test('Bounties chỉ nhận 1 lần và thưởng đúng Xu/Đá', () => {
  const s = game();
  const side = s.sides.player;
  const claimed = () => s.events.filter((e) => e.type === 'bounty_complete');
  put(s, 0, 'pebble_sling', 3);
  sim.sell(s, 'player', 0);
  assert.equal(side.coins, 120 + 12 + 30);
  sim.sell(s, 'player', 0);
  assert.equal(side.coins, 120 + 24 + 30);
  assert.equal(claimed().length, 1);

  side.coins = 1000;
  const stones = side.stones;
  sim.upgrade(s, 'player', 'common_rare');
  assert.equal(side.stones, stones + 1);
  sim.upgrade(s, 'player', 'common_rare');
  assert.equal(claimed().length, 2);

  for (let i = 0; i < 3; i++) {
    put(s, i, 'pebble_sling', 3);
    sim.merge(s, 'player', i);
  }
  assert.ok(side.bounties.includes('triple_merge'));
  for (let i = 0; i < 4; i++) put(s, 6 + i, 'tin_halberd', 3);
  put(s, 10, 'mortar_pigeon');
  put(s, 11, 'bolt_gear');
  sim.forgeMythic(s, 'player', 'recipe_tempest_rook');
  assert.ok(side.bounties.includes('full_garrison'));
  assert.ok(side.bounties.includes('first_mythic'));
  assert.equal(claimed().length, 5);
  assert.equal(new Set(side.bounties).size, 5);
});

test('AI + bán + nâng cấp qua nhiều trận không tạo Xu/Đá âm hay NaN', () => {
  for (const profile of Object.keys(AI_PROFILES)) {
    const s = sim.createGame({ seed: 31, aiProfile: profile });
    for (let i = 0; s.status === 'playing' && i < 20000; i++) {
      if (i % 4 === 0) aiThink(s, 'player', AI_PROFILES[profile]);
      if (i % 37 === 0) sim.sell(s, 'player', i % 18);
      sim.tick(s, 0.25);
      assert.ok(s.projectiles.length <= sim.MAX_PROJECTILES);
      if (i % 50 === 0) assertClean(s);
    }
    assertClean(s);
    assert.ok(s.sides.ally.stats.summons > 10);
  }
});

test('Đồng Đội AI rèn ít nhất 1 Thần Thoại trước wave 35', () => {
  let forged = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const s = sim.createGame({ seed });
    const smart = { ...AI_PROFILES.balanced, thinkInterval: 0.6, mythicCopies: 4 };
    let next = 0;
    while (s.status === 'playing' && s.wave < 35) {
      if (s.time >= next) { aiThink(s, 'player', smart); next += 0.6; }
      sim.tick(s, 0.25);
    }
    if (s.sides.ally.stats.forged >= 1) forged++;
  }
  assert.ok(forged >= 11, `chỉ ${forged}/12 trận`);
});

test('Boss: hết giờ thì thua, giết Boss wave 50 thì thắng', () => {
  const lose = game();
  lose.wave = 10;
  const boss = sim.spawnEnemy(lose, 'boss_golem');
  lose.boss = { uid: boss.uid, timeLeft: 0.1 };
  const events = sim.tick(lose, 0.25);
  assert.equal(lose.status, 'lost');
  assert.equal(lose.loseReason, 'boss_timeout');
  assert.ok(events.some((e) => e.type === 'match_lose'));

  const win = game();
  win.wave = 50;
  const last = sim.spawnEnemy(win, 'boss_dice_devourer');
  win.boss = { uid: last.uid, timeLeft: 30 };
  last.hp = 1;
  last.dist = 10;
  put(win, 2, 'chronos_owl');
  const all = [];
  for (let i = 0; i < 40 && win.status === 'playing'; i++) all.push(...sim.tick(win, 0.25));
  assert.equal(win.status, 'won');
  assert.ok(all.some((e) => e.type === 'boss_clear') && all.some((e) => e.type === 'match_win'));
});

test('Trần quái: cảnh báo 75, nguy kịch 90, đạt 100 thì thua', () => {
  const s = game();
  s.spawnQueue = [];
  const levels = [];
  const grow = (n) => {
    while (s.enemies.length < n) sim.spawnEnemy(s, 'sand_crawler');
    levels.push(...sim.tick(s, 0.05).filter((e) => e.type === 'cap_warning').map((e) => e.level));
  };
  grow(74);
  grow(75);
  grow(90);
  assert.equal(s.status, 'playing');
  grow(100);
  assert.equal(s.loseReason, 'overrun');
  assert.deepEqual(levels, ['warning', 'critical']);
});

test('reviveKnockback: xóa 25% quái thường, +15s Boss, chỉ 1 lần', () => {
  const s = game();
  s.spawnQueue = [];
  s.enemies = [];
  for (let i = 0; i < 40; i++) sim.spawnEnemy(s, 'sand_crawler').dist = 12;
  const boss = sim.spawnEnemy(s, 'boss_golem');
  boss.dist = 12;
  s.boss = { uid: boss.uid, timeLeft: 0 };
  s.status = 'lost';
  s.loseReason = 'boss_timeout';
  const result = sim.reviveKnockback(s);
  assert.deepEqual(result, { ok: true, removed: 10, bonusTime: 15 });
  assert.equal(s.enemies.length, 31);
  assert.equal(s.boss.timeLeft, 15);
  assert.equal(s.status, 'playing');
  assert.ok(s.enemies.every((e) => e.dist === 8));
  sim.tick(s, 0.25);
  assert.ok(s.enemies.every((e) => e.dist === 8), 'quái phải đang đóng băng');
  assert.equal(sim.reviveKnockback(s).ok, false);
});

test('Tốc độ ×1/×2/×3 và Pause', () => {
  for (const speed of [1, 2, 3]) {
    const s = game();
    sim.setSpeed(s, speed);
    for (let i = 0; i < 20; i++) sim.tick(s, 0.1);
    assert.ok(Math.abs(s.time - 2 * speed) < 0.11, `×${speed}: ${s.time}`);
    sim.setPaused(s, true);
    const time = s.time;
    sim.tick(s, 0.1);
    assert.equal(s.time, time);
  }
  const s = game();
  sim.tick(s, NaN);
  sim.tick(s, -5);
  sim.tick(s, Infinity);
  assert.ok(Number.isFinite(s.time) && s.time <= 0.25);
});

function memoryStore(initial) {
  const map = new Map(initial ? [[SAVE_KEY, initial]] : []);
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
}

test('storage: mặc định sạch, migration an toàn với dữ liệu hỏng', () => {
  assert.deepEqual(loadSave(memoryStore()), defaultSave());
  assert.deepEqual(loadSave(memoryStore('{hỏng')), defaultSave());
  assert.deepEqual(loadSave(null), defaultSave());
  for (const junk of [null, 5, 'x', [], { coins: -5, gems: NaN, skins: 'a', settings: 7 }]) {
    assert.deepEqual(migrate(junk), defaultSave());
  }
  const old = migrate({ coins: 50.9, skins: ['a', 'a', 3], bestWave: 12, settings: { sound: false, speed: 3 } });
  assert.equal(old.coins, 50);
  assert.deepEqual(old.skins, ['a']);
  assert.equal(old.bestWave, 12);
  assert.deepEqual(old.settings, { sound: false, music: true, vibration: true, speed: 3, reducedMotion: false, languageOverride: null });
  assert.equal(old.version, '0.1.0');
  assert.equal(old.schema, 5);
});

test('storage: ?debug / ?play / ?seed không ghi đè save; save bản mới hơn được giữ', () => {
  const original = JSON.stringify({ ...defaultSave(), coins: 777 });
  for (const search of ['?debug=1', '?play=1', '?seed=42', '?a=1&seed=']) {
    const store = memoryStore(original);
    assert.ok(isReadOnlySession(search));
    assert.equal(writeSave(store, defaultSave(), search), false);
    assert.equal(store.map.get(SAVE_KEY), original);
  }
  const store = memoryStore(original);
  assert.equal(writeSave(store, { ...defaultSave(), coins: 5 }, ''), true);
  assert.equal(loadSave(store).coins, 5);
  const future = memoryStore(JSON.stringify({ schema: 99, coins: 1 }));
  assert.equal(writeSave(future, defaultSave(), ''), false);
});

// ---- i18n, điều hướng, meta ngoài trận ----

const LOCALE_IDS = ['vi', 'en', 'ja', 'ko', 'zh-CN', 'zh-TW', 'th', 'id', 'es', 'pt', 'fr', 'de'];
const dict = Object.fromEntries(await Promise.all(LOCALE_IDS.map(async (l) => [l, (await import(`../src/i18n/locales/${l}.ts`)).default])));

test('i18n: đúng 12 locale, không có ru, key khớp 100%, không key rỗng, đủ tham số', () => {
  const files = readdirSync(new URL('../src/i18n/locales/', import.meta.url)).map((f) => f.replace('.ts', '')).sort();
  assert.deepEqual(files, [...LOCALE_IDS].sort());
  assert.ok(!files.includes('ru'));
  assert.deepEqual([...LOCALES].sort(), files);
  const keys = Object.keys(dict.vi).sort();
  const slots = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join();
  for (const id of LOCALE_IDS) {
    assert.deepEqual(Object.keys(dict[id]).sort(), keys, id);
    for (const key of keys) {
      assert.ok(dict[id][key].trim(), `${id}.${key} rỗng`);
      assert.equal(slots(dict[id][key]), slots(dict.vi[key]), `${id}.${key} lệch tham số`);
    }
  }
});

test('i18n: dữ liệu game nào cũng có bản dịch', () => {
  const need = [
    ...UNITS.flatMap((u) => [`unit.${u.id}.name`, `unit.${u.id}.desc`]),
    ...ENEMIES.filter((e) => e.kind === 'boss' || e.kind === 'miniboss').map((e) => `enemy.${e.id}`),
    ...BOUNTIES.flatMap((b) => [`bounty.${b.id}.name`, `bounty.${b.id}.desc`]),
    ...Object.keys(AI_PROFILES).map((id) => `ai.${id}`),
  ];
  for (const key of need) assert.ok(dict.vi[key], key);
  for (const unit of UNITS) assert.ok(UNIT_ROLE[unit.id], `thiếu vai trò ${unit.id}`);
});

test('Không hardcode tiếng Việt ngoài file ngôn ngữ (UI và canvas)', () => {
  const vietnamese = /[ăâđêôơưàảãạằắẳẵặầấẩẫậèẻẽẹềếểễệìỉĩịòỏõọồốổỗộờớởỡợùủũụừứửữựỳỷỹỵ]/i;
  const src = new URL('../src/', import.meta.url);
  const files = readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.tsx') || /^(render[\\/](battleCanvas|background|effects)|eventText)/.test(f));
  assert.ok(files.length > 10);
  for (const file of files) {
    const code = readFileSync(new URL(file.replaceAll('\\', '/'), src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const hit = code.split('\n').find((line) => vietnamese.test(line));
    assert.equal(hit, undefined, `${file}: ${hit}`);
  }
});

test('Nhận diện ngôn ngữ: URL → đã lưu → geo → múi giờ → navigator → en', () => {
  const base = { search: '', saved: null, geo: '', timezone: '', languages: [] };
  assert.equal(resolveLocale({ ...base, search: '?country=DE', saved: 'ja', geo: 'VN' }), 'de');
  assert.equal(resolveLocale({ ...base, search: '?lang=zh-TW&country=DE' }), 'zh-TW');
  assert.equal(resolveLocale({ ...base, saved: 'ja', geo: 'VN' }), 'ja');
  assert.equal(resolveLocale({ ...base, saved: 'ru', geo: 'TH' }), 'th');
  assert.equal(resolveLocale({ ...base, geo: 'JP', timezone: 'Europe/Berlin' }), 'ja');
  assert.equal(resolveLocale({ ...base, timezone: 'Asia/Ho_Chi_Minh', languages: ['en-US'] }), 'vi');
  assert.equal(resolveLocale({ ...base, languages: ['ru-RU', 'zh-Hant-HK'] }), 'zh-TW');
  assert.equal(resolveLocale({ ...base, languages: ['ru-RU'] }), 'en');
});

test('/api/geo: trả mã quốc gia từ header CDN, thiếu thì rỗng', async () => {
  const ask = async (headers) => (await geo(new Request('https://x/api/geo', { headers }))).json();
  assert.deepEqual(await ask({ 'x-vercel-ip-country': 'VN' }), { country: 'VN' });
  assert.deepEqual(await ask({ 'cf-ipcountry': 'DE' }), { country: 'DE' });
  assert.deepEqual(await ask({}), { country: '' });
});

test('storage: save cũ nhận rương quà, giữ dữ liệu; link test sảnh không ghi', () => {
  const old = migrate({ version: 1, coins: 9, seenIntro: true });
  assert.equal(old.coins, 9);
  assert.equal(old.seenIntro, true);
  assert.deepEqual(old.chests, defaultSave().chests);
  assert.deepEqual(migrate({ chests: [null, null, null] }).chests, [null, null, null]);
  assert.deepEqual(migrate({ chests: [{ tier: 'x' }, 5] }).chests, [null, null, null]);
  for (const flag of ['entry', 'intro', 'mapDemo', 'chestDemo', 'lang', 'country', 'demoBoard', 'wave', 'debug']) {
    const store = memoryStore();
    assert.equal(writeSave(store, defaultSave(), `?${flag}=1`), false, flag);
    assert.equal(store.map.size, 0);
  }
});

// ---- Lõi Meta (src/game/meta.ts) ----

const fresh = () => ({ ...defaultSave(), chests: [null, null, null] });
const rich = () => {
  const save = fresh();
  save.coins = 10_000_000;
  save.gems = 100_000;
  for (const u of UNITS) save.cardShards[u.id] = 100_000;
  return save;
};
const DAY = '2027-01-01'; // thứ Sáu

test('thẻ bài: đủ 15 cấp, chi phí tăng dần, DPS +5% / +4.5% mỗi cấp', () => {
  for (const unit of UNITS) {
    const save = rich();
    let last = { coins: 0, shards: 0 };
    for (let level = 1; level < 15; level++) {
      const cost = meta.upgradeCardCost(unit.id, level);
      assert.ok(cost.coins > last.coins && cost.shards >= last.shards, `${unit.id} lv${level}`);
      last = cost;
      const before = [save.coins, save.cardShards[unit.id]];
      assert.ok(meta.upgradeCard(save, unit.id, DAY));
      assert.deepEqual([before[0] - save.coins, before[1] - save.cardShards[unit.id]], [cost.coins, cost.shards]);
    }
    assert.equal(save.cardLevels[unit.id], 15);
    assert.equal(meta.upgradeCardCost(unit.id, 15), null);
    assert.equal(meta.upgradeCard(save, unit.id, DAY), false);
    const rate = unit.rarity === 'mythic' ? 0.045 : 0.05;
    assert.ok(Math.abs(meta.cardDps(unit.id, 15) / meta.cardDps(unit.id, 1) - (1 + 14 * rate)) < 1e-9);
  }
});

test('thẻ bài: Thần Thoại nâng được bằng Đá + Xu, thẻ thường thì không', () => {
  const save = fresh();
  save.coins = 1000;
  save.gems = 50;
  assert.equal(meta.upgradeCard(save, 'pebble_sling', DAY, 'gems'), false);
  assert.equal(meta.upgradeCard(save, 'myth_tempest_rook', DAY), false);
  assert.ok(meta.upgradeCard(save, 'myth_tempest_rook', DAY, 'gems'));
  assert.deepEqual([save.gems, save.cardLevels.myth_tempest_rook], [43, 2]);
});

test('sim nhận playerCardLevels: tăng đúng sát thương, chỉ bên Bạn; không truyền thì y hệt bản gốc', () => {
  const shot = (levels) => {
    const s = sim.createGame({ seed: 4, aiEnabled: false, playerCardLevels: levels });
    s.spawnQueue = [];
    sim.spawnEnemy(s, 'sand_crawler').dist = 2;
    for (const side of [s.sides.player, s.sides.ally]) side.board[2] = { unitId: 'chronos_owl', count: 1, cooldown: 0, diceTimer: 0 };
    sim.tick(s, 0.05);
    return { s, mine: s.projectiles.find((p) => p.side === 'player').damage, ally: s.projectiles.find((p) => p.side === 'ally').damage };
  };
  const base = shot(undefined);
  const leveled = shot({ chronos_owl: 11 });
  assert.equal(base.mine, 360);
  assert.equal(leveled.mine, 360 * 1.5);
  assert.equal(leveled.ally, 360);
  assert.equal(base.s.sides.player.cardLevels, undefined);

  const play = (levels) => {
    const s = sim.createGame({ seed: 12, playerCardLevels: levels });
    for (let i = 0; i < 800; i++) {
      if (i % 10 === 0) sim.summon(s, 'player');
      sim.tick(s, 0.25);
    }
    return [s.wave, s.rngState, s.sides.player.coins, s.enemies.length];
  };
  assert.deepEqual(play({}), play(undefined));
});

test('rương: locked → unlocking → ready → mở; tua nhanh, mở ngay bằng Đá', () => {
  const save = fresh();
  save.chests = [{ tier: 'royal', state: 'locked', unlockAt: 0 }, { tier: 'stone', state: 'locked', unlockAt: 0 }, null];
  const t0 = 1_000_000;
  assert.equal(meta.openChest(save, 0, t0, DAY, mulberry32(1)), null);
  assert.equal(meta.instantUnlockCostGems(save.chests[0], t0), 18);
  assert.equal(meta.instantUnlockCostGems(save.chests[1], t0), 2);
  assert.ok(meta.startUnlock(save, 0, t0));
  assert.equal(meta.startUnlock(save, 1, t0), false);
  assert.ok(meta.speedUpUnlock(save, 0, 2 * 3600_000, t0));
  assert.equal(save.chests[0].unlockAt, t0 + 3600_000);
  assert.equal(meta.instantUnlockCostGems(save.chests[0], t0), 6);
  assert.equal(meta.chestState(save.chests[0], t0 + 3600_000), 'ready');
  const bundle = meta.openChest(save, 0, t0 + 3600_000, DAY, mulberry32(2));
  assert.equal(save.chests[0], null);
  assert.equal(save.coins, bundle.coins);
  assert.deepEqual(save.cardShards, bundle.shards);
  assert.equal(save.quests.weekly.w_chest.value, 1);
  assert.equal(meta.instantUnlock(save, 1, t0), save.gems >= 2);
  assert.equal(meta.formatCountdown((42 * 60 + 18) * 1000), '42:18');
});

test('rương: ruột xác định theo PRNG, đa dạng đơn vị, Hoàng Gia chắc có Huyền Thoại và Thần Thoại', () => {
  for (const tier of ['stone', 'jade', 'royal']) {
    for (let seed = 1; seed <= 200; seed++) {
      const bundle = meta.rollChestRewards(tier, mulberry32(seed));
      assert.deepEqual(bundle, meta.rollChestRewards(tier, mulberry32(seed)));
      const ids = Object.keys(bundle.shards);
      assert.equal(ids.length, meta.CHESTS[tier].packs.length, `${tier} ${seed}`);
      const rarities = ids.map(rarityOf);
      if (tier === 'royal') assert.ok(rarities.includes('legendary') && rarities.includes('mythic'));
      const [lo, hi] = meta.CHESTS[tier].coins;
      assert.ok(bundle.coins >= lo && bundle.coins <= hi);
    }
  }
});

test('rương cuối trận: mốc wave 10 / 25 / thắng, kho đầy báo rõ', () => {
  const save = fresh();
  assert.deepEqual(meta.awardChest(save, 9, false), { addedSlot: null, chest: null, trayFull: false });
  assert.equal(meta.awardChest(save, 10, false).chest, 'stone');
  assert.equal(meta.awardChest(save, 24, false).chest, 'stone');
  assert.deepEqual(meta.awardChest(save, 25, false), { addedSlot: 2, chest: 'jade', trayFull: false });
  assert.deepEqual(meta.awardChest(save, 50, true), { addedSlot: null, chest: 'royal', trayFull: true });
});

test('đăng nhập 7 ngày: nhận đúng mốc, chặn lặp, quay vòng, kho đầy không mất rương', () => {
  const save = fresh();
  const day = (n) => `2027-01-${String(n).padStart(2, '0')}`;
  const claims = [];
  for (let n = 1; n <= 7; n++) {
    claims.push(meta.claimLogin(save, day(n), mulberry32(n)));
    assert.equal(meta.claimLogin(save, day(n), mulberry32(n)), null);
    assert.equal(meta.claimLogin(save, day(n - 1), mulberry32(n)), null, 'vặn lùi đồng hồ');
  }
  assert.deepEqual(claims.map((c) => c.day), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(claims[0].bundle.coins, 150);
  assert.equal(claims[1].bundle.gems, 5);
  assert.equal(Object.values(claims[2].bundle.shards).reduce((a, b) => a + b), 15);
  assert.equal(claims[3].award.chest, 'jade');
  assert.deepEqual([claims[4].bundle.coins, claims[4].bundle.gems], [300, 10]);
  assert.equal(Object.values(claims[5].bundle.shards).reduce((a, b) => a + b), 8);
  assert.equal(claims[6].award.chest, 'royal');
  assert.equal(claims[6].bundle.gems, 20);
  assert.equal(meta.loginClaimedDays(save.loginStreak, day(8)), 0);
  assert.equal(meta.claimLogin(save, day(8), mulberry32(8)).day, 1);
  assert.equal(save.loginStreak.cycle, 1);

  const full = fresh();
  full.chests = full.chests.map(() => ({ tier: 'stone', state: 'locked', unlockAt: 0 }));
  full.loginStreak.day = 3;
  const claim = meta.claimLogin(full, DAY, mulberry32(3));
  assert.equal(claim.openedChest, 'jade');
  assert.ok(claim.bundle.coins >= 160 && Object.keys(claim.bundle.shards).length === 4);
});

test('nhiệm vụ: đếm từ SimEvent của Bạn, nhận 1 lần, mốc năng động 30/60/100, sang ngày/tuần mới', () => {
  const save = fresh();
  const events = [
    ...Array.from({ length: 30 }, () => ({ type: 'summon', side: 'player' })),
    { type: 'summon', side: 'ally' },
    ...Array.from({ length: 5 }, () => ({ type: 'merge', side: 'player' })),
    { type: 'forge_mythic', side: 'ally' },
    { type: 'gamble_hit', side: 'player' },
    { type: 'boss_clear', mini: false },
    { type: 'boss_clear', mini: true },
    { type: 'wave_start', wave: 22 },
    { type: 'match_lose', wave: 22 },
  ];
  const delta = meta.questDelta(events);
  assert.deepEqual(delta, { summons: 30, merges: 5, gambles: 1, bosses: 1, wave: 22, matches: 1 });
  assert.equal(meta.questDelta(events, false).matches, undefined);
  meta.bumpQuests(save, DAY, delta);
  assert.equal(save.quests.daily.d_summon.value, 25);
  assert.equal(save.quests.weekly.w_wave.value, 22);
  assert.equal(meta.claimMilestone(save, 30, DAY, mulberry32(1)), null);
  assert.ok(meta.claimQuest(save, 'daily', 'd_play', DAY, mulberry32(1)));
  assert.equal(meta.claimQuest(save, 'daily', 'd_play', DAY, mulberry32(1)), null);
  assert.equal(meta.claimQuest(save, 'daily', 'd_card', DAY, mulberry32(1)), null);
  meta.bumpQuests(save, DAY, { cardOrChest: 1 });
  for (const id of ['d_summon', 'd_merge', 'd_wave', 'd_card']) assert.ok(meta.claimQuest(save, 'daily', id, DAY, mulberry32(2)), id);
  assert.equal(save.quests.dailyPoints, 100);
  assert.ok(meta.hasQuestReward(save, DAY));
  for (const points of [30, 60, 100]) {
    assert.ok(meta.claimMilestone(save, points, DAY, mulberry32(points)));
    assert.equal(meta.claimMilestone(save, points, DAY, mulberry32(points)), null);
  }

  assert.equal(meta.weekKey('2027-01-01'), '2026-12-28');
  assert.equal(meta.weekKey('2027-01-03'), '2026-12-28');
  assert.equal(meta.weekKey('2027-01-04'), '2027-01-04');
  const sunday = meta.questsFor(save.quests, '2027-01-03');
  assert.deepEqual([sunday.dailyPoints, sunday.daily, sunday.weekly.w_wave.value], [0, {}, 22]);
  assert.deepEqual(meta.questsFor(save.quests, '2027-01-04').weekly, {});
  assert.equal(meta.questsFor(save.quests, '2026-12-31'), save.quests);
});

test('thưởng cuối trận: sao, xu, và sau hồi sinh chỉ bù phần chênh', () => {
  const result = { wave: 50, won: true, time: 900, forged: 3, bossKills: 5, revived: false };
  const rewards = meta.calcMatchRewards(result, mulberry32(7));
  assert.deepEqual([rewards.stars, rewards.chestDrop, rewards.baseCoins, rewards.bonusCoins], [3, 'royal', 300, 355]);
  assert.equal(meta.calcMatchRewards({ ...result, revived: true }, mulberry32(7)).stars, 2);
  assert.equal(meta.calcMatchRewards({ ...result, revived: true, time: 2000 }, mulberry32(7)).stars, 1);
  assert.equal(meta.calcMatchRewards({ ...result, won: false }, mulberry32(7)).stars, 0);

  const save = fresh();
  const lost = meta.calcMatchRewards({ ...result, wave: 30, won: false, bossKills: 2 }, mulberry32(7));
  const first = meta.settleMatch(save, lost);
  assert.equal(save.chests[0].tier, 'jade');
  const second = meta.settleMatch(save, rewards, first);
  assert.equal(save.coins, rewards.baseCoins + rewards.bonusCoins);
  assert.equal(save.gems, rewards.gems);
  assert.deepEqual(save.cardShards, rewards.shards);
  assert.equal(save.chests[0].tier, 'royal');
  assert.equal(save.chests[1], null);
  assert.equal(meta.tripleCoins(save, second), 2 * (rewards.baseCoins + rewards.bonusCoins));
  assert.equal(meta.tripleCoins(save, second), 0);
  assert.equal(save.coins, 3 * (rewards.baseCoins + rewards.bonusCoins));

  assert.ok(meta.isNearMiss(40, 'boss_timeout', 80));
  assert.ok(meta.isNearMiss(20, 'overrun', 25));
  assert.ok(meta.isNearMiss(45, 'overrun', null));
  assert.equal(meta.isNearMiss(30, 'overrun', 60), false);
});

test('storage v3: save cũ giữ nguyên, cards cũ thành cấp thẻ; link test meta không ghi', () => {
  const old = migrate({ schema: 2, coins: 88, gems: 4, bestWave: 31, totalClears: 2, seenIntro: true, cards: { pebble_sling: 4, bad: -1 },
    chests: [{ tier: 'jade', state: 'unlocking', unlockAt: 99 }, null, null], dailyGiftDay: DAY });
  assert.deepEqual([old.coins, old.gems, old.bestWave, old.totalClears, old.seenIntro, old.dailyGiftDay], [88, 4, 31, 2, true, DAY]);
  assert.deepEqual(old.cardLevels, { pebble_sling: 4 });
  assert.deepEqual(old.chests[0], { tier: 'jade', state: 'unlocking', unlockAt: 99 });
  assert.deepEqual(old.loginStreak, { day: 0, lastClaimDate: '', cycle: 0 });
  assert.deepEqual(old.quests, meta.emptyQuests());
  assert.equal(old.lastMatchSummary, null);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(old))), old);
  assert.deepEqual(migrate({ cardLevels: { pebble_sling: 99 } }).cardLevels, { pebble_sling: 15 });
  for (const flag of ['cardsDemo', 'loginDemo', 'questsDemo', 'chestOpenDemo', 'winDemo', 'loseDemo', 'pauseDemo']) {
    const store = memoryStore();
    assert.equal(writeSave(store, defaultSave(), `?${flag}=1`), false, flag);
    assert.equal(store.map.size, 0);
  }
});

test('chặng, quà ngày, đổi Đá lấy Xu', () => {
  assert.deepEqual([1, 2, 3, 4].map((s) => stageStatus(s, 23, 0)), ['cleared', 'cleared', 'current', 'locked']);
  assert.equal(stageStatus(1, 10, 0), 'current');
  assert.equal(stageStatus(5, 50, 1), 'cleared');
  assert.equal(currentStage(0, 0), 1);
  const save = defaultSave();
  assert.equal(shop.buyCoins(save, 0), false);
  assert.equal(claimGift(save, '2027-01-01'), true);
  assert.equal(claimGift(save, '2027-01-01'), false);
  assert.equal(claimGift(save, '2026-12-31'), false);
  assert.deepEqual([save.coins, save.gems], [50, 1]);
  assert.equal(shop.buyCoins(save, 0), true);
  assert.deepEqual([save.coins, save.gems], [90, 0]);
});

// ---------------------------------------------------------------- Cửa Hàng, Đặc Quyền, Skin

const T = '2027-01-01';
const wealthy = (extra = {}) => Object.assign(defaultSave(), { gems: 100000, coins: 100000, ...extra });

test('skin: 58 món / 6 nhóm / điểm sưu tập theo bậc; 10 combo giảm 30–40% chỉ chứa skin có thật', () => {
  assert.equal(shop.SKINS.length, 58);
  assert.ok(shop.SKINS.length >= 52);
  assert.deepEqual(shop.SKIN_SLOTS.map((s) => shop.SKINS.filter((x) => x.slot === s).length), [12, 8, 14, 10, 8, 6]);
  assert.equal(new Set(shop.SKINS.map((s) => s.id)).size, 58);
  for (const s of shop.SKINS) {
    const free = s.unlockSource === 'default' && (s.slot === 'mythic' || s.slot === 'frame');
    assert.equal(s.collectorPoints, free ? 0 : { common: 1, rare: 2, epic: 4, legendary: 7 }[s.rarity], s.id);
  }
  for (const unit of shop.MYTHIC_IDS) assert.equal(shop.SKINS.filter((s) => s.slot === 'mythic' && shop.mythicUnitOf(s.id) === unit).length, 2, unit);
  assert.equal(shop.BUNDLES.length, 10);
  for (const b of shop.BUNDLES) {
    assert.ok(b.discount >= 30 && b.discount <= 40, b.id);
    for (const id of b.skins) assert.ok(shop.getSkin(id), id);
  }
});

test('i18n: 58 skin và 10 combo đều có tên và mô tả ở đủ 12 locale', () => {
  for (const id of LOCALE_IDS) {
    for (const s of shop.SKINS) for (const key of [`skin.${s.id}`, `lore.${s.id}`]) assert.ok(dict[id][key]?.trim(), `${id}.${key}`);
    for (const b of shop.BUNDLES) assert.ok(dict[id][`bundle.${b.id}`]?.trim(), `${id}.${b.id}`);
  }
});

test('Thần Thoại & khung: mặc riêng từng Thần Thoại, dùng thử, phối ngẫu nhiên, về mặc định', () => {
  const save = wealthy();
  assert.equal(shop.equip(save, 'myth_tempest_rook_blood', T), false);
  assert.ok(shop.buySkin(save, 'myth_tempest_rook_blood'));
  assert.ok(shop.buySkin(save, 'myth_glacier_king_aurora'));
  assert.ok(shop.equip(save, 'myth_tempest_rook_blood', T));
  assert.ok(shop.equip(save, 'myth_glacier_king_aurora', T));
  assert.deepEqual(shop.activeLoadout(save, T).mythic, { myth_tempest_rook: 'myth_tempest_rook_blood', myth_glacier_king: 'myth_glacier_king_aurora' });
  assert.ok(shop.equip(save, 'myth_tempest_rook', T));
  assert.deepEqual(save.equippedMythicSkin, { myth_glacier_king: 'myth_glacier_king_aurora' });
  assert.ok(shop.startTrial(save, 'myth_dice_sovereign_dragon', T));
  assert.equal(shop.activeLoadout(save, T).mythic.myth_dice_sovereign, 'myth_dice_sovereign_dragon');
  shop.endTrial(save);
  assert.ok(shop.buySkin(save, 'frame_dragon'));
  assert.ok(shop.equip(save, 'frame_dragon', T));
  assert.equal(shop.activeLoadout(save, T).frame, 'frame_dragon');
  assert.equal(shop.buySkin(save, 'frame_galaxy'), false);
  for (let seed = 1; seed < 60; seed++) {
    shop.randomizeEquipped(save, mulberry32(seed), T);
    for (const id of Object.values(save.equippedMythicSkin)) assert.ok(shop.canUse(save, id, T), id);
  }
  shop.resetDefaultSkins(save);
  assert.deepEqual(save.equippedMythicSkin, {});
  assert.equal(save.equippedFrameSkin, 'frame_sandstone');
});

test('storage v5: save v4 giữ nguyên đồ đang mặc, thêm 2 ô mới; dữ liệu Thần Thoại sai bị loại', () => {
  const v4 = { schema: 4, gems: 7, skins: ['dice_cobalt', 'pip_sailor'], equippedDiceSkin: 'dice_cobalt', equippedMascotSkin: 'pip_sailor', collectorClaimed: [6, 14] };
  const old = migrate(v4);
  assert.deepEqual([old.schema, old.gems, old.equippedDiceSkin, old.equippedMascotSkin, old.equippedFrameSkin], [5, 7, 'dice_cobalt', 'pip_sailor', 'frame_sandstone']);
  assert.deepEqual([old.equippedMythicSkin, old.collectorClaimed], [{}, [6, 14]]);
  const bad = migrate({ equippedMythicSkin: { myth_tempest_rook: 'myth_glacier_king_aurora', myth_glacier_king: 'dice_cobalt', x: 'myth_dice_sovereign_dragon' }, equippedFrameSkin: 'dice_ivory' });
  assert.deepEqual([bad.equippedMythicSkin, bad.equippedFrameSkin], [{}, 'frame_sandstone']);
  const good = wealthy({ skins: ['myth_solar_alchemist_moon', 'frame_jade'], equippedMythicSkin: { myth_solar_alchemist: 'myth_solar_alchemist_moon' }, equippedFrameSkin: 'frame_jade' });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(good))), good);
  const store = memoryStore();
  assert.equal(writeSave(store, defaultSave(), '?artGallery=1'), false);
  assert.equal(store.map.size, 0);
});

test('SKU: webPreview khớp bảng giá, SKU lạ bị từ chối, Bỏ QC không gọi quảng cáo', async () => {
  assert.deepEqual([...WEB_SKUS].sort(), shop.PRODUCTS.map((p) => p.sku).sort());
  const logs = [];
  const adapter = createWebPreviewAdapter((m) => logs.push(m));
  assert.equal((await adapter.purchase('monthly_vip')).ok, true);
  assert.equal((await adapter.purchase('free_money')).ok, false);
  logs.length = 0;
  assert.equal((await watchAd(adapter, 'chest_speedup', true)).rewarded, true);
  assert.equal(logs.length, 0);
});

test('10 combo: mua, trừ trùng, chặn mua lại, mặc cả bộ', () => {
  for (const bundle of shop.BUNDLES) {
    const save = wealthy();
    assert.equal(shop.bundlePrice(save, bundle.id), bundle.price);
    assert.equal(shop.equipCombo(save, bundle.id, T), false);
    const part = wealthy({ skins: [bundle.skins[0]] });
    const reduced = shop.bundlePrice(part, bundle.id);
    assert.ok(reduced > 0 && reduced < bundle.price, bundle.id);
    assert.ok(shop.applyPurchase(save, bundle.id, T));
    assert.ok(shop.isComboFullyOwned(save, bundle.id));
    assert.equal(shop.bundlePrice(save, bundle.id), 0);
    assert.equal(shop.applyPurchase(save, bundle.id, T), false);
    assert.equal(save.goldenKeys, bundle.keys);
    assert.ok(shop.equipCombo(save, bundle.id, T));
    assert.ok(shop.isComboFullyEquipped(save, bundle.id, T));
  }
});

test('tủ đồ: phối ngẫu nhiên chỉ bốc đồ dùng được, mặc định trả đủ mọi ô', () => {
  const save = wealthy();
  assert.ok(shop.buySkin(save, 'dice_cobalt'));
  assert.equal(shop.buySkin(save, 'dice_cobalt'), false);
  assert.equal(shop.buySkin(save, 'dice_royal_crown'), false);
  assert.equal(shop.equip(save, 'dice_obsidian', T), false);
  for (let seed = 1; seed < 60; seed++) {
    shop.randomizeEquipped(save, mulberry32(seed), T);
    const { mythic, ...single } = shop.activeLoadout(save, T);
    for (const id of [...Object.values(single), ...Object.values(mythic)]) assert.ok(shop.canUse(save, id, T), id);
  }
  shop.resetDefaultSkins(save);
  assert.deepEqual(shop.activeLoadout(save, T), { ...shop.DEFAULT_SKINS, mythic: {} });
});

test('dùng thử: phủ lên đồ đang mặc, hết sau 1 trận, không ghi đè', () => {
  const save = wealthy({ skins: ['dice_cobalt'] });
  shop.equip(save, 'dice_cobalt', T);
  assert.ok(shop.startTrial(save, 'dice_obsidian', T));
  assert.equal(shop.activeLoadout(save, T).dice, 'dice_obsidian');
  assert.equal(save.equippedDiceSkin, 'dice_cobalt');
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(save))).trialSkin, 'dice_obsidian');
  shop.endTrial(save);
  assert.equal(shop.activeLoadout(save, T).dice, 'dice_cobalt');
  assert.equal(shop.owns(save, 'dice_obsidian'), false);
});

test('điểm sưu tập và 9 mốc thưởng chỉ nhận 1 lần', () => {
  const save = wealthy({ gems: 0 });
  assert.equal(shop.collectorPoints(save), 4);
  assert.equal(shop.claimCollector(save, 6), false);
  save.skins = shop.SKINS.map((s) => s.id);
  assert.equal(shop.collectorPoints(save), 242);
  save.skins = save.skins.filter((id) => id !== 'frame_galaxy');
  assert.equal(shop.collectorPoints(save), 235);
  for (const step of shop.COLLECTOR_TRACK) {
    assert.ok(shop.claimCollector(save, step.points));
    assert.equal(shop.claimCollector(save, step.points), false);
  }
  assert.ok(shop.owns(save, 'frame_galaxy'));
  assert.equal(shop.collectorFrame(save), 3);
});

test('Thẻ Tháng: quà ngay, +60 Đá/ngày, ×3, Auto-Queue, hết hạn thu hồi Pip mượn', () => {
  const save = defaultSave();
  assert.ok(shop.applyPurchase(save, 'monthly_vip', T));
  assert.deepEqual([save.gems, save.goldenKeys, shop.monthlyDaysLeft(save, T)], [300, 2, 30]);
  assert.deepEqual(shop.perksOf(save, T).speeds, [1, 2, 3]);
  const got = shop.claimPerk(save, 'monthly', T, mulberry32(1));
  assert.deepEqual([got.gems, got.coins], [60, 250]);
  assert.equal(shop.claimPerk(save, 'monthly', T, mulberry32(1)), null);
  assert.equal(shop.claimPerk(save, 'monthly', '2026-12-31', mulberry32(1)), null, 'vặn lùi đồng hồ');
  assert.ok(shop.claimPerk(save, 'monthly', '2027-01-02', mulberry32(1)));

  assert.equal(shop.owns(save, 'pip_emperor'), false);
  assert.ok(shop.equip(save, 'pip_emperor', T));
  assert.equal(shop.activeLoadout(save, '2027-01-30').mascot, 'pip_emperor');
  assert.equal(shop.activeLoadout(save, '2027-01-31').mascot, 'pip_explorer');
  assert.deepEqual(shop.perksOf(save, '2027-01-31').speeds, [1]);

  // Gia hạn khi còn hạn thì cộng nối.
  assert.ok(shop.applyPurchase(save, 'monthly_vip', T));
  assert.equal(shop.monthlyDaysLeft(save, T), 60);

  save.chests = [{ tier: 'stone', state: 'locked', unlockAt: 0 }, { tier: 'jade', state: 'locked', unlockAt: 0 }, null];
  assert.ok(shop.autoQueue(save, 1000, T));
  assert.equal(save.chests[0].state, 'unlocking');
  assert.equal(shop.autoQueue(save, 2000, T), false);
  // Rương 1 xong từ lâu: rương 2 tính giờ nối từ lúc rương 1 xong.
  const doneAt = save.chests[0].unlockAt;
  assert.ok(shop.autoQueue(save, doneAt + 5000, T));
  assert.equal(save.chests[0].state, 'ready');
  assert.equal(save.chests[1].unlockAt, doneAt + meta.CHESTS.jade.duration);
  assert.equal(shop.autoQueue(defaultSave(), 0, T), false);
});

test('Bảo hiểm Gamble: hoàn 1 Đá cho lượt xịt đầu tiên mỗi ngày, không đụng tỷ lệ trúng', () => {
  const save = wealthy({ monthlyUntil: '2099-01-01' });
  assert.equal(shop.insuranceLeft(save, T), 1);
  const run = (insurance) => {
    const state = sim.createGame({ seed: 11, aiEnabled: false, insurance });
    state.sides.player.stones = 40;
    const events = [];
    for (let i = 0; i < 20; i++) {
      sim.gamble(state, 'player', 'risky');
      events.push(...sim.drainEvents(state));
    }
    return { state, events };
  };
  const plain = run(0);
  const insured = run(1);
  assert.equal(insured.state.sides.player.stones, plain.state.sides.player.stones + 1);
  assert.equal(insured.events.filter((e) => e.refund).length, 1);
  assert.equal(insured.events.find((e) => e.type === 'gamble_miss').refund, true);
  assert.deepEqual(insured.events.map((e) => e.type), plain.events.map((e) => e.type));
  shop.spendInsurance(save, T);
  assert.equal(shop.insuranceLeft(save, T), 0);
  assert.equal(shop.insuranceLeft(save, '2027-01-02'), 1);
});

test('Bỏ QC: ×2, -15% giờ rương, -20% làm mới Chợ, +40 Đá/ngày, mua 1 lần', () => {
  const save = wealthy();
  assert.ok(shop.applyPurchase(save, 'no_ads_vip', T));
  assert.equal(shop.applyPurchase(save, 'no_ads_vip', T), false);
  const p = shop.perksOf(save, T);
  assert.deepEqual([p.speeds, p.refreshCost], [[1, 2], p.refreshCost]);
  assert.equal(shop.perksOf(wealthy(), T).refreshCost, 20);
  assert.equal(p.refreshCost, 16);
  assert.equal(shop.claimPerk(save, 'noads', T, mulberry32(1)).gems, 40);
  save.chests = [{ tier: 'jade', state: 'locked', unlockAt: 0 }, null, null];
  save.perkPoints = 0;
  assert.equal(shop.perksOf(save, T).chestFactor, 0.85);
  meta.startUnlock(save, 0, 0, shop.perksOf(save, T).chestFactor);
  assert.equal(save.chests[0].unlockAt, 60 * 60_000 * 0.85);
});

test('Huy Hiệu Lv.1–6: mốc điểm, quyền lợi, sàn giờ rương, chìa mỗi ngày, skin Lv.6', () => {
  const at = (perkPoints, extra) => wealthy({ perkPoints, ...extra });
  assert.deepEqual([0, 49, 50, 150, 350, 700, 1200, 2200].map((n) => shop.badgeLevel(n)), [0, 0, 1, 2, 3, 4, 5, 6]);
  assert.equal(shop.perksOf(at(50), T).coinBonus, 10);
  assert.equal(shop.perksOf(at(150), T).freeRefreshes, 2);
  assert.equal(shop.perksOf(at(350), T).chestFactor, 0.9);
  assert.deepEqual(shop.perksOf(at(700), T).speeds, [1, 2, 3]);
  assert.equal(shop.perksOf(at(700), T).coinBonus, 20);
  assert.equal(shop.perksOf(at(1200), T).dailyKeys, 1);
  assert.equal(shop.perksOf(at(1200, { monthlyUntil: '2099-01-01' }), T).insurance, 2);
  const six = shop.perksOf(at(2200, { purchases: ['no_ads_vip'] }), T);
  assert.deepEqual([six.dailyKeys, six.marketDiscount, six.chestFactor], [2, 0.1, 0.75]);
  assert.ok(six.chestFactor >= shop.CHEST_TIME_FLOOR);

  const save = at(2200);
  assert.equal(shop.claimPerk(save, 'keys', T, mulberry32(1)).keys, 2);
  assert.equal(shop.claimPerk(save, 'keys', T, mulberry32(1)), null);
  assert.ok(shop.claimPerk(save, 'weekly', T, mulberry32(1)));
  assert.equal(shop.claimPerk(save, 'weekly', '2027-01-02', mulberry32(1)), null);
  assert.ok(shop.claimPerk(save, 'weekly', '2027-01-04', mulberry32(1)));

  const climbing = wealthy({ perkPoints: 2199 });
  shop.onQuestClaimed(climbing, 'daily');
  assert.ok(shop.owns(climbing, shop.BADGE_SKIN));
  const free = defaultSave();
  for (let day = 0; day < 22; day++) {
    for (let q = 0; q < 5; q++) shop.onQuestClaimed(free, 'daily');
    shop.onLoginClaimed(free);
  }
  assert.ok(shop.badgeLevel(free.perkPoints) >= 2, 'người chơi miễn phí lên được Lv.2');
});

test('thưởng trận cộng % đặc quyền, không đụng Đá và mảnh', () => {
  const rewards = meta.calcMatchRewards({ wave: 30, won: false, time: 500, forged: 0, bossKills: 2, revived: false }, mulberry32(1));
  const boosted = shop.boostRewards(rewards, 40);
  const base = rewards.baseCoins + rewards.bonusCoins;
  assert.equal(boosted.baseCoins + boosted.bonusCoins, base + Math.round(base * 0.4));
  assert.deepEqual([boosted.gems, boosted.shards], [rewards.gems, rewards.shards]);
});

test('Chìa Khóa Vàng mở rương tức thì', () => {
  const save = wealthy({ goldenKeys: 1 });
  save.chests = [{ tier: 'royal', state: 'locked', unlockAt: 0 }, { tier: 'stone', state: 'locked', unlockAt: 0 }, null];
  assert.ok(shop.spendKey(save, 0, 5));
  assert.equal(save.chests[0].state, 'ready');
  assert.equal(shop.spendKey(save, 1, 5), false);
  assert.ok(meta.openChest(save, 0, 5, T, mulberry32(1)));
  assert.ok(shop.buyKey(save));
  assert.equal(save.goldenKeys, 1);
});

test('Vé Mùa 20 mốc: điểm +15% khi có vé, Nhận Tất Cả, skin mốc 10 & 20', () => {
  const save = defaultSave();
  shop.addPassXp(save, 100);
  assert.equal(save.passXp, 100);
  assert.ok(shop.claimPass(save, mulberry32(1)));
  assert.equal(shop.claimPass(save, mulberry32(1)), null);
  assert.equal(shop.canClaimPass(save, 1, true), false);
  assert.ok(shop.applyPurchase(save, 'dice_pass', T));
  shop.addPassXp(save, 100);
  assert.equal(save.passXp, 215);
  save.passXp = 2000;
  const keys = save.goldenKeys;
  const gain = shop.claimPass(save, mulberry32(2));
  assert.deepEqual(gain.skins, ['fx_stardust', 'dice_royal_crown']);
  assert.equal(save.goldenKeys - keys, 6);
  assert.equal(save.passClaimed.length, 40);
  assert.equal(shop.anyPassClaimable(save), false);
  assert.equal(shop.perksOf(save, T).freeRefreshes, 3, "Vé Mùa +1 và Huy Hiệu Lv.2 +1");

  const owned = wealthy({ passXp: 1000, purchases: ['dice_pass'], skins: ['fx_stardust'] });
  const gems = owned.gems;
  shop.claimPass(owned, mulberry32(3), { tier: 10, gold: true });
  assert.equal(owned.gems, gems + 420);
});

test('Rương Pity: chắc chắn nổ Huyền Thoại ở lần 10 và Thần Thoại ở lần 20', () => {
  const rarity = (id) => UNITS.find((u) => u.id === id).rarity;
  const save = wealthy();
  const never = () => 0.999;
  for (let i = 1; i <= 40; i++) {
    const got = shop.buyGacha(save, 'mythic', T, never);
    const kinds = Object.keys(got.shards).map(rarity);
    assert.equal(kinds.includes('legendary'), i % 10 === 0, `lần ${i}`);
    assert.equal(kinds.includes('mythic'), i % 20 === 0, `lần ${i}`);
  }
  assert.equal(save.gems >= 0, true);
  assert.equal(shop.buyGacha(defaultSave(), 'silver', T, never), null);
});

test('Chợ Ngày: 6 ô xác định theo ngày, mua 1 lần, lượt miễn phí, giảm giá', () => {
  const save = wealthy();
  const offers = shop.marketOffers(save, T);
  assert.equal(offers.length, 6);
  assert.deepEqual(shop.marketOffers(save, T), offers);
  assert.notDeepEqual(shop.marketOffers(save, '2027-01-02'), offers);
  assert.ok(shop.buyOffer(save, 0, T));
  assert.equal(shop.buyOffer(save, 0, T), false);
  assert.equal(shop.freeRefreshLeft(save, T), 1);
  const gems = save.gems;
  assert.ok(shop.refreshMarket(save, T));
  assert.equal(save.gems, gems);
  assert.ok(shop.refreshMarket(save, T));
  assert.equal(save.gems, gems - 20);
  assert.equal(shop.freeRefreshLeft(save, '2027-01-02'), 1);
  const vip = wealthy({ perkPoints: 2200 });
  assert.equal(shop.marketOffers(vip, T)[5].price, 63);
});

test('gói nạp: Khởi Đầu 2 mở sau gói 1, Đá ×2 lần đầu, cộng điểm huy hiệu', () => {
  const save = defaultSave();
  assert.equal(shop.canPurchase(save, 'starter_2'), false);
  assert.ok(shop.applyPurchase(save, 'starter_1', T));
  assert.equal(shop.applyPurchase(save, 'starter_1', T), false);
  assert.ok(shop.canPurchase(save, 'starter_2'));
  assert.equal(save.perkPoints, 29);
  const gems = save.gems;
  shop.applyPurchase(save, 'gems_s', T);
  shop.applyPurchase(save, 'gems_s', T);
  assert.equal(save.gems - gems, 240 + 120);
});

test('storage: save cũ giữ nguyên và nhận trường Shop mặc định; link test Shop không ghi', () => {
  const old = migrate({ schema: 3, coins: 10, gems: 5, cardLevels: { pebble_sling: 3 }, seenIntro: true, equippedDiceSkin: 'pip_sailor' });
  assert.deepEqual([old.coins, old.gems, old.cardLevels.pebble_sling, old.goldenKeys, old.equippedDiceSkin], [10, 5, 3, 0, 'dice_ivory']);
  const full = wealthy({ goldenKeys: 3, skins: ['dice_cobalt'], equippedDiceSkin: 'dice_cobalt', claims: { monthly: T }, passClaimed: ['f1'] });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(full))), full);
  for (const flag of ['shopTab', 'vipDemo', 'passDemo', 'wardrobe', 'loadout']) {
    const store = memoryStore();
    assert.equal(writeSave(store, defaultSave(), `?${flag}=1`), false, flag);
    assert.equal(store.map.size, 0);
  }
});
