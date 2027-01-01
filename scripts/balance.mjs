// Mô phỏng 50 wave: 3 kiểu người chơi × 3 profile AI đồng đội × N seed.
// Dùng: node scripts/balance.mjs [--seeds 16] [--base 1000] [--set hpGrowth=1.1] [--verbose]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { WAVE_TUNING, rebuildWaves } from '../src/game/waves.ts';
import { AI_PROFILES } from '../src/game/ai.ts';
import { runMatch } from './run-match.mjs';

if (!isMainThread) {
  Object.assign(WAVE_TUNING, workerData.tuning);
  rebuildWaves();
  parentPort.on('message', (job) => parentPort.postMessage(runMatch(job)));
} else {
  await main();
}

function args() {
  const out = { seeds: 16, base: 1000, tuning: {}, verbose: false, extra: {} };
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--seeds') out.seeds = Number(a[++i]);
    else if (a[i] === '--base') out.base = Number(a[++i]);
    else if (a[i] === '--verbose') out.verbose = true;
    // --relics id,id,id (cấp 5) và --event id để soi bùa/sự kiện; mặc định trận gốc không bùa.
    else if (a[i] === '--relics') {
      out.extra.equippedRelics = a[++i].split(',');
      out.extra.relicLevels = Object.fromEntries(out.extra.equippedRelics.map((id) => [id, 5]));
    } else if (a[i] === '--event') out.extra.event = a[++i];
    else if (a[i] === '--set') {
      const [key, value] = a[++i].split('=');
      if (!(key in WAVE_TUNING)) throw new Error(`Không có thông số ${key}`);
      out.tuning[key] = Number(value);
    }
  }
  if (!(out.seeds >= 12)) throw new Error('--seeds phải >= 12');
  return out;
}

function runAll(jobs, tuning) {
  const size = Math.max(1, Math.min(os.availableParallelism() - 2, jobs.length));
  const results = [];
  let next = 0;
  return Promise.all(Array.from({ length: size }, () => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { tuning } });
    const feed = () => {
      if (next < jobs.length) worker.postMessage(jobs[next++]);
      else worker.terminate().then(resolve);
    };
    worker.on('message', (r) => { results.push(r); feed(); });
    worker.on('error', reject);
    feed();
  }))).then(() => results.sort((a, b) => a.seed - b.seed));
}

function summarize(rows) {
  const n = rows.length;
  const avg = (f) => rows.reduce((s, r) => s + f(r), 0) / n;
  const waves = rows.map((r) => r.wave).sort((a, b) => a - b);
  return {
    n,
    win: avg((r) => (r.won ? 1 : 0)),
    wave: avg((r) => r.wave),
    min: waves[0],
    max: waves[n - 1],
    time: avg((r) => r.time),
    mythics: avg((r) => r.mythics),
    myMythics: avg((r) => r.myMythics),
    peak: avg((r) => r.peak),
    overrun: rows.filter((r) => r.reason === 'overrun').length,
    boss: rows.filter((r) => r.reason === 'boss_timeout').length,
  };
}

function pct(v) { return `${(v * 100).toFixed(0)}%`; }
function clock(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; }

function line(label, s) {
  console.log(
    `${label.padEnd(20)} ${String(s.n).padStart(3)}  ${pct(s.win).padStart(5)}  ${s.wave.toFixed(1).padStart(6)}  ${`${s.min}-${s.max}`.padStart(7)}  ${clock(s.time).padStart(6)}  ${s.mythics.toFixed(2).padStart(9)}  ${s.myMythics.toFixed(2).padStart(7)}  ${s.peak.toFixed(0).padStart(8)}  ${`${s.overrun}/${s.boss}`.padStart(11)}`,
  );
}

async function main() {
  const opt = args();
  const profiles = Object.keys(AI_PROFILES);
  const bots = ['afk', 'casual', 'smart'];
  const jobs = [];
  for (const bot of bots) for (const profile of profiles) {
    for (let i = 0; i < opt.seeds; i++) jobs.push({ bot, profile, seed: opt.base + i * 7919, ...opt.extra });
  }
  const started = Date.now();
  const results = await runAll(jobs, opt.tuning);

  console.log(`\nBẢNG CÂN BẰNG 50 WAVE — ${opt.seeds} seed/tổ hợp, seed gốc ${opt.base}`);
  console.log('Người chơi + AI       trận  thắng  WaveTB  min-max  TG trận  Thần (2 bên)  (bạn)  đỉnh quái  thua tràn/Boss');
  const total = {};
  for (const bot of bots) {
    for (const profile of profiles) {
      line(`${bot} + ${profile}`, summarize(results.filter((r) => r.bot === bot && r.profile === profile)));
    }
    total[bot] = summarize(results.filter((r) => r.bot === bot));
    line(`== ${bot.toUpperCase()} (gộp)`, total[bot]);
  }
  if (opt.verbose) {
    for (const bot of bots) {
      console.log(bot, results.filter((r) => r.bot === bot).map((r) => (r.won ? 'W' : `${r.wave}${r.reason === 'boss_timeout' ? 'b' : ''}`)).join(' '));
    }
  }

  console.log('\nBOT AI LÚC HẾT WAVE 2 (trung bình)   quân  triệu hồi  cược  (max quân)');
  const early = [];
  for (const profile of profiles) {
    const rows = results.filter((r) => r.profile === profile && r.wave2).map((r) => r.wave2);
    const avg = (key) => rows.reduce((s, r) => s + r[key], 0) / rows.length;
    const max = Math.max(...rows.map((r) => r.units));
    early.push({ units: avg('units'), gambles: avg('gambles') });
    console.log(`${profile.padEnd(36)} ${avg('units').toFixed(2).padStart(5)}  ${avg('summons').toFixed(2).padStart(9)}  ${avg('gambles').toFixed(2).padStart(4)}  ${String(max).padStart(10)}`);
  }

  const afk = results.filter((r) => r.bot === 'afk');
  const checks = [
    ['AFK thắng Wave 50 = 0%', total.afk.win === 0],
    ['AFK: ≤10% trận qua được Wave 30', afk.filter((r) => r.wave > 30).length / afk.length <= 0.1],
    ['AFK: Wave TB ≤ 30', total.afk.wave <= 30],
    ['Casual: Wave TB 30–48', total.casual.wave >= 30 && total.casual.wave <= 48],
    ['Casual: thắng 20–50%', total.casual.win >= 0.2 && total.casual.win <= 0.5],
    ['Smart: thắng ≥75%', total.smart.win >= 0.75],
    ['Smart: TB tự rèn ≥1 Thần Thoại', total.smart.myMythics >= 1],
    ['Bot AI hết Wave 2: ≤6 quân TB, 0 lượt cược', early.every((e) => e.units <= 6 && e.gambles === 0)],
    ['Không có Xu/Đá âm hoặc NaN', results.every((r) => !r.nanSeen)],
  ];
  console.log('');
  for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  console.log(`\n${results.length} trận trong ${((Date.now() - started) / 1000).toFixed(1)}s`);
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
}
