// Visitor statistics for all Hamstr sites: hamstr.online, bet., price. and the games. One Durable Object, 'main'.
//
// No cookies and no profiles. Only counters per day are kept. To count a visitor once a day, the object builds
// a hash of IP + browser with a random salt. Salt and hashes are thrown away at midnight (Zurich), the IP is never stored.
//
//   POST /stats/hit    {k:'v', p, r, u, b}   page view: path, referring host, utm_source, "first seen" bucket (games only)
//                      {k:'p', p}            still here, sent every 2 minutes while the page is visible
//                      {k:'e', p, n, g}      something happened in a game, for example start / tanks
//   POST /stats/login  {pw}                  -> {token}      pw = the secret ADMIN_KEY, set with: npx wrangler secret put ADMIN_KEY
//   POST /stats/data   {days}  Authorization: Bearer token   -> counters for the admin page, now and then with a fresh token,
//                      so a device in use stays logged in. A new ADMIN_KEY logs every device out.
import { DurableObject } from 'cloudflare:workers';
import { hash } from './wallet.js';

const TZ = 'Europe/Zurich', KEEP = 400, ROWS_A_DAY = 45000, MAX_KEYS = 150, LIVE = 190e3, STAY = 30 * 60e3, TOKEN_DAYS = 400, MIN_PW = 12;
const HOSTS = { 'https://www.hamstr.online': 'hamstr', 'https://hamstr.online': 'hamstr', 'https://bet.hamstr.online': 'bet', 'https://price.hamstr.online': 'price' };
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|curl|wget|python|axios|node-fetch|facebookexternalhit|whatsapp|telegram|discord/i;
const EVENTS = new Set(['start', 'end', 'online', 'quest', 'buy']);
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const clock = ms => { const p = Object.fromEntries(fmt.formatToParts(ms).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour, m: +p.minute }; };
const shift = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);

