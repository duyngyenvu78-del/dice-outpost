// Unit test lõi game, chạy thẳng trên Node (type stripping có sẵn, không cần thêm công cụ).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { BOUNTIES } from '../src/game/bounties.ts';
import { mulberry32 } from '../src/game/rng.ts';
import { RECIPES, recipeProgress } from '../src/game/recipes.ts';
import * as sim from '../src/game/sim.ts';
import { AI_PROFILES, aiThink } from '../src/game/ai.ts';
import * as loot from '../src/ui/loot.ts';
import { addRelicShards } from '../src/game/relics.ts';
import { defaultSave, isReadOnlySession, loadSave, migrate, writeSave, SAVE_KEY } from '../src/storage.ts';
import { UNITS } from '../src/game/units.ts';
import { ENEMIES } from '../src/game/waves.ts';
import geo from '../api/geo.ts';
import { sampleCombat } from '../src/audio/battleSfx.ts';
import { LOOP_STEPS, notesAt } from '../src/audio/bgm.ts';
import { resolveLocale } from '../src/i18n/detect.ts';
import { LOCALES } from '../src/i18n/index.ts';
import * as meta from '../src/game/meta.ts';
import * as shop from '../src/game/shop.ts';
import * as outpost from '../src/game/outpost.ts';
import * as fund from '../src/game/fund.ts';
import * as relics from '../src/game/relics.ts';
import * as events from '../src/game/events.ts';
import * as daily from '../src/meta/daily.ts';
import { WEB_SKUS, createWebPreviewAdapter } from '../src/adapters/webPreview.ts';
import { createHtml5PortalAdapter } from '../src/adapters/html5Portal.ts';
import { createAndroidPlayAdapter } from '../src/adapters/android.ts';
import { applyPaid, applyRestore, watchAd, INTERSTITIAL_COOLDOWN_MS, betweenMatches } from '../src/ui/purchase.ts';
import * as f2p from '../src/game/f2p.ts';
import * as stages from '../src/game/stages.ts';
import * as bazaar from '../src/game/bazaar.ts';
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
  assert.deepEqual(old.settings, { sound: false, music: true, muted: false, vibration: true, speed: 3, reducedMotion: false, languageOverride: null });
  assert.equal(old.version, '0.1.0');
  assert.equal(old.schema, 10);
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

