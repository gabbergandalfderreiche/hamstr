// Candle Runner, track of the day: leaderboard. One Durable Object per day.
//
// The browser sends the inputs of a run, never just a score. This object runs the same rules (sim.js) over them
// and only the result it finds itself is counted. Nobody types a name: a player picks three numbers,
// the game makes a funny name out of them. Kept per player: hash of a random key, name numbers, look, best run.
// Everything is deleted KEEP days later.
//
//   POST /daily/list  {key?, day?}               -> {day, now, total, me, top}      day: today (default) or yesterday
//   POST /daily/run   {key, day, name, look, run} -> the same + {ok: the score that was found}
//   POST /daily/name  {key, name, look}          -> list of today
//   POST /daily/watch {day, rank}                -> {run, name, look}    only for past days, so nobody can copy a run
import { DurableObject } from 'cloudflare:workers';
import Sim from '../../web/public/games/candle-runner/sim.js';
import data from '../../web/public/games/candle-runner/assets/btc-daily.json';
import { okLook, hash } from './wallet.js';

const TOP = 50, KEEP = 8, GRACE = 15 * 60e3, DAY = 864e5, MAX_INPUTS = 3000;
const dayOf = ms => new Date(ms).toISOString().slice(0, 10);
const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d);
const okName = n => Array.isArray(n) && n.length === 3 && n.every((x, i) => Number.isInteger(x) && x >= 0 && x < [24, 24, 100][i]);
const okKey = k => typeof k === 'string' && /^[0-9a-f]{32}$/.test(k);

export async function dailyApi(req, env, path, origin) {
  const head = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' } });
  const now = Date.now(), say = (o, status = 200) => Response.json({ now, ...o }, { status, headers: head });
  if (req.method !== 'POST') return say({ error: 'post only' }, 405);
  let b;
  try { const t = await req.text(); if (t.length > 60000) throw 0; b = JSON.parse(t); if (!b || typeof b !== 'object') throw 0; } catch (e) { return say({ error: 'bad request' }, 400); }
  const today = dayOf(now), yesterday = dayOf(now - DAY);
  const gate = env.WALLET.get(env.WALLET.idFromName('gate:' + await hash(req.headers.get('CF-Connecting-IP') || 'local')));
  if (!await gate.allow('daily-' + path, path === 'run' ? 60 : 150)) return say({ error: 'slow down' }, 429);
  if (b.key !== undefined && !okKey(b.key)) return say({ error: 'bad key' }, 400);
  const pid = b.key ? await hash('daily:' + b.key) : '', board = d => env.DAILY.get(env.DAILY.idFromName(d));

  if (path === 'list') {
    const d = b.day === undefined ? today : b.day; if (d !== today && d !== yesterday) return say({ error: 'no such day' }, 404);
    return say(await board(d).list(d, pid));
  }
  if (path === 'watch') {
    if (b.day !== yesterday || !Number.isInteger(b.rank) || b.rank < 1 || b.rank > TOP) return say({ error: 'no such run' }, 404);
    const r = await board(b.day).watch(b.rank); return r ? say(r) : say({ error: 'no such run' }, 404);
  }
  if (!pid || !okName(b.name)) return say({ error: 'bad player' }, 400);
  const look = okLook(b.look) || {};
  if (path === 'name') return say(await board(today).rename(today, pid, b.name, look));
  // a run that was started just before midnight still counts for its day
  if (!isDay(b.day) || b.day !== today && !(b.day === yesterday && dayOf(now - GRACE) === yesterday)) return say({ error: 'day is over', day: today }, 409);
  const r = b.run;
  if (!r || typeof r !== 'object' || r.v !== Sim.VERSION) return say({ error: 'old version' }, 426);
  if (r.chapter !== 'daily-' + b.day || !Array.isArray(r.inputs) || r.inputs.length > MAX_INPUTS) return say({ error: 'bad run' }, 400);
  const a = await board(b.day).run(b.day, pid, b.name, look, r); return a ? say(a) : say({ error: 'run does not check out' }, 422);
}

export class Daily extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS runs (pid TEXT PRIMARY KEY, score INTEGER, pct INTEGER, win INTEGER, at INTEGER, name TEXT, look TEXT, run TEXT)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS best ON runs (score DESC, at)');
  }
  list(day, pid) {
    const top = this.sql.exec('SELECT pid, score, pct, win, name, look FROM runs ORDER BY score DESC, at LIMIT ' + TOP).toArray()
      .map(r => ({ score: r.score, pct: r.pct, win: !!r.win, name: JSON.parse(r.name), look: JSON.parse(r.look), ...(r.pid === pid ? { me: true } : {}) }));
    const mine = pid ? this.sql.exec('SELECT score, at FROM runs WHERE pid = ?', pid).toArray()[0] : null;
    const me = mine ? { score: mine.score, rank: this.sql.exec('SELECT COUNT(*) AS n FROM runs WHERE score > ? OR (score = ? AND at < ?)', mine.score, mine.score, mine.at).one().n + 1 } : null;
    return { day, total: this.sql.exec('SELECT COUNT(*) AS n FROM runs').one().n, me, top };
  }
  async run(day, pid, name, look, r) {
    const run = { v: r.v, chapter: 'daily-' + day, seed: Sim.dailySeed(day), inputs: r.inputs, ticks: r.ticks, score: r.score, coins: r.coins, days: r.days, win: r.win };
    if (r.seed !== run.seed || !Sim.verify(data, run)) return null;      // the run is played again here
    const old = this.sql.exec('SELECT score FROM runs WHERE pid = ?', pid).toArray()[0];
    if (!old || run.score > old.score) {
      // each millisecond only once, so two equal scores always have a clear order
      const last = this.sql.exec('SELECT MAX(at) AS m FROM runs').one().m || 0, at = Math.max(Date.now(), last + 1);
      this.sql.exec('INSERT OR REPLACE INTO runs VALUES (?,?,?,?,?,?,?,?)', pid, run.score, Math.min(100, Math.floor(run.days / 330 * 100)), run.win ? 1 : 0, at, JSON.stringify(name), JSON.stringify(look), JSON.stringify(run));
      if (!await this.ctx.storage.getAlarm()) await this.ctx.storage.setAlarm(Date.parse(day) + KEEP * DAY);
    } else this.sql.exec('UPDATE runs SET name = ?, look = ? WHERE pid = ?', JSON.stringify(name), JSON.stringify(look), pid);
    return { ok: run.score, ...this.list(day, pid) };
  }
  rename(day, pid, name, look) { this.sql.exec('UPDATE runs SET name = ?, look = ? WHERE pid = ?', JSON.stringify(name), JSON.stringify(look), pid); return this.list(day, pid); }
  watch(rank) {
    const r = this.sql.exec('SELECT run, name, look FROM runs ORDER BY score DESC, at LIMIT 1 OFFSET ?', rank - 1).toArray()[0];
    return r ? { run: JSON.parse(r.run), name: JSON.parse(r.name), look: JSON.parse(r.look) } : null;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