// Same page = same key: without language, query, addresses and ids. Nothing personal can end up in a path this way.
export function cleanPath(p) {
  let s = String(p || '/').split(/[?#]/)[0].toLowerCase().slice(0, 200).replace(/^\/(de|en)(?=\/|$)/, '').replace(/\/index\.html$/, '').replace(/\/{2,}/g, '/').replace(/\/+$/, '');
  s = s.split('/').map(x => (/^0x|\d{3,}|^\d+$|%|@/.test(x) || x.length > 32 ? ':id' : x.replace(/[^a-z0-9._:-]/g, ''))).slice(0, 5).join('/');
  return s || '/';
}
export function place(host, path) {
  let site = host, page = cleanPath(path);
  if (site === 'hamstr' && /^\/games(\/|$)/.test(page)) { site = 'games'; page = page.slice(6) || '/'; }
  else if (site === 'hamstr' && /^\/preisvergleich(\/|$)/.test(page)) { site = 'price'; page = page.slice(15) || '/'; }
  return { site, page };
}
const NAMES = [[/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X'], [/(^|\.)google\./, 'Google'], [/(^|\.)(discord\.com|discordapp\.com|discord\.gg)$/, 'Discord'], [/(^|\.)(t\.me|telegram\.org)$/, 'Telegram'], [/(^|\.)reddit\.com$/, 'Reddit'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)facebook\.com$/, 'Facebook'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)github\.com$/, 'GitHub'], [/(^|\.)whatsapp\.com$/, 'WhatsApp']];
export function source(ref, utm) {
  const u = String(utm || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 30); if (u) return { twitter: 'X', x: 'X', discord: 'Discord', telegram: 'Telegram', google: 'Google' }[u] || 'utm: ' + u;
  const h = String(ref || '').toLowerCase().slice(0, 80); if (!h || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) || /(^|\.)hamstr\.online$/.test(h)) return 'Direkt';
  const n = NAMES.find(x => x[0].test(h)); return n ? n[1] : h.replace(/^www\./, '');
}
const device = ua => (/ipad|tablet|android(?!.*mobile)/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Handy' : 'Computer');

async function ticket(key) { const until = Date.now() + TOKEN_DAYS * 864e5; return until + '.' + await sign(key, 'stats:' + until); }
async function sign(key, text) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
// both sides are signed with a throwaway key first, so the comparison tells nothing about the password
async function same(a, b) { const k = crypto.randomUUID(); return await sign(k, a) === await sign(k, b); }

export async function statsApi(req, env, path) {
  const origin = req.headers.get('Origin') || '', dev = env.STATS_DEV === '1' && LOCAL.test(origin);
  const host = HOSTS[origin] || (dev ? 'hamstr' : ''); if (!host) return new Response('forbidden', { status: 403 });
  const head = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...head, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type, authorization', 'Access-Control-Max-Age': '86400' } });
  const say = (o, status = 200) => Response.json(o, { status, headers: head }), done = () => new Response(null, { status: 204, headers: head });
  if (req.method !== 'POST') return say({ error: 'post only' }, 405);
  let b;
  try { const t = await req.text(); if (t.length > 2000) throw 0; b = JSON.parse(t); if (!b || typeof b !== 'object') throw 0; } catch (e) { return say({ error: 'bad request' }, 400); }
  const ip = req.headers.get('CF-Connecting-IP') || 'local', ua = (req.headers.get('User-Agent') || '').slice(0, 300), main = () => env.STATS.get(env.STATS.idFromName('main'));

  if (path === 'hit') {
    if (!ua || BOT.test(ua) || !['v', 'p', 'e'].includes(b.k)) return done();
    const at = place(dev && ['bet', 'price'].includes(b.dev) ? b.dev : host, b.p);
    if (b.k === 'e' && (at.site !== 'games' || !EVENTS.has(b.n) || !/^[a-z0-9-]{1,24}$/.test(b.g || ''))) return done();
    await main().hit({ k: b.k, ...at, ev: b.k === 'e' ? b.n + ':' + b.g : '', ref: source(b.r, b.u), back: ['new', 'd1', 'week', 'later'].includes(b.b) ? b.b : '', land: String(req.cf?.country || '??').slice(0, 2), dev: device(ua) }, ip + '|' + ua);
    return done();
  }
  const key = env.ADMIN_KEY || ''; if (key.length < MIN_PW) return say({ error: key ? 'password too short' : 'no password yet' }, 503);
  if (path === 'login') {
    const who = await hash('login:' + key + ip);
    if (!await main().mayTry(who)) return say({ error: 'slow down' }, 429);
    if (typeof b.pw !== 'string' || !await same(b.pw, key)) return say({ error: 'wrong password' }, 401);
    await main().forget(who);
    return say({ token: await ticket(key) });
  }
  const [until, sig] = (req.headers.get('Authorization') || '').replace(/^Bearer /, '').split('.');
  if (!sig || !(+until > Date.now()) || !await same(sig, await sign(key, 'stats:' + until))) return say({ error: 'login' }, 401);
  const out = await main().data(Math.min(365, Math.max(1, Math.trunc(+b.days) || 7)));
  return say(+until - Date.now() < (TOKEN_DAYS - 7) * 864e5 ? { ...out, token: await ticket(key) } : out);
}

export class Stats extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.busy = new Map();
    this.sql.exec('CREATE TABLE IF NOT EXISTS c (day TEXT, site TEXT, dim TEXT, key TEXT, n INTEGER, PRIMARY KEY (day, site, dim, key)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS seen (h TEXT, site TEXT, PRIMARY KEY (h, site)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS live (h TEXT PRIMARY KEY, site TEXT, page TEXT, t INTEGER) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS tries (h TEXT PRIMARY KEY, n INTEGER, t INTEGER) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID');
    this.m = Object.fromEntries(this.sql.exec('SELECT k, v FROM meta').toArray().map(r => [r.k, r.v]));
  }
  put(k, v) { this.m[k] = String(v); this.sql.exec('INSERT OR REPLACE INTO meta VALUES (?, ?)', k, String(v)); }
  used() { return +this.m.rows || 0; }
  // the first call of a new day (or the alarm) forgets everyone from yesterday
  async today() {
    const c = clock(Date.now());
    if (this.m.day !== c.day) {
      for (const t of ['seen', 'live', 'tries']) this.sql.exec('DELETE FROM ' + t);
      this.sql.exec('DELETE FROM c WHERE day < ?', shift(c.day, -KEEP));
      this.put('salt', crypto.randomUUID() + crypto.randomUUID()); this.put('rows', 0); this.put('day', c.day); this.wrote = 0;
      await this.ctx.storage.setAlarm(Date.now() + ((23 - c.h) * 60 + 61 - c.m) * 60e3);
    }
    return c;
  }
  async alarm() { const was = this.m.day; await this.today(); if (this.m.day === was) await this.ctx.storage.setAlarm(Date.now() + 3600e3); }
  run(q, ...a) { const r = this.sql.exec(q, ...a); const rows = r.toArray(); this.wrote = (this.wrote || 0) + r.rowsWritten; return rows; }
  add(day, site, dim, key, n = 1) {
    if ((dim === 'page' || dim === 'ref' || dim === 'min') && !this.sql.exec('SELECT 1 FROM c WHERE day = ? AND site = ? AND dim = ? AND key = ?', day, site, dim, key).toArray().length
      && this.sql.exec('SELECT COUNT(*) AS n FROM c WHERE day = ? AND site = ? AND dim = ?', day, site, dim).one().n >= MAX_KEYS) key = '(andere)';
    this.run('INSERT INTO c VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n', day, site, dim, key, n);
  }
  fresh(h, site) { if (this.sql.exec('SELECT 1 FROM seen WHERE h = ? AND site = ?', h, site).toArray().length) return false; this.run('INSERT INTO seen VALUES (?, ?)', h, site); return true; }
  async hit(e, who) {
    const { day, h: hour } = await this.today(), now = Date.now();
    if (this.used() >= ROWS_A_DAY) return;                   // the free plan is shared with the online games: rather count less than break them
    const h = (await hash(this.m.salt + who)).slice(0, 24);
    const b = this.busy.get(h) || { t: now, n: 0 }; if (now - b.t > 600e3) { b.t = now; b.n = 0; } if (++b.n > 150) return; this.busy.set(h, b); if (this.busy.size > 5000) this.busy.clear();
    if (e.k === 'e') this.add(day, 'games', 'ev', e.ev);
    else {
      const old = this.sql.exec('SELECT site, t FROM live WHERE h = ?', h).toArray()[0];
      this.run('INSERT OR REPLACE INTO live VALUES (?, ?, ?, ?)', h, e.site, e.page, now);
      if (e.k === 'p') this.add(day, e.site, 'min', e.page, 2);
      else {
        this.add(day, e.site, 'pv', ''); this.add(day, e.site, 'page', e.page); this.add(day, '*', 'hour', String(hour).padStart(2, '0'));
        if (old && old.site !== e.site && now - old.t < STAY) this.add(day, '*', 'flow', old.site + '>' + e.site);
        for (const s of ['*', e.site]) if (this.fresh(h, s)) { this.add(day, s, 'v', ''); this.add(day, s, 'ref', s !== '*' && old ? 'Von Hamstr' : e.ref); this.add(day, s, 'land', e.land); this.add(day, s, 'dev', e.dev); }
        if (e.back) this.add(day, 'games', 'back', e.back);
      }
    }
    this.put('rows', this.used() + this.wrote + 1); this.wrote = 0;
  }
  async mayTry(h) {
    await this.today(); const now = Date.now(), r = this.sql.exec('SELECT n, t FROM tries WHERE h = ?', h).toArray()[0], n = r && now - r.t < 900e3 ? r.n : 0;
    if (n >= 10) return false;
    this.sql.exec('INSERT OR REPLACE INTO tries VALUES (?, ?, ?)', h, n + 1, n ? r.t : now); return true;
  }
  forget(h) { this.sql.exec('DELETE FROM tries WHERE h = ?', h); }
  async data(days) {
    const { day } = await this.today(), from = shift(day, 1 - days), all = (q, ...a) => this.sql.exec(q, ...a).toArray();
    return {
      now: Date.now(), day, from, days, since: all('SELECT MIN(day) AS d FROM c')[0].d, full: this.used() >= ROWS_A_DAY, used: Math.round(this.used() / ROWS_A_DAY * 100),
      live: all('SELECT site, page, COUNT(*) AS n FROM live WHERE t > ? GROUP BY site, page ORDER BY n DESC', Date.now() - LIVE),
      line: all("SELECT day, site, dim, n FROM c WHERE day >= ? AND dim IN ('v', 'pv')", from),
      before: all("SELECT site, dim, SUM(n) AS n FROM c WHERE day >= ? AND day < ? AND dim IN ('v', 'pv') GROUP BY site, dim", shift(from, -days), from),
      sums: all("SELECT site, dim, key, SUM(n) AS n FROM c WHERE day >= ? AND dim NOT IN ('v', 'pv', 'back') GROUP BY site, dim, key ORDER BY n DESC", from),
      back: all("SELECT day, key, n FROM c WHERE dim = 'back' AND day >= ?", shift(from, -1)),
    };
  }
}