test('storage: save chưa có rương nhận Chìa quà; link test sảnh không ghi', () => {
  const old = migrate({ version: 1, coins: 9, seenIntro: true });
  assert.deepEqual([old.coins, old.seenIntro, old.notice], [9, true, 0]);
  assert.deepEqual([old.keys, old.spins], [{ stone: 1, jade: 0, royal: 0 }, 2]);
  assert.deepEqual(migrate({ chests: [null, null, null] }).keys, { stone: 0, jade: 0, royal: 0 });
  assert.deepEqual(migrate({ chests: [{ tier: 'x' }, 5] }).keys, { stone: 0, jade: 0, royal: 0 });
  assert.deepEqual(defaultSave().keys, { stone: 1, jade: 0, royal: 0 });
  for (const flag of ['entry', 'intro', 'mapDemo', 'chestDemo', 'lang', 'country', 'demoBoard', 'wave', 'debug', 'wheelDemo', 'vaultDemo', 'relicsDemo', 'fundDemo', 'eventDemo']) {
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

test('Instant Key Vault: có Chìa là mở ngay, không đếm giờ', () => {
  const save = fresh();
  save.keys = { stone: 1, jade: 2, royal: 0 };
  assert.equal(meta.openKey(save, 'royal', DAY, mulberry32(1)), null);
  const got = meta.openKey(save, 'jade', DAY, mulberry32(1));
  assert.ok(got.coins >= 160 && Object.keys(got.shards).length === 4);
  assert.deepEqual(save.keys, { stone: 1, jade: 1, royal: 0 });
  assert.equal(save.coins, got.coins);
  assert.ok(meta.openKey(save, 'stone', DAY, mulberry32(2)));
  assert.equal(meta.openKey(save, 'stone', DAY, mulberry32(2)), null);
});

test('ấn: ruột xác định theo PRNG, đa dạng đơn vị, Hoàng Gia chắc có Huyền Thoại và Thần Thoại', () => {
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

test('Chìa cuối trận: mốc wave 10 / 25 / thắng, không giới hạn ô', () => {
  assert.deepEqual([9, 10, 24, 25].map((w) => meta.chestForResult(w, false)), [null, 'stone', 'stone', 'jade']);
  assert.equal(meta.chestForResult(50, true), 'royal');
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
  assert.deepEqual(claims[3].bundle.keys, { jade: 1 });
  assert.deepEqual([claims[4].bundle.coins, claims[4].bundle.gems], [300, 10]);
  assert.equal(Object.values(claims[5].bundle.shards).reduce((a, b) => a + b), 8);
  assert.deepEqual(claims[6].bundle.keys, { royal: 1 });
  assert.equal(claims[6].bundle.gems, 20);
  assert.equal(meta.loginClaimedDays(save.loginStreak, day(8)), 0);
  assert.equal(meta.claimLogin(save, day(8), mulberry32(8)).day, 1);
  assert.equal(save.loginStreak.cycle, 1);

  assert.equal(save.keys.jade, 1);
  assert.ok(save.spins >= 3);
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
  assert.equal(save.keys.jade, 1);
  const second = meta.settleMatch(save, rewards, first);
  assert.equal(save.coins, rewards.baseCoins + rewards.bonusCoins);
  assert.equal(save.gems, rewards.gems);
  assert.deepEqual(save.cardShards, rewards.shards);
  assert.deepEqual(save.keys, { stone: 1, jade: 0, royal: 1 }, 'đổi Chìa bậc cao, không cộng đôi');
  assert.equal(save.spins, 2 + rewards.spins);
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
  assert.deepEqual([old.keys.jade, old.notice], [1, 1]);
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

test('skin: 73 món / 6 nhóm / điểm sưu tập theo bậc; 13 combo giảm 30–40% chỉ chứa skin có thật', () => {
  assert.equal(shop.SKINS.length, 73);
  assert.ok(shop.SKINS.length >= 52);
  assert.deepEqual(shop.SKIN_SLOTS.map((s) => shop.SKINS.filter((x) => x.slot === s).length), [15, 9, 17, 11, 10, 11]);
  assert.equal(new Set(shop.SKINS.map((s) => s.id)).size, 73);
  for (const s of shop.SKINS) {
    const free = s.unlockSource === 'default' && (s.slot === 'mythic' || s.slot === 'frame');
    assert.equal(s.collectorPoints, free ? 0 : { common: 1, rare: 2, epic: 4, legendary: 7 }[s.rarity], s.id);
  }
  for (const unit of shop.MYTHIC_IDS) assert.equal(shop.SKINS.filter((s) => s.slot === 'mythic' && shop.mythicUnitOf(s.id) === unit).length, unit === 'myth_tempest_rook' || unit === 'myth_solar_alchemist' ? 3 : 2, unit);
  assert.equal(shop.BUNDLES.length, 13);
  for (const b of shop.BUNDLES) {
    assert.ok(b.discount >= 30 && b.discount <= 40, b.id);
    for (const id of b.skins) assert.ok(shop.getSkin(id), id);
  }
});

test('i18n: 73 skin và 13 combo đều có tên và mô tả ở đủ 12 locale', () => {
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
  assert.deepEqual([old.schema, old.gems, old.equippedDiceSkin, old.equippedMascotSkin, old.equippedFrameSkin], [10, 7, 'dice_cobalt', 'pip_sailor', 'frame_sandstone']);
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
  assert.equal((await watchAd(adapter, 'between_matches', true)).rewarded, true);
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
    assert.equal(save.keys.jade, bundle.keys);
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
  assert.equal(shop.collectorPoints(save), 330);
  save.skins = save.skins.filter((id) => id !== 'frame_galaxy');
  assert.equal(shop.collectorPoints(save), 323);
  for (const step of shop.COLLECTOR_TRACK) {
    assert.ok(shop.claimCollector(save, step.points));
    assert.equal(shop.claimCollector(save, step.points), false);
  }
  assert.ok(shop.owns(save, 'frame_galaxy'));
  assert.equal(shop.collectorFrame(save), 3);
});

test('Thẻ Tuần & Thẻ Tháng: quà ngay, quà ngày, tốc độ, % Xu, hết hạn thu hồi', () => {
  const save = defaultSave();
  assert.ok(shop.applyPurchase(save, 'weekly_pass', T));
  assert.deepEqual([save.gems, shop.weeklyDaysLeft(save, T), shop.perksOf(save, T).coinBonus], [100, 7, 10]);
  const week = shop.claimPerk(save, 'weekly', T);
  assert.deepEqual([week.gems, week.spins], [30, 1]);
  assert.equal(shop.claimPerk(save, 'weekly', T), null);
  assert.equal(shop.claimPerk(save, 'weekly', '2026-12-31'), null, 'vặn lùi đồng hồ');
  assert.equal(shop.perksOf(save, '2027-01-08').weekly, false);

  const vip = defaultSave();
  assert.ok(shop.applyPurchase(vip, 'monthly_vip', T));
  assert.deepEqual([vip.gems, shop.monthlyDaysLeft(vip, T), shop.perksOf(vip, T).coinBonus], [300, 30, 20]);
  assert.deepEqual(shop.perksOf(vip, T).speeds, [1, 2, 3]);
  const got = shop.claimPerk(vip, 'monthly', T);
  assert.deepEqual([got.gems, got.keys.stone], [60, 1]);
  assert.equal(shop.owns(vip, 'pip_emperor'), false);
  assert.ok(shop.equip(vip, 'pip_emperor', T));
  assert.equal(shop.activeLoadout(vip, '2027-01-30').mascot, 'pip_emperor');
  assert.equal(shop.activeLoadout(vip, '2027-01-31').mascot, 'pip_explorer');
  assert.ok(shop.applyPurchase(vip, 'monthly_vip', T));
  assert.equal(shop.monthlyDaysLeft(vip, T), 60);
});

test('Thẻ Hoàng Gia Vĩnh Viễn: Đá, Vé/ngày, ×3, Chợ -15%, dùng thử 1 lần/ngày, khung riêng', () => {
  const save = defaultSave();
  assert.ok(shop.applyPurchase(save, 'lifetime_charter', T));
  assert.equal(shop.applyPurchase(save, 'lifetime_charter', T), false);
  assert.equal(save.gems, 800);
  assert.ok(shop.owns(save, 'frame_charter'));
  const p = shop.perksOf(save, '2030-01-01');
  assert.deepEqual([p.speeds, p.marketDiscount, p.charter], [[1, 2, 3], 0.15, true]);
  assert.equal(shop.claimPerk(save, 'charter', T).spins, 2);
  assert.ok(shop.freeTrial(save, 'dice_obsidian', T));
  assert.ok(shop.startTrial(save, 'dice_obsidian', T));
  assert.equal(shop.freeTrial(save, 'dice_obsidian', T), false);
  assert.ok(shop.freeTrial(save, 'dice_obsidian', '2027-01-02'));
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

test('Bỏ QC: ×2, -20% làm mới Chợ, +40 Đá/ngày, mua 1 lần', () => {
  const save = wealthy();
  assert.ok(shop.applyPurchase(save, 'no_ads_vip', T));
  assert.equal(shop.applyPurchase(save, 'no_ads_vip', T), false);
  const p = shop.perksOf(save, T);
  assert.deepEqual([p.speeds, p.refreshCost, p.level], [[1, 2], 16, 2]);
  assert.equal(shop.claimPerk(save, 'noads', T).gems, 40);
});

test('Patron Rank 1–8: mốc điểm, quyền lợi thụ động, thưởng bậc nhận 1 lần', () => {
  const at = (perkPoints, extra) => wealthy({ perkPoints, ...extra });
  assert.deepEqual([0, 29, 30, 100, 250, 500, 900, 1500, 2400, 3600, 9999].map(shop.patronRank), [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8]);
  assert.equal(shop.perksOf(at(100), T).freeRefreshes, 2);
  assert.equal(shop.perksOf(at(250), T).coinBonus, 10);
  assert.deepEqual(shop.perksOf(at(500), T).speeds, [1, 2, 3]);
  assert.equal(shop.perksOf(at(900), T).patronSpins, 1);
  assert.equal(shop.perksOf(at(1500), T).insurance, 1);
  assert.deepEqual([shop.perksOf(at(2400), T).patronSpins, shop.perksOf(at(2400), T).coinBonus], [2, 20]);
  assert.equal(shop.perksOf(at(3600), T).marketDiscount, 0.1);

  const save = at(3600, { skins: [] });
  for (let rank = 1; rank <= 8; rank++) {
    assert.ok(shop.claimPatron(save, rank), `bậc ${rank}`);
    assert.equal(shop.claimPatron(save, rank), null);
  }
  assert.ok(shop.owns(save, shop.BADGE_SKIN) && shop.owns(save, shop.PATRON_SKIN));
  assert.equal(shop.claimPatron(defaultSave(), 1), null);
  assert.equal(shop.claimPerk(save, 'patron', T).spins, 2);
  assert.deepEqual(shop.claimPerk(save, 'chest', T).keys, { stone: 1 });
  assert.equal(shop.claimPerk(save, 'chest', '2027-01-02'), null);
  assert.ok(shop.claimPerk(save, 'chest', '2027-01-04'));

  const free = defaultSave();
  for (let day = 0; day < 22; day++) {
    for (let q = 0; q < 5; q++) shop.onQuestClaimed(free, 'daily');
    shop.onLoginClaimed(free);
  }
  assert.ok(shop.patronRank(free.perkPoints) >= 2, 'người chơi miễn phí lên được Bậc 2');
});

test('thưởng trận cộng % đặc quyền, không đụng Đá và mảnh', () => {
  const rewards = meta.calcMatchRewards({ wave: 30, won: false, time: 500, forged: 0, bossKills: 2, revived: false }, mulberry32(1));
  const boosted = shop.boostRewards(rewards, 40);
  const base = rewards.baseCoins + rewards.bonusCoins;
  assert.equal(boosted.baseCoins + boosted.bonusCoins, base + Math.round(base * 0.4));
  assert.deepEqual([boosted.gems, boosted.shards], [rewards.gems, rewards.shards]);
});

test('migration: 3 hộc rương cũ và Chìa Khóa Vàng đổi thành Chìa Ấn, không mất đồ', () => {
  const old = { schema: 5, coins: 500, gems: 60, goldenKeys: 3, perkPoints: 120, skins: ['dice_cobalt'], purchases: ['no_ads_vip'],
    chests: [{ tier: 'royal', state: 'ready', unlockAt: 0 }, { tier: 'jade', state: 'unlocking', unlockAt: 9e12 }, { tier: 'stone', state: 'locked', unlockAt: 0 }] };
  const save = migrate(old);
  assert.deepEqual(save.keys, { stone: 1, jade: 4, royal: 1 });
  assert.equal(save.notice, 6);
  assert.deepEqual([save.coins, save.gems, save.perkPoints, save.skins, save.purchases], [500, 60, 120, ['dice_cobalt'], ['no_ads_vip']]);
  assert.equal('chests' in save, false);
  const again = migrate(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(again, save, 'chạy lại không nhân đôi');
});

test('Vé Mùa 30 mốc + 10 mốc Cao Cấp: điểm +15%, Nhận Tất Cả, skin mốc 10 & 20', () => {
  const save = defaultSave();
  shop.addPassXp(save, 100);
  assert.equal(save.passXp, 100);
  assert.ok(shop.claimPass(save, mulberry32(1)));
  assert.equal(shop.claimPass(save, mulberry32(1)), null);
  assert.equal(shop.canClaimPass(save, 1, true), false);
  assert.ok(shop.applyPurchase(save, 'dice_pass', T));
  shop.addPassXp(save, 100);
  assert.equal(save.passXp, 215);
  save.passXp = 4000;
  assert.equal(shop.passTier(save), 30);
  const gain = shop.claimPass(save, mulberry32(2));
  assert.deepEqual(gain.skins, ['fx_stardust', 'dice_royal_crown']);
  assert.equal(save.passClaimed.length, 60);
  assert.equal(shop.anyPassClaimable(save), false);

  assert.ok(shop.applyPurchase(save, 'dice_pass_plus', T));
  assert.ok(shop.owns(save, 'frame_season'));
  assert.equal(shop.passTier(save), 40);
  assert.ok(shop.claimPass(save, mulberry32(3)));
  assert.equal(save.passClaimed.length, 80);
  const plus = defaultSave();
  assert.ok(shop.applyPurchase(plus, 'dice_pass_plus', T));
  assert.ok(shop.hasPass(plus));
  assert.equal(shop.applyPurchase(plus, 'dice_pass', T), false);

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

test('Chợ Ngày: 8 ô xác định theo ngày, mua 1 lần, lượt miễn phí, giảm giá', () => {
  const save = wealthy();
  const offers = shop.marketOffers(save, T);
  assert.equal(offers.length, 8);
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
  const vip = wealthy({ perkPoints: 3600 });
  assert.equal(shop.marketOffers(vip, T)[5].price, 63);
  assert.equal(shop.marketOffers(wealthy({ purchases: ['lifetime_charter'] }), T)[5].price, 60);
});

test('gói nạp: Khởi Đầu 3 bậc mở tuần tự, Đá ×2 lần đầu, cộng điểm Hội Viên', () => {
  const save = defaultSave();
  assert.deepEqual(['starter_1', 'starter_2', 'starter_3'].map((sku) => shop.getProduct(sku).price), [19000, 49000, 99000]);
  assert.equal(shop.canPurchase(save, 'starter_2', T), false);
  assert.ok(shop.applyPurchase(save, 'starter_1', T));
  assert.equal(shop.applyPurchase(save, 'starter_1', T), false);
  assert.equal(save.perkPoints, 19);
  assert.equal(shop.canPurchase(save, 'starter_3', T), false);
  assert.ok(shop.applyPurchase(save, 'starter_2', T));
  assert.ok(shop.applyPurchase(save, 'starter_3', T));
  assert.deepEqual([save.gems, save.spins, save.keys.royal], [1450, 21, 2]);
  assert.equal(Object.keys(save.relicLevels).length, 1);
  const gems = save.gems;
  shop.applyPurchase(save, 'gems_s', T);
  shop.applyPurchase(save, 'gems_s', T);
  assert.equal(save.gems - gems, 240 + 120);
});

test('đủ SKU mới đúng giá, có nhãn giá trị ×3/×4/×5', () => {
  const prices = { weekly_pass: 29000, monthly_vip: 79000, no_ads_vip: 119000, lifetime_charter: 249000, dice_pass: 199000, dice_pass_plus: 299000,
    wave_fund: 99000, piggy_silver: 29000, piggy_royal: 69000, wheel_pack_10: 49000, wheel_pack_30: 119000, relic_bundle: 79000,
    legend_choice_pack: 129000, key_pack_5: 39000, key_pack_15: 99000, weekend_dice_bundle: 89000 };
  for (const [sku, price] of Object.entries(prices)) assert.equal(shop.getProduct(sku)?.price, price, sku);
  for (const p of shop.PRODUCTS) if (p.value) assert.ok([3, 4, 5].includes(p.value), p.sku);
  assert.equal(shop.PRODUCTS.length, 56);
  for (const id of LOCALE_IDS) for (const p of shop.PRODUCTS) {
    const key = shop.getBundle(p.sku) ? `bundle.${p.sku}` : `sku.${p.sku}`;
    assert.ok(dict[id][key]?.trim(), `${id}.${key}`);
  }
});

test('Gói Huyền Thoại tự chọn, Gói Chìa, Rương Bùa, Vé Quay, Combo Cuối Tuần', () => {
  const save = defaultSave();
  assert.equal(shop.applyPurchase(save, 'legend_choice_pack', T), false, 'phải chọn tướng');
  assert.equal(shop.applyPurchase(save, 'legend_choice_pack', T, { choice: 'pebble_sling' }), false);
  assert.ok(shop.applyPurchase(save, 'legend_choice_pack', T, { choice: 'silver_gambit' }));
  assert.equal(save.cardShards.silver_gambit, 10);
  assert.ok(shop.applyPurchase(save, 'key_pack_15', T));
  assert.deepEqual(save.keys, { stone: 7, jade: 6, royal: 3 });
  assert.ok(shop.applyPurchase(save, 'relic_bundle', T, { rng: mulberry32(1) }));
  const [id] = Object.keys(save.relicLevels);
  assert.equal(relics.getRelic(id).rarity, 'epic');
  assert.equal(save.relicShards[id], 3);
  assert.ok(shop.applyPurchase(save, 'wheel_pack_30', T));
  assert.equal(save.spins, 32);
  assert.ok(shop.applyPurchase(save, 'weekend_dice_bundle', T));
  assert.equal(save.passXp, 300);
  assert.equal(shop.applyPurchase(save, 'weekend_dice_bundle', '2027-01-02'), false, '1 lần/tuần');
  assert.equal(shop.canPurchase(defaultSave(), 'weekend_dice_bundle', '2027-01-06'), false, 'thứ Tư không bán');
  assert.ok(shop.canPurchase(save, 'weekend_dice_bundle', '2027-01-08'));
});

test('Flash Deal: bật đúng cột mốc, hết hạn sau 24h, mỗi mốc 1 lần', () => {
  const wed = '2027-01-06';
  const save = defaultSave();
  assert.equal(shop.refreshFlash(save, wed, 1000), false);
  save.bestWave = 15;
  assert.ok(shop.refreshFlash(save, wed, 1000));
  assert.equal(shop.flashActive(save, 1000), 'flash_wave15');
  save.mythicForged = true;
  assert.equal(shop.refreshFlash(save, wed, 2000), false, 'mỗi lúc 1 ưu đãi');
  assert.equal(shop.canPurchase(save, 'flash_mythic', wed, 2000), false);
  assert.equal(shop.flashActive(save, 1000 + shop.FLASH_MS), '');
  assert.equal(shop.applyPurchase(save, 'flash_wave15', wed, { now: 1000 + shop.FLASH_MS }), false);
  assert.ok(shop.refreshFlash(save, wed, 1000 + shop.FLASH_MS));
  assert.equal(shop.flashActive(save, 1000 + shop.FLASH_MS), 'flash_mythic');
  assert.ok(shop.applyPurchase(save, 'flash_mythic', wed, { now: 1000 + shop.FLASH_MS }));
  assert.equal(shop.flashActive(save, 1000 + shop.FLASH_MS), '');
  assert.equal(shop.refreshFlash(save, wed, 1e12), false);
  assert.ok(shop.refreshFlash(save, T, 1e12), 'cuối tuần');
});

// ---------------------------------------------------------------- OutpostDock, Bùa Cổ Vật, Quỹ, Sự Kiện

test('Lucky Relic Wheel: 8 ô, tổng 100%, lượt thứ 10 chắc chắn Jackpot', () => {
  assert.equal(outpost.WHEEL.length, 8);
  assert.equal(outpost.WHEEL.reduce((n, x) => n + x.weight, 0), 100);
  const save = wealthy({ spins: 30, gems: 0, coins: 0 });
  // rng luôn ra ô đầu: chỉ bảo hiểm mới cho Jackpot.
  const results = Array.from({ length: 30 }, () => outpost.spinWheel(save, () => 0).index);
  results.forEach((index, i) => assert.equal(index === outpost.JACKPOT, i % 10 === 9, `lượt ${i + 1}`));
  assert.equal(save.spins, 0);
  assert.equal(save.perkPoints, 30, 'mỗi lượt quay +1 điểm Hội Viên');
  assert.equal(save.keys.royal, 3);
  assert.equal(outpost.spinWheel(save, () => 0), null);
  const lucky = wealthy({ spins: 1, luck: 4 });
  assert.equal(outpost.spinWheel(lucky, () => 0.9999).index, outpost.JACKPOT);
  assert.equal(lucky.luck, 0);
});

test('Piggy Vault: tích lũy theo trận, đầy, đập Bạc/Hoàng Gia, quà tuần', () => {
  const save = defaultSave();
  shop.settleExtras(save, { wave: 30, won: false }, null);
  assert.deepEqual(save.piggy, { gems: 30, coins: 300 });
  shop.settleExtras(save, { wave: 50, won: true }, { wave: 30, won: false });
  assert.deepEqual(save.piggy, { gems: 70, coins: 500 }, 'hồi sinh chỉ bù chênh');
  assert.equal(shop.canPurchase(save, 'piggy_silver', T), false);
  assert.ok(outpost.canPiggyWeekly(save, T));
  const weekly = outpost.claimPiggyWeekly(save, T);
  assert.deepEqual([weekly.gems, weekly.coins, weekly.spins], [7, 50, 1]);
  assert.equal(outpost.claimPiggyWeekly(save, '2027-01-03'), null);
  assert.equal(save.piggy.gems, 70);
  for (let i = 0; i < 10; i++) shop.settleExtras(save, { wave: 50, won: true }, null);
  assert.ok(outpost.piggyFull(save));
  assert.deepEqual(save.piggy, outpost.PIGGY_CAP);
  const gems = save.gems;
  assert.ok(shop.applyPurchase(save, 'piggy_silver', T));
  assert.equal(save.gems - gems, 300);
  assert.deepEqual(save.piggy, { gems: 0, coins: 0 });
  assert.equal(shop.applyPurchase(save, 'piggy_royal', T), false);
  save.piggy = { ...outpost.PIGGY_CAP };
  const royal = save.keys.royal;
  assert.ok(shop.applyPurchase(save, 'piggy_royal', T));
  assert.equal(save.gems - gems, 300 + 750);
  assert.equal(save.keys.royal, royal + 1);
});

test('chuỗi thắng: hồi sinh rồi thắng không mất chuỗi', () => {
  const save = defaultSave();
  shop.settleExtras(save, { wave: 50, won: true }, null);
  shop.settleExtras(save, { wave: 50, won: true }, null);
  shop.settleExtras(save, { wave: 20, won: false }, null);
  assert.deepEqual([save.winStreak, save.bestStreak], [0, 2]);
  shop.settleExtras(save, { wave: 50, won: true }, { wave: 20, won: false });
  assert.deepEqual([save.winStreak, save.bestStreak], [3, 3]);
});

test('Wave Fund: 10 mốc wave, nhánh Miễn Phí và Hoàng Gia, mốc chuỗi/vô tận', () => {
  const save = wealthy({ bestWave: 35, gems: 0 });
  assert.deepEqual(fund.fundSteps(save).filter((x) => x.kind === 'wave').map((x) => x.target), [5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
  const free = fund.claimFund(save);
  assert.equal(free.gems, 0);
  assert.equal(save.fundClaimed.length, 7);
  assert.ok(save.fundClaimed.every((k) => k.startsWith('f:')));
  assert.equal(fund.claimFund(save), null);
  assert.ok(shop.applyPurchase(save, 'wave_fund', T));
  assert.equal(shop.applyPurchase(save, 'wave_fund', T), false);
  const paid = fund.claimFund(save);
  assert.equal(paid.gems, 1750);
  assert.equal(save.relicLevels.relic_forge_seal, 1);
  assert.equal(fund.claimFund(save, { id: 'w40', paid: true }), null);
  save.bestStreak = 3;
  save.totalClears = 5;
  assert.ok(fund.claimFund(save, { id: 's3', paid: false }));
  assert.ok(fund.claimFund(save, { id: 'c5', paid: false }));
  assert.ok(fund.fundSteps(save).some((x) => x.id === 'c10'));
});

test('Weekly Event: xoay đúng theo tuần, mốc thưởng 1 lần mỗi tuần', () => {
  const weeks = ['2027-01-01', '2027-01-04', '2027-01-11', '2027-01-18'].map(events.eventFor);
  assert.equal(new Set(weeks.slice(0, 3)).size, 3);
  assert.equal(weeks[3], weeks[0]);
  assert.equal(events.eventFor('2027-01-04'), events.eventFor('2027-01-10'));
  assert.deepEqual([events.eventDaysLeft('2027-01-04'), events.eventDaysLeft('2027-01-10')], [7, 1]);
  const save = defaultSave();
  assert.equal(shop.claimEventGoals(save, T, 'boss_rush', 10), null);
  assert.deepEqual(shop.claimEventGoals(save, T, 'boss_rush', 18).keys, { jade: 1 });
  assert.equal(shop.claimEventGoals(save, T, 'boss_rush', 18), null);
  assert.ok(shop.claimEventGoals(save, T, 'boss_rush', 30));
  assert.ok(shop.claimEventGoals(save, '2027-01-04', 'golden_fair', 30));
});

test('luật sự kiện trong sim: giá triệu hồi, Đá wave chẵn, thêm Mini-Boss; trận thường không đổi', () => {
  assert.equal(sim.summonCost(sim.createGame({ seed: 1, event: 'golden_fair' }).sides.player), 17);
  assert.equal(sim.summonCost(game().sides.player), 20);
  const skip = (event, wave) => {
    const s = sim.createGame({ seed: 1, aiEnabled: false, event });
    const seen = [];
    for (let i = 0; i < 20000 && s.wave <= wave && s.status === 'playing'; i++) {
      s.enemies = [];
      s.spawnQueue = [];
      s.boss = null;
      seen.push(...sim.tick(s, 0.25));
    }
    return { s, seen };
  };
  const plain = skip(undefined, 8);
  const rush = skip('boss_rush', 8);
  const minis = (r) => r.seen.filter((e) => e.type === 'boss_spawn' && e.mini).length;
  assert.equal(minis(rush), minis(plain) + 1);
  assert.equal(skip('dice_rain', 8).s.sides.player.stones, plain.s.sides.player.stones + 2, 'thêm Đá ở wave 4 và 8');
});

const withRelics = (ids, extra = {}) => sim.createGame({ seed: 3, aiEnabled: false, equippedRelics: ids, ...extra });

test('Bùa: 12 bùa, nâng cấp bằng mảnh trùng, tối đa 3 ô, sim mặc định không bùa', () => {
  assert.equal(relics.RELICS.length, 12);
  const save = defaultSave();
  relics.addRelicShards(save, 'relic_rust_coin', 3);
  assert.deepEqual([save.relicLevels.relic_rust_coin, save.relicShards.relic_rust_coin], [1, 2]);
  assert.equal(relics.upgradeRelic(save, 'relic_rust_coin'), false, 'thiếu Xu');
  save.coins = 300;
  assert.ok(relics.upgradeRelic(save, 'relic_rust_coin'));
  assert.deepEqual([save.relicLevels.relic_rust_coin, save.relicShards.relic_rust_coin, save.coins], [2, 0, 0]);
  assert.equal(relics.toggleRelic(save, 'relic_stone_bell'), false, 'chưa sở hữu');
  for (const id of ['relic_stone_bell', 'relic_silver_die', 'relic_owl_feather']) relics.addRelicShards(save, id, 1);
  assert.deepEqual(['relic_rust_coin', 'relic_stone_bell', 'relic_silver_die', 'relic_owl_feather'].map((id) => relics.toggleRelic(save, id)), [true, true, true, false]);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(save))).equippedRelics, save.equippedRelics);
  assert.equal(game().sides.player.relics, undefined);
  assert.equal(Object.keys(withRelics(relics.RELICS.map((r) => r.id)).sides.player.relics).length, 3);
  for (const id of LOCALE_IDS) for (const r of relics.RELICS) {
    assert.ok(dict[id][`relic.${r.id}.name`]?.trim() && dict[id][`relic.${r.id}.desc`]?.includes('{v}'), `${id}.${r.id}`);
  }
});

test('Bùa kinh tế: Đồng Xu Cổ, Lông Cú, Kính Thương Nhân, Xúc Xắc Bạc, Cúp Vận May', () => {
  const owl = withRelics(['relic_owl_feather']).sides.player;
  owl.summonCount = 14;
  assert.equal(sim.summonCost(owl), 20 + 28 - 10);

  const lens = withRelics(['relic_merchant_lens']);
  put(lens, 0, 'pebble_sling');
  sim.drainEvents(lens);
  sim.sell(lens, 'player', 0);
  assert.equal(sim.drainEvents(lens).find((e) => e.type === 'sell').coins, 15);

  const silver = withRelics(['relic_silver_die']);
  silver.sides.player.stones = 5;
  silver.sides.player.pity.safe = 2;
  sim.gamble(silver, 'player', 'safe');
  assert.equal(silver.sides.player.pity.safe, 0, 'Pity sớm 1 bước → chắc trúng');

  const cup = withRelics(['relic_lucky_cup']);
  cup.sides.player.stones = 60;
  let misses = 0;
  let stones = 60;
  for (let i = 0; i < 12; i++) {
    sim.gamble(cup, 'player', 'all_in');
    const miss = sim.drainEvents(cup).some((e) => e.type === 'gamble_miss');
    stones -= 2 - (miss && misses === 0 ? 1 : 0);
    if (miss) misses += 1;
    cup.sides.player.board.forEach((c) => Object.assign(c, { unitId: null, count: 0 }));
  }
  assert.ok(misses > 1);
  assert.equal(cup.sides.player.stones, stones);

  const rust = withRelics(['relic_rust_coin']);
  const plain = withRelics([]);
  for (const s of [rust, plain]) {
    s.enemies = [];
    s.spawnQueue = [];
    s.waveTime = 30;
    sim.tick(s, 0.05);
  }
  assert.equal(rust.sides.player.coins - plain.sides.player.coins, 6);
  assert.equal(rust.sides.ally.coins, plain.sides.ally.coins);
});

test('relic_forge_seal hoàn 1 Đá khi rèn; relic_long_spring +4s Boss; relic_ivory_crown rơi Đá', () => {
  const forge = (ids) => {
    const s = withRelics(ids);
    RECIPES[0].ingredients.forEach((id, i) => put(s, i, id));
    assert.ok(sim.forgeMythic(s, 'player', RECIPES[0].id).ok);
    return s.sides.player.stones;
  };
  assert.equal(forge(['relic_forge_seal']), forge([]) + 1);

  const bossTime = (ids) => {
    const s = sim.createGame({ seed: 2, aiEnabled: false, equippedRelics: ids });
    for (let i = 0; i < 40 && s.wave < 10; i++) {
      s.enemies = [];
      s.spawnQueue = [];
      s.waveTime = 60;
      sim.tick(s, 0.05);
    }
    return s.boss.timeLeft;
  };
  assert.ok(Math.abs(bossTime(['relic_long_spring']) - bossTime([]) - 4) < 1e-9);

  const crown = (ids) => {
    const s = sim.createGame({ seed: 8, aiEnabled: false, equippedRelics: ids });
    put(s, 0, 'myth_dice_sovereign');
    let procs = 0;
    for (let i = 0; i < 600 && s.status === 'playing'; i++) procs += sim.tick(s, 0.25).filter((e) => e.type === 'relic_proc').length;
    return procs;
  };
  assert.ok(crown(['relic_ivory_crown']) > 0);
  assert.equal(crown([]), 0);
});

test('relic_ally_gear tăng tốc đánh Đồng Đội; relic_eagle_eye tăng tầm bậc Hiếm; relic_stone_bell làm chậm', () => {
  const allyShots = (ids) => {
    const s = sim.createGame({ seed: 4, aiEnabled: false, equippedRelics: ids });
    s.sides.ally.board[0] = { unitId: 'pebble_sling', count: 1, cooldown: 0, diceTimer: 0 };
    s.sides.player.board[0] = { unitId: 'pebble_sling', count: 1, cooldown: 0, diceTimer: 0 };
    sim.spawnEnemy(s, 'clay_brute');
    const enemy = s.enemies.at(-1);
    sim.tick(s, 0.05);
    return { ally: s.sides.ally.board[0].cooldown, player: s.sides.player.board[0].cooldown, enemy };
  };
  const fire = (ids) => {
    const s = sim.createGame({ seed: 4, aiEnabled: false, equippedRelics: ids });
    for (const side of ['ally', 'player']) s.sides[side].board[7] = { unitId: 'pebble_sling', count: 1, cooldown: 0, diceTimer: 0 };
    const shots = { ally: 0, player: 0 };
    for (let i = 0; i < 2000; i++) {
      s.spawnQueue = [];
      for (const e of s.enemies) { e.hp = e.maxHp = 1e12; }
      if (s.enemies.length < 20) sim.spawnEnemy(s, 'sand_crawler');
      const before = { ally: s.sides.ally.board[7].cooldown, player: s.sides.player.board[7].cooldown };
      sim.tick(s, 0.05);
      for (const side of ['ally', 'player']) if (s.sides[side].board[7].cooldown > before[side]) shots[side] += 1;
    }
    return shots;
  };
  assert.ok(allyShots(['relic_ally_gear']).ally < allyShots([]).ally);
  assert.equal(allyShots(['relic_ally_gear']).player, allyShots([]).player);
  assert.ok(fire(['relic_ally_gear']).ally >= fire([]).ally);

  const walked = (ids) => {
    const s = sim.createGame({ seed: 4, aiEnabled: false, equippedRelics: ids });
    for (let i = 0; i < 20; i++) sim.tick(s, 0.25);
    return s.enemies[0].dist;
  };
  assert.ok(walked(['relic_stone_bell']) < walked([]));
  assert.equal(withRelics(['relic_eagle_eye']).sides.player.relics.relic_eagle_eye, 1);
});

test('relic_bastion_pulse: chạm 95 thì đẩy lùi + quét 20% quái thường, chỉ 1 lần', () => {
  const s = withRelics(['relic_bastion_pulse']);
  const crowd = () => { while (s.enemies.length < 96) sim.spawnEnemy(s, 'sand_crawler'); };
  crowd();
  const events = sim.tick(s, 0.05);
  assert.ok(events.some((e) => e.type === 'relic_proc' && e.relic === 'relic_bastion_pulse'));
  assert.ok(s.enemies.length < 80);
  assert.ok(s.freezeTime > 0);
  assert.equal(s.status, 'playing');
  crowd();
  assert.ok(!sim.tick(s, 0.05).some((e) => e.type === 'relic_proc'));
  assert.ok(s.enemies.length >= 96);
});

test('storage: save cũ giữ nguyên và nhận trường Shop mặc định; link test Shop không ghi', () => {
  const old = migrate({ schema: 3, coins: 10, gems: 5, cardLevels: { pebble_sling: 3 }, seenIntro: true, equippedDiceSkin: 'pip_sailor' });
  assert.deepEqual([old.coins, old.gems, old.cardLevels.pebble_sling, old.keys.jade, old.equippedDiceSkin], [10, 5, 3, 0, 'dice_ivory']);
  const full = wealthy({ keys: { stone: 1, jade: 3, royal: 0 }, skins: ['dice_cobalt'], equippedDiceSkin: 'dice_cobalt', claims: { monthly: T }, passClaimed: ['f1'] });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(full))), full);
  for (const flag of ['shopTab', 'vipDemo', 'passDemo', 'wardrobe', 'loadout']) {
    const store = memoryStore();
    assert.equal(writeSave(store, defaultSave(), `?${flag}=1`), false, flag);
    assert.equal(store.map.size, 0);
  }
});

// ---- Hiệu ứng ăn mừng: đọc quà từ chênh lệch save ----

test('loot: danh sách quà khớp đúng phần save được cộng, phần bị trừ không tính', () => {
  const save = wealthy();
  const before = loot.snapshot(save);
  assert.ok(shop.applyPurchase(save, 'starter_1', T));
  const items = loot.diffLoot(before, save);
  const sum = (kind) => items.filter((i) => i.kind === kind).reduce((n, i) => n + i.amount, 0);
  assert.equal(sum('gems'), save.gems - before.gems);
  assert.equal(sum('coins'), save.coins - before.coins);
  assert.equal(sum('spins'), 3);
  assert.equal(sum('key'), 2);

  const paid = loot.snapshot(save);
  assert.ok(shop.buySkin(save, 'dice_cobalt'));
  assert.deepEqual(loot.diffLoot(paid, save).map((i) => [i.kind, i.id]), [['skin', 'dice_cobalt']]);
});

test('loot: Bùa mới mở tính đủ mảnh; chia hạt bay không hụt số', () => {
  const save = defaultSave();
  const before = loot.snapshot(save);
  addRelicShards(save, 'relic_ivory_crown', 4);
  assert.deepEqual(loot.diffLoot(before, save).map((i) => [i.kind, i.amount]), [['relic', 4]]);
  for (const [total, parts] of [[900, 8], [3, 3], [7, 5]]) assert.equal(loot.split(total, parts).reduce((a, b) => a + b, 0), total);
});

// ---- Khóa mua hàng theo bản build (portal | preview | android) ----

const ALL_SKUS = shop.PRODUCTS.map((p) => p.sku);
const snapshot = (save) => JSON.stringify(save);

test('portal: purchase LUÔN fail-closed với mọi SKU, không có giá, không khôi phục', async () => {
  const adapter = createHtml5PortalAdapter({});
  assert.deepEqual([adapter.capabilities.iap, adapter.capabilities.isMockIap], [false, false]);
  for (const sku of [...ALL_SKUS, 'free_money', '']) {
    const result = await adapter.purchase(sku);
    assert.deepEqual([result.ok, result.reason], [false, 'iap_disabled'], sku);
    assert.equal(adapter.getProductPrice(sku), null, sku);
  }
  assert.deepEqual(await adapter.restorePurchases(), []);
});

test('portal: không SDK / SDK lỗi / xem dở thì không có thưởng; đủ SDK mới có', async () => {
  const ask = (host) => createHtml5PortalAdapter(host, { ads: true }).showRewarded('supply_gems');
  assert.deepEqual(await ask({}), { ok: false, rewarded: false, reason: 'ad_unavailable' });
  const crazy = (requestAd) => ({ CrazyGames: { SDK: { ad: { requestAd } } } });
  assert.equal((await ask(crazy((_t, c) => c.adError('no fill')))).rewarded, false);
  assert.equal((await ask(crazy(() => { throw new Error('chưa init'); }))).rewarded, false);
  assert.equal((await ask(crazy((_t, c) => c.adFinished()))).rewarded, true);
  assert.equal((await ask({ PokiSDK: { rewardedBreak: async () => false } })).rewarded, false);
  assert.equal((await ask({ PokiSDK: { rewardedBreak: () => Promise.reject(new Error('x')) } })).rewarded, false);
  assert.equal((await ask({ PokiSDK: { rewardedBreak: async () => true } })).rewarded, true);
});

test('portal: quảng cáo ngoài bị khóa dù SDK cổng có mặt', async () => {
  let calls = 0;
  const adapter = createHtml5PortalAdapter({ CrazyGames: { SDK: { ad: { requestAd: () => { calls += 1; } } } } });
  assert.equal((await adapter.showRewarded('supply_gems')).rewarded, false);
  await adapter.showInterstitial('between_matches');
  assert.deepEqual([calls, adapter.isAdsAvailable(), adapter.capabilities.freeRewards], [0, false, true]);
});

test('android: chưa có bridge vẫn bày hàng, nhưng mọi SKU ok:false và không quảng cáo', async () => {
  const adapter = createAndroidPlayAdapter(() => undefined);
  assert.deepEqual([adapter.capabilities.iap, adapter.isBillingAvailable(), adapter.isAdsAvailable()], [true, false, false]);
  for (const sku of ALL_SKUS) {
    const result = await adapter.purchase(sku);
    assert.deepEqual([result.ok, result.reason], [false, 'store_unavailable'], sku);
    assert.ok(adapter.getProductPrice(sku)?.label, sku);
  }
  assert.equal((await adapter.showRewarded('revive')).rewarded, false);
  assert.deepEqual(await adapter.restorePurchases(), []);
});

test('android: bridge hủy hoặc ném lỗi vẫn đóng; bridge xác nhận mới giao hàng', async () => {
  const make = (purchase) => createAndroidPlayAdapter(() => ({ purchase }));
  assert.equal((await make(async () => ({ ok: false })).purchase('gems_s')).ok, false);
  assert.equal((await make(async () => ({ ok: 'yes' })).purchase('gems_s')).ok, false);
  assert.equal((await make(() => Promise.reject(new Error('x'))).purchase('gems_s')).ok, false);
  const adapter = make(async () => ({ ok: true }));
  const save = defaultSave();
  assert.equal(applyPaid(adapter, await adapter.purchase('gems_s'), save, DAY), true);
  assert.equal(save.gems, 240);
});

test('cửa chặn: chưa nối cửa hàng thì không cộng gì, kể cả khi bịa kết quả ok:true từ code', () => {
  for (const adapter of [createHtml5PortalAdapter({}), createAndroidPlayAdapter(() => undefined)]) {
    for (const sku of ALL_SKUS) {
      const save = rich();
      const before = snapshot(save);
      assert.equal(applyPaid(adapter, { ok: true, sku, simulated: false }, save, DAY, { choice: 'magma_anvil' }), false, sku);
      assert.equal(snapshot(save), before, sku);
    }
    assert.equal(applyRestore(adapter, defaultSave(), ALL_SKUS), 0);
  }
  // ok:false trên bản bán được cũng không cộng.
  const save = defaultSave();
  assert.equal(applyPaid(createWebPreviewAdapter(() => {}), { ok: false, sku: 'gems_s', simulated: true }, save, DAY), false);
  assert.equal(save.gems, 0);
});

test('khôi phục: trả quyền sở hữu, không phát lại tiền, không nhân đôi', () => {
  const save = defaultSave();
  const skus = ['bundle_frost', 'lifetime_charter', 'gems_xl', 'monthly_vip', 'la_lung'];
  assert.equal(applyRestore(createWebPreviewAdapter(() => {}), save, skus), 2);
  assert.ok(shop.isComboFullyOwned(save, 'bundle_frost') && shop.owns(save, 'frame_charter'));
  assert.deepEqual([save.gems, save.coins, save.monthlyUntil], [0, 0, '']);
  assert.equal(shop.restoreEntitlements(save, skus), 0);
});

test('Bộ Đồ bằng Đá: trừ trùng đúng, không âm, không NaN, đủ rồi thì thôi', () => {
  for (const bundle of shop.BUNDLES) {
    const save = defaultSave();
    const full = f2p.bundleGemPrice(save, bundle.id);
    assert.ok(Number.isInteger(full) && full > 0, bundle.id);
    save.gems = full - 1;
    assert.equal(f2p.buyBundleWithGems(save, bundle.id), false);
    assert.equal(save.gems, full - 1);
    save.skins = [bundle.skins[0]];
    const rest = f2p.bundleGemPrice(save, bundle.id);
    assert.ok(rest < full && rest > 0, bundle.id);
    save.gems = rest;
    assert.equal(f2p.buyBundleWithGems(save, bundle.id), true);
    assert.deepEqual([save.gems, save.keys.jade], [0, bundle.keys]);
    assert.equal(new Set(save.skins).size, save.skins.length);
    assert.ok(shop.equipCombo(save, bundle.id, DAY), 'mặc cả bộ');
    assert.equal(f2p.bundleGemPrice(save, bundle.id), 0);
    assert.equal(f2p.buyBundleWithGems(save, bundle.id), false);
  }
  assert.equal(f2p.bundleGemPrice(defaultSave(), 'khong_co'), 0);
});

test('Vé Mùa & Quỹ mở bằng Đá: một lần, thiếu Đá không mở, nâng Cao Cấp chỉ bù chênh', () => {
  const save = defaultSave();
  assert.equal(f2p.unlockWithGems(save, 'dice_pass'), false);
  save.gems = 10_000;
  assert.equal(f2p.unlockWithGems(save, 'dice_pass'), true);
  assert.equal(f2p.unlockWithGems(save, 'dice_pass'), false);
  assert.equal(f2p.unlockPrice(save, 'dice_pass_plus'), f2p.PLUS_UPGRADE_GEMS);
  assert.equal(f2p.unlockWithGems(save, 'dice_pass_plus'), true);
  assert.ok(shop.owns(save, 'frame_season'));
  assert.equal(f2p.unlockWithGems(save, 'wave_fund'), true);
  assert.equal(save.gems, 10_000 - f2p.GEM_UNLOCKS.dice_pass_plus - f2p.GEM_UNLOCKS.wave_fund);
});

test('Tiếp Tế Quảng Cáo: đúng quà, giới hạn ngày, hồi 60s, vặn lùi ngày không làm mới', () => {
  const save = defaultSave();
  let now = 1_000_000;
  assert.deepEqual(f2p.claimSupply(save, 'gems', DAY, now).gems, 50);
  assert.equal(f2p.claimSupply(save, 'coins', DAY, now + 1000), null);
  for (let i = 0; i < 5; i++) f2p.claimSupply(save, 'gems', DAY, (now += f2p.SUPPLY_COOLDOWN_MS));
  assert.deepEqual([save.gems, f2p.supplyLeft(save, 'gems', DAY)], [150, 0]);
  assert.equal(f2p.supplyLeft(save, 'gems', '2026-12-31'), 0);
  assert.equal(f2p.supplyLeft(save, 'gems', '2027-01-02'), 3);
  f2p.claimSupply(save, 'key', '2027-01-02', (now += f2p.SUPPLY_COOLDOWN_MS));
  f2p.claimSupply(save, 'coins', '2027-01-02', (now += f2p.SUPPLY_COOLDOWN_MS));
  assert.deepEqual([save.keys.jade, save.coins], [1, 200]);
});

test('Tăng Tốc Phiên: 20 phút, trả Đá hoặc quảng cáo, hết hạn hoặc vặn giờ thì tắt', () => {
  const save = defaultSave();
  assert.equal(f2p.startBoost(save, 2, 0, false), false);
  save.gems = 100;
  assert.equal(f2p.startBoost(save, 3, 5000, false), true);
  assert.equal(save.gems, 70);
  assert.deepEqual(f2p.boostedSpeeds(save, [1], 6000), [1, 2, 3]);
  assert.equal(f2p.startBoost(save, 2, 6000, true), false);
  assert.deepEqual(f2p.boostedSpeeds(save, [1], 5000 + f2p.BOOST_MS), [1]);
  assert.equal(f2p.boostSpeed(save, 0), 0);
  assert.equal(migrate({ ...save, boost: 'hỏng', supply: 7 }).boost.until, 0);
});

test('VITE_PLATFORM: build không khai env là portal, không đọc URL', () => {
  const config = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  assert.match(config, /command === 'serve' \? 'preview' : 'portal'/);
  const platform = readFileSync(new URL('../src/adapters/platform.ts', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(platform, /location|URLSearchParams|localStorage/);
  for (const locale of LOCALE_IDS) assert.equal(dict[locale]['shop.sandbox'], undefined);
});

// ---------------------------------------------------------------- Bản Đồ Quỹ Đạo & Cửa Hàng mở rộng

const NEW_SKUS = ['pack_shards_basic', 'pack_epic_boost', 'pack_mythic_forge', 'pack_keys_5', 'pack_keys_royal_3', 'monday_supply',
  'milestone_act_1', 'milestone_act_2', 'milestone_act_3', 'milestone_act_4', 'milestone_act_5', 'deal_shards', 'deal_supply', 'deal_skin',
  'gems_xs', 'gems_xxl', 'bundle_sun_temple', 'bundle_silver_thunder', 'bundle_windsong'];

test('Stage First-Clear Milestones: đủ Wave mới nhận, đúng 1 lần, save cũ không mất gì', () => {
  const save = defaultSave();
  save.bestWave = 19;
  assert.equal(stages.claimStage(save, 2), null);
  assert.ok(stages.claimStage(save, 1));
  assert.equal(stages.claimStage(save, 1), null);
  assert.equal(stages.claimStage(save, 6), null);
  assert.deepEqual([save.coins, save.gems, save.claimedStageMilestones], [500, 30, [1]]);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(save))).claimedStageMilestones, [1]);
  const old = migrate({ schema: 7, gems: 12, bestWave: 33 });
  assert.deepEqual([old.claimedStageMilestones, old.gems, old.pityRecipe, old.exchange], [[], 12, 0, { week: '', counts: {} }]);
  assert.ok(stages.anyStageClaimable(old));
  assert.equal(stages.BOSS_DOSSIER.length, 10);
  assert.deepEqual([9, 10, 11].map((w) => stages.bossState({ bestWave: w, totalClears: 0 }, 10)), ['unseen', 'met', 'slain']);
});

test('portal & android: mọi SKU mới vẫn fail-closed, không giá, không hàng', async () => {
  for (const adapter of [createHtml5PortalAdapter({}), createAndroidPlayAdapter(() => undefined)]) {
    for (const sku of NEW_SKUS) {
      assert.ok(shop.getProduct(sku), sku);
      assert.ok(WEB_SKUS.includes(sku), sku);
      const result = await adapter.purchase(sku);
      assert.equal(result.ok, false, sku);
      const save = Object.assign(defaultSave(), { bestWave: 50 });
      assert.equal(applyPaid(adapter, { ok: true, sku, simulated: true }, save, T, { choice: 'silver_gambit' }), false, sku);
      assert.deepEqual([save.gems, save.purchases], [0, []], sku);
    }
  }
});

test('gói đổi bằng Đá / Xu: tuần tự, không trả lại Đá, thiếu tiền hoặc thiếu lựa chọn thì không trừ', () => {
  const save = defaultSave();
  assert.equal(f2p.buyPack(save, 'starter_1', T), false);
  save.gems = 10_000;
  assert.equal(f2p.buyPack(save, 'starter_2', T), false, 'phải mua bậc 1');
  assert.ok(f2p.buyPack(save, 'starter_1', T));
  assert.deepEqual([save.gems, save.coins, save.keys.stone], [10_000 - 90, 1500, 3]);
  assert.equal(f2p.buyPack(save, 'starter_1', T), false);
  assert.ok(f2p.buyPack(save, 'starter_2', T));
  assert.ok(f2p.buyPack(save, 'starter_3', T));
  assert.equal(f2p.buyPack(save, 'pack_mythic_forge', T), false, 'chưa chọn công thức');
  assert.equal(f2p.buyPack(save, 'legend_choice_pack', T, { choice: 'pebble_sling' }), false);
  const gems = save.gems;
  assert.ok(f2p.buyPack(save, 'pack_mythic_forge', T, { choice: 'recipe_tempest_rook' }));
  assert.deepEqual([save.cardShards.mortar_pigeon >= 12, save.cardShards.bolt_gear >= 12, save.cardShards.tin_halberd >= 20, gems - save.gems], [true, true, true, 480]);
  for (const sku of Object.keys(f2p.PACK_PRICES)) {
    assert.ok(shop.getProduct(sku), sku);
    const price = f2p.packPrice(sku, T);
    assert.ok(price.gems > 0 || price.coins > 0, sku);
  }
});

test('milestone_act_1..5 mở theo Wave, mỗi gói 1 lần; Đầu Tuần và Ưu Đãi Nhanh giới hạn theo kỳ', () => {
  const save = Object.assign(defaultSave(), { bestWave: 29, gems: 20_000, coins: 20_000 });
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => shop.canPurchase(save, `milestone_act_${n}`, T)), [true, true, false, false, false]);
  assert.ok(f2p.buyPack(save, 'milestone_act_1', T));
  assert.equal(shop.applyPurchase(save, 'milestone_act_1', T), false);
  assert.ok(shop.applyPurchase(save, 'milestone_act_2', T));
  assert.ok(f2p.buyPack(save, 'monday_supply', T));
  assert.equal(shop.canPurchase(save, 'monday_supply', '2027-01-03'), false, 'Chủ Nhật cùng tuần');
  assert.ok(shop.canPurchase(save, 'monday_supply', '2027-01-04'), 'thứ Hai mở lại');
  for (const sku of shop.DEAL_SKUS) {
    assert.ok(f2p.buyPack(save, sku, T), sku);
    assert.equal(f2p.buyPack(save, sku, T), false, sku);
  }
  assert.ok(shop.owns(save, shop.dailySkinDeal(T)));
  assert.ok(shop.canPurchase(save, 'deal_supply', '2027-01-02'));
});

test('khuyến mãi skin: 2 món tuần + 1 món ngày giảm 20%; Bộ Tiêu Điểm giảm thêm 20% Đá', () => {
  const week = shop.weeklySkinDeals(T);
  assert.equal(new Set(week).size, 2);
  assert.deepEqual(shop.weeklySkinDeals('2027-01-03'), week);
  const price = shop.getSkin(week[0]).price;
  assert.equal(shop.skinGemPrice(week[0], T), Math.round(price * 0.8 / 10) * 10);
  assert.equal(shop.skinGemPrice(week[0]), price);
  const save = defaultSave();
  save.gems = shop.skinGemPrice(week[0], T);
  assert.ok(shop.buySkin(save, week[0], T));
  assert.equal(save.gems, 0);
  const spot = shop.weeklySpotlight(T);
  assert.ok(f2p.bundleGemPrice(defaultSave(), spot, T) < f2p.bundleGemPrice(defaultSave(), spot));
});

test('8 skin + 3 combo mới: đúng ô, trừ trùng, mặc được cả bộ', () => {
  const ids = ['pip_pharaoh', 'pip_bard', 'dice_marble', 'dice_phoenix', 'board_sun_temple', 'myth_rook_silver', 'myth_alch_azure', 'frame_citadel_royal'];
  for (const id of ids) assert.ok(shop.getSkin(id)?.price > 0, id);
  assert.deepEqual(['myth_rook_silver', 'myth_alch_azure'].map(shop.mythicUnitOf), ['myth_tempest_rook', 'myth_solar_alchemist']);
  for (const id of ['bundle_sun_temple', 'bundle_silver_thunder', 'bundle_windsong']) {
    const bundle = shop.getBundle(id);
    assert.equal(bundle.discount, 35);
    const full = f2p.bundleGemPrice(defaultSave(), id);
    const save = wealthy({ skins: [bundle.skins[0]] });
    assert.ok(f2p.bundleGemPrice(save, id) < full);
    assert.ok(shop.bundlePrice(save, id) < bundle.price);
    assert.ok(f2p.buyBundleWithGems(save, id));
    assert.ok(shop.equipCombo(save, id, T));
    assert.ok(shop.isComboFullyEquipped(save, id, T));
  }
});

test('wave_fund: 10 mốc Wave, 2 nhánh gắn bestWave; mở nhánh Hoàng Gia bằng Đá', () => {
  const save = Object.assign(defaultSave(), { bestWave: 35, gems: 5000 });
  assert.equal(fund.fundSteps(save).filter((s) => s.kind === 'wave').length, 10);
  assert.equal(fund.canClaimFund(save, fund.fundSteps(save)[0], true), false);
  assert.ok(f2p.unlockWithGems(save, 'wave_fund'));
  assert.equal(fund.fundSteps(save).filter((s) => s.kind === 'wave' && fund.canClaimFund(save, s, true)).length, 7);
});

test('recipe_target_chest: tỷ lệ gấp đôi, bảo hiểm riêng ở rương thứ 5, thiếu Đá không mở', () => {
  assert.equal(bazaar.RECIPE_HIT, 43);
  const save = defaultSave();
  assert.equal(bazaar.buyRecipeChest(save, 'recipe_glacier_king', T, mulberry32(1)), null);
  save.gems = 2000;
  save.pityRecipe = bazaar.RECIPE_CHEST.pity - 1;
  const got = bazaar.buyRecipeChest(save, 'recipe_glacier_king', T, mulberry32(1));
  assert.deepEqual(Object.keys(got.shards).sort(), ['chime_scout', 'frost_prism', 'obsidian_hammer']);
  assert.deepEqual([save.pityRecipe, save.gems], [0, 2000 - bazaar.RECIPE_CHEST.price]);
  let hits = 0;
  let total = 0;
  const rng = mulberry32(9);
  for (let i = 0; i < 400; i++) {
    const bag = Object.assign(defaultSave(), { gems: 240 });
    for (const [id, n] of Object.entries(bazaar.buyRecipeChest(bag, 'recipe_glacier_king', T, rng).shards)) {
      const amount = n / bazaar.RECIPE_AMOUNT[UNITS.find((u) => u.id === id).rarity];
      total += amount;
      if (['frost_prism', 'chime_scout', 'obsidian_hammer'].includes(id)) hits += amount;
    }
  }
  assert.ok(Math.abs(hits / total - 0.43) < 0.04, `${hits / total}`);
});

test('shard_exchange: chỉ lấy mảnh dư, giới hạn tuần, không âm', () => {
  const save = Object.assign(defaultSave(), { coins: 100_000 });
  const offers = bazaar.exchangeOffers(T);
  assert.equal(offers.length, 4);
  assert.equal(bazaar.exchangeShards(save, 'key_jade', T), false);
  save.cardShards = { pebble_sling: 5 + 100 };
  assert.equal(bazaar.spareShards(save, 'pebble_sling'), 100);
  const before = save.keys.jade;
  for (let i = 0; i < 3; i++) assert.ok(bazaar.exchangeShards(save, 'key_jade', T));
  assert.equal(bazaar.exchangeShards(save, 'key_jade', T), false);
  assert.equal(save.keys.jade, before + 3);
  assert.ok(save.cardShards.pebble_sling >= 5);
  assert.equal(bazaar.exchangeLeft(save, 'key_jade', '2027-01-04'), 3);
});

test('Tài Nguyên, thành tựu, quà 3 nấc: đúng giá, đúng thứ tự, không nhận lại', () => {
  const save = Object.assign(defaultSave(), { gems: 2000, bestWave: 12 });
  assert.ok(bazaar.buyKeys(save, 2));
  assert.deepEqual([save.keys.jade, save.gems], [10, 2000 - 640]);
  assert.ok(bazaar.buyPassXp(save));
  assert.equal(save.passXp, 300);
  assert.ok(bazaar.buyShardBag(save, mulberry32(2)));
  assert.equal(Object.values(save.cardShards).reduce((a, b) => a + b, 0), 10);
  assert.ok(bazaar.claimAchievement(save, 'wave10', T));
  assert.equal(bazaar.claimAchievement(save, 'wave10', T), false);
  assert.equal(bazaar.claimAchievement(save, 'wave25', T), false);
  assert.equal(f2p.claimGiftStep(save, 2, T, save.dailyGiftDay), false);
  claimGift(save, T);
  assert.equal(f2p.claimGiftStep(save, 3, T, save.dailyGiftDay), false);
  assert.ok(f2p.claimGiftStep(save, 2, T, save.dailyGiftDay));
  assert.ok(f2p.claimGiftStep(save, 3, T, save.dailyGiftDay));
  assert.equal(f2p.claimGiftStep(save, 2, T, save.dailyGiftDay), false);
});

// ---------------------------------------------------------------- Bot AI phối hợp

const PROFILES = ['balanced', 'miner', 'support'];
const armies = (side) => side.board.reduce((n, c) => n + c.count, 0);

test('storage v9: selectedAiProfile + seenCoopTip migrate an toàn; link test không ghi đè', () => {
  assert.equal(defaultSave().selectedAiProfile, 'balanced');
  assert.equal(defaultSave().seenCoopTip, false);
  const old = migrate({ schema: 8, coins: 7 });
  assert.deepEqual([old.schema, old.selectedAiProfile, old.seenCoopTip, old.coins], [10, 'balanced', false, 7]);
  for (const bad of ['hacker', 3, null, {}]) assert.equal(migrate({ selectedAiProfile: bad }).selectedAiProfile, 'balanced');
  assert.equal(migrate({ seenCoopTip: 'yes' }).seenCoopTip, false);
  const kept = migrate({ selectedAiProfile: 'support', seenCoopTip: true });
  assert.deepEqual([kept.selectedAiProfile, kept.seenCoopTip], ['support', true]);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(kept))), kept);
  const store = { map: new Map(), getItem(k) { return this.map.get(k) ?? null; }, setItem(k, v) { this.map.set(k, v); } };
  for (const search of ['?play', '?mapDemo=1', '?wave=2', '?lang=en', '?country=TH']) assert.equal(writeSave(store, kept, search), false, search);
  assert.equal(store.map.size, 0);
});

test('Bot AI không có quân / tài nguyên miễn phí: đối chiếu từng sự kiện với giá và mức cược thật', () => {
  for (const profile of PROFILES) for (const directive of [null, 'economy', 'push']) {
    const s = sim.createGame({ seed: 11, aiProfile: profile });
    const ally = s.sides.ally;
    for (let turn = 0; turn < 60; turn++) {
      s.wave = 1 + (turn % 30);
      s.aiDirective = directive;
      ally.coins += 60;
      ally.stones += turn % 2;
      let { coins, stones, summonCount } = ally;
      const before = armies(ally);
      s.events = [];
      aiThink(s, 'ally', AI_PROFILES[profile]);
      let gained = 0;
      let spentUnits = 0;
      for (const e of s.events) {
        if (e.side !== 'ally') continue;
        if (e.type === 'summon') { coins -= sim.ECONOMY.summonBase + sim.ECONOMY.summonStep * summonCount++; gained++; }
        else if (e.type === 'sell') { coins += e.coins; stones += e.stones; spentUnits++; }
        else if (e.type === 'upgrade') {
          const def = sim.UPGRADES[e.track];
          if (def.currency === 'coins') coins -= def.cost(e.level - 1); else stones -= def.cost(e.level - 1);
        } else if (e.type === 'gamble_hit') { stones -= sim.GAMBLE_TIERS[e.tier].stoneCost; gained++; }
        else if (e.type === 'gamble_miss') {
          stones -= sim.GAMBLE_TIERS[e.tier].stoneCost;
          coins += e.coins;
          if (e.unitId) gained++;
        } else if (e.type === 'bounty_complete') { coins += e.coins; stones += e.stones; }
        else if (e.type === 'merge' || e.type === 'forge_mythic') spentUnits += 2;
      }
      assert.deepEqual([ally.coins, ally.stones, ally.summonCount], [coins, stones, summonCount], `${profile}/${directive} lượt ${turn}`);
      assert.equal(armies(ally), before + gained - spentUnits, `${profile}/${directive} quân lượt ${turn}`);
      assertClean(s);
    }
  }
  // Tỷ lệ trúng của Bot là tỷ lệ chung: ai.ts chỉ được gọi action, không tự ghi tài nguyên hay đặt quân.
  const source = readFileSync(new URL('../src/game/ai.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /placeUnit|\.(coins|stones|pity|summonCount)\s*[-+]?=[^=]|board\[[^\]]+\]\s*=[^=]/);
});

test('Bot AI hãm nhịp: không dốc vốn giây 0, không cược trước wave 4, wave 4–8 tối đa 1 lượt/wave', () => {
  for (const profile of PROFILES) for (let seed = 1; seed <= 12; seed++) {
    const s = sim.createGame({ seed, aiProfile: profile });
    for (let i = 0; i < 20; i++) sim.tick(s, 0.1);
    assert.equal(s.sides.ally.stats.summons, 0, 'chưa triệu hồi trong 2s đầu');
    const perWave = new Map();
    while (s.status === 'playing' && s.wave <= 8) {
      const wave = s.wave;
      const calm = !s.boss && s.enemies.length < sim.CAP_WARNING;
      let at = wave;
      for (const e of sim.tick(s, 0.25)) {
        if (e.type === 'wave_start') at = e.wave;
        else if (calm && at <= 8 && (e.type === 'gamble_hit' || e.type === 'gamble_miss') && e.side === 'ally') perWave.set(at, (perWave.get(at) ?? 0) + 1);
      }
      if (s.wave <= 2) assert.ok(s.sides.ally.stats.summons <= 4 && armies(s.sides.ally) <= 6, `wave ${s.wave}: ${armies(s.sides.ally)} quân`);
    }
    for (const [wave, n] of perWave) assert.ok(wave >= 4 && n <= 1, `${profile} seed ${seed}: wave ${wave} cược ${n}`);
  }
  // Nguy cấp thì mở nhịp dù còn đầu trận.
  const s = sim.createGame({ seed: 3 });
  s.wave = 2;
  s.sides.ally.stones = 3;
  for (let i = 0; i < 80; i++) sim.spawnEnemy(s, 'sand_crawler');
  aiThink(s, 'ally', AI_PROFILES.balanced);
  assert.ok(s.sides.ally.stats.gambles >= 1);
});

test('setAiDirective: Tích Lũy giữ Xu & Thợ Đào, Dồn Lực xả vốn, emote phát đúng 1 lần', () => {
  const setup = (directive) => {
    const s = sim.createGame({ seed: 21 });
    s.wave = 12;
    Object.assign(s.sides.ally, { coins: 400, stones: 6 });
    for (const [i, id] of [[0, 'copper_digger'], [1, 'copper_digger'], [2, 'copper_digger']]) {
      s.sides.ally.board[i] = { unitId: id, count: 3, cooldown: 0, diceTimer: 0 };
    }
    s.events = [];
    if (directive) assert.equal(sim.setAiDirective(s, directive), true);
    return s;
  };
  const eco = setup('economy');
  assert.deepEqual(eco.events, [{ type: 'ai_emote', emote: 'save_up' }]);
  assert.equal(sim.setAiDirective(eco, 'economy'), false);
  assert.equal(eco.events.length, 1);
  aiThink(eco, 'ally', AI_PROFILES.balanced);
  assert.ok(eco.sides.ally.coins >= 150, `giữ Xu: ${eco.sides.ally.coins}`);
  assert.ok(countDiggers(eco) >= 5);

  const push = setup('push');
  assert.deepEqual(push.events, [{ type: 'ai_emote', emote: 'all_out' }]);
  assert.ok(push.aiTimer <= 0.3);
  aiThink(push, 'ally', AI_PROFILES.balanced);
  assert.equal(push.sides.ally.stones, 0, 'dốc hết Đá');
  assert.ok(push.sides.ally.coins < sim.summonCost(push.sides.ally) || sim.firstEmptyCell(push.sides.ally.board) < 0);

  assert.equal(sim.setAiDirective(push, null), true);
  assert.equal(push.aiDirective, null);
  // Lệnh chỉ áp cho Bot AI, không đụng bàn của Bạn hay bot mô phỏng chạy bên player.
  const mine = setup('push');
  const stones = mine.sides.player.stones;
  sim.tick(mine, 0.5);
  assert.equal(mine.sides.player.stones, stones);
  push.status = 'lost';
  assert.equal(sim.setAiDirective(push, 'economy'), false);
});

function countDiggers(state) {
  return state.sides.ally.board.reduce((n, c) => n + (c.unitId === 'copper_digger' ? c.count : 0), 0);
}

test('i18n Bot AI: đủ 12 locale, không còn gọi là Đồng Đội', () => {
  const keys = ['ally.pill', 'ally.pickTitle', 'ally.balanced.desc', 'ally.miner.desc', 'ally.support.desc', 'ally.explain1', 'ally.explain2', 'ally.economy',
    'ally.push', 'ally.economy.desc', 'ally.push.desc', 'ally.auto', 'ally.coopTip', 'emote.save_up', 'emote.all_out'];
  assert.equal(LOCALE_IDS.length, 12);
  assert.ok(!LOCALE_IDS.includes('ru'));
  for (const locale of LOCALE_IDS) for (const key of keys) assert.ok(dict[locale][key]?.trim(), `${locale} ${key}`);
  assert.doesNotMatch(Object.values(dict.vi).join('\n'), /Đồng Đội/);
});

test('âm trận: so sánh state ra đúng hit / kill / coin, trận mới không kêu', () => {
  const state = game();
  state.enemies = [{ uid: 1, hp: 10, dead: false }, { uid: 2, hp: 10, dead: false }];
  const first = sampleCombat(state, null);
  assert.deepEqual(first.cues, { hit: false, kill: false, coin: false });
  state.enemies[0].hp = 4;
  state.enemies.pop();
  state.sides.player.coins += 5;
  assert.deepEqual(sampleCombat(state, first.sample).cues, { hit: true, kill: true, coin: true });
  assert.deepEqual(sampleCombat(game(2), first.sample).cues, { hit: false, kill: false, coin: false });
});

test('nhạc nền: chỉ sóng mềm, nốt ngũ cung, lặp kín vòng, Trận dày hơn Sảnh', () => {
  const count = { lobby: 0, battle: 0 };
  for (const scene of ['lobby', 'battle']) {
    for (let step = 0; step < LOOP_STEPS; step++) {
      for (const note of notesAt(scene, step)) {
        count[scene] += 1;
        assert.ok(['sine', 'triangle'].includes(note.type));
        assert.ok([0, 2, 4, 7, 9].includes(note.midi % 12), `nốt ${note.midi}`);
      }
    }
    assert.deepEqual(notesAt(scene, LOOP_STEPS), notesAt(scene, 0));
  }
  assert.ok(count.battle > count.lobby);
});

test('quảng cáo xen kẽ: chỉ giữa trận, cách nhau 3 phút, người Bỏ QC và bản không có quảng cáo thì bỏ qua', () => {
  const shown = [];
  const adapter = createAndroidPlayAdapter(() => ({ showRewarded: async () => ({ rewarded: true }), showInterstitial: async (p) => { shown.push(p); } }));
  const later = Date.now() + INTERSTITIAL_COOLDOWN_MS;
  assert.equal(betweenMatches(adapter, true, later), false);
  assert.equal(betweenMatches(createAndroidPlayAdapter(() => undefined), false, later), false);
  assert.equal(betweenMatches(createHtml5PortalAdapter({}), false, later), false);
  assert.equal(betweenMatches(adapter, false, later), true);
  assert.equal(betweenMatches(adapter, false, later + 1000), false);
  assert.equal(betweenMatches(adapter, false, later + INTERSTITIAL_COOLDOWN_MS), true);
  assert.deepEqual(shown, ['between_matches', 'between_matches']);
});

// ---------------------------------------------------------------- Sự Kiện Hằng Ngày & Ưu Đãi Hôm Nay

// 2027-01-04 là Thứ Hai.
const WEEK = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'];

test('lịch sự kiện: 7 chủ đề T2→CN, lặp đều theo tuần, mỗi ngày 3–4 mốc dễ → khó', () => {
  assert.deepEqual(WEEK.map((d) => daily.themeFor(d).id), [...daily.THEME_IDS]);
  assert.equal(daily.themeFor('2027-01-11').id, 'lucky');
  for (const theme of daily.THEMES) {
    assert.ok(theme.missions.length >= 3 && theme.missions.length <= 4, theme.id);
    assert.ok(theme.missions.every((m, i, all) => i === 0 || m.shards >= all[i - 1].shards), theme.id);
  }
});

test('sự kiện: nhận từng mốc / tất cả đúng 1 lần, sang ngày chỉ reset tiến độ, vặn lùi giờ không nhận lại', () => {
  const save = Object.assign(defaultSave(), { coins: 500, gems: 40, skins: ['dice_cobalt'], bestWave: 33 });
  const [mon, tue] = WEEK;
  assert.equal(daily.claimMissions(save, mon), false);
  daily.bumpDaily(save, mon, { summons: 12, gambles: 3 });
  assert.equal(daily.claimableCount(save, mon), 2);
  assert.ok(daily.claimMissions(save, mon, 0));
  assert.equal(daily.claimMissions(save, mon, 0), false);
  assert.deepEqual([save.skinShards, save.coins], [5, 650]);
  assert.ok(daily.claimMissions(save, mon));
  assert.equal(save.skinShards, 13);
  assert.equal(daily.claimableCount(save, mon), 0);
  const keys = { ...save.keys };
  daily.bumpDaily(save, tue, { merges: 3 });
  assert.deepEqual(save.eventDay, { day: tue, progress: { merges: 3 }, claimed: [], doubled: [] });
  assert.deepEqual([save.skinShards, save.coins, save.gems, save.skins, save.bestWave, save.keys], [13, 650, 40, ['dice_cobalt'], 33, keys]);
  daily.bumpDaily(save, mon, { summons: 99 });
  assert.equal(daily.claimableCount(save, mon), 0);
  assert.equal(daily.claimMissions(save, mon), false);
  assert.equal(save.eventDay.day, tue);
});

test('sự kiện: wave giữ mốc cao nhất; chỉ tính thao tác của người chơi; ×2 mỗi mốc 1 lần', () => {
  const save = defaultSave();
  const day = WEEK[2];
  daily.bumpDaily(save, day, { wave: 12 });
  daily.bumpDaily(save, day, { wave: 8 });
  assert.equal(save.eventDay.progress.wave, 12);
  assert.deepEqual(daily.dailyDelta([{ type: 'upgrade', side: 'player' }, { type: 'upgrade', side: 'ally' }, { type: 'summon', side: 'ally' }]), { upgrades: 1 });
  assert.equal(daily.doubleMission(save, day, 0), false);
  daily.claimMissions(save, day, 0);
  assert.ok(daily.doubleMission(save, day, 0));
  assert.equal(daily.doubleMission(save, day, 0), false);
  assert.equal(save.skinShards, 10);
});

test('Ưu Đãi Hôm Nay: 4 ô xác định theo ngày, mua 1 lần, không âm tiền, ô miễn phí ×2 đúng 1 lần', () => {
  const save = defaultSave();
  const day = WEEK[0];
  assert.deepEqual(daily.dealsFor(save, day), daily.dealsFor(defaultSave(), day));
  assert.deepEqual(daily.dealsFor(save, day).map((d) => d.kind), ['free', 'skin', 'key', 'shards']);
  assert.equal(daily.buyDeal(save, day, 1), false);
  assert.equal(daily.doubleFreeDeal(save, day), false);
  assert.ok(daily.buyDeal(save, day, 0));
  assert.equal(daily.buyDeal(save, day, 0), false);
  assert.ok(daily.doubleFreeDeal(save, day));
  assert.equal(daily.doubleFreeDeal(save, day), false);
  Object.assign(save, { gems: 5000, coins: 5000 });
  const skin = daily.dealsFor(save, day)[1].skin;
  assert.ok(daily.buyDeal(save, day, 1));
  assert.equal(daily.dealsFor(save, day)[1].skin, skin);
  assert.ok(daily.buyDeal(save, day, 3));
  assert.equal(save.skinShards, 20);
  assert.equal(daily.buyDeal(save, day, 3), false);
  assert.ok(save.gems >= 0 && save.coins >= 0);
  assert.ok(daily.buyDeal(save, WEEK[1], 0));
  assert.equal(daily.buyDeal(save, day, 2), false);
});

test('skin sự kiện: chỉ đổi bằng Mảnh Skin, không bán bằng Đá; save v9 migrate êm', () => {
  const save = wealthy({ skinShards: 100 });
  for (const id of Object.keys(daily.EVENT_SKINS)) {
    assert.equal(shop.getSkin(id).unlockSource, 'event');
    assert.equal(shop.buySkin(save, id), false);
  }
  assert.equal(daily.buyEventSkin(save, 'dice_clover'), false);
  assert.ok(daily.buyEventSkin(save, 'fx_clover'));
  assert.equal(daily.buyEventSkin(save, 'fx_clover'), false);
  assert.equal(save.skinShards, 10);
  const old = migrate({ schema: 9, coins: 7, gems: 3, skins: ['dice_cobalt'], eventClaimed: [15], eventWeek: '2027-W01' });
  assert.deepEqual([old.coins, old.gems, old.skins, old.eventClaimed, old.skinShards, old.eventDay.day], [7, 3, ['dice_cobalt'], [15], 0, '']);
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(save))), save);
});

test('i18n: chủ đề, nhiệm vụ sự kiện đủ 12 locale', () => {
  for (const id of LOCALE_IDS) {
    for (const theme of daily.THEMES) {
      for (const key of [`ev.theme.${theme.id}.name`, `ev.theme.${theme.id}.desc`]) assert.ok(dict[id][key]?.trim(), `${id}.${key}`);
      for (const m of theme.missions) assert.ok(dict[id][`ev.m.${m.metric}`]?.includes('{n}'), `${id}.${m.metric}`);
    }
  }
});
