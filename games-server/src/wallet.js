// Sats purse (play money without any value), one Durable Object per secret code.
//
// No account, no mail, no password: whoever knows the code can open the purse.
// The object stores balance, earned total, day, owned items and the look only. Its name is a hash of the code,
// so the code itself is never stored and never part of an address.
//
//   POST /wallet/new   {bal,total,day,own,look} -> {code, bal, total, day, own, look}   (the others answer the same without code)
//   POST /wallet/open  {code}            -> {bal, total, day}            (404: no such purse)
//   POST /wallet/sync  {code, op}        -> {bal, total, day}
//        op = {id, d, t, bb, day}: change of balance, newly earned, daily bonus contained in d, day of the device
//        optional: buy = [item ids] now owned, look = {c,head,face,neck,trail}
//        the same op id is only counted once, so a lost answer can simply be sent again
//   POST /wallet/gift  {code, gift}      -> {got, bal, ...}   (404: no such gift, 409: another purse took it)
import { DurableObject } from 'cloudflare:workers';

const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';      // no I, L, O, U
const START = 500, MAX_BAL = 1e7, MAX_IMPORT = 100000, MAX_EARN_DAY = 50000, KEEP_OPS = 40;

// Gifts, each for one purse and one time. Only the SHA-256 of 'gift:' + gift code is kept here, the code itself is nowhere in the repo.
const GIFTS = {
  '399bb65c0b98398dec71165b218ed188d12abec298290a5c4b39d51fd141e355': 1000000,
};

export function cleanCode(s) {
  let c = String(s || '').slice(0, 60).toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (c.length === 19 && c.startsWith('HAM')) c = c.slice(3);
  c = c.replace(/O/g, '0').replace(/[IL]/g, '1');
  return c.length === 16 && [...c].every(x => ABC.includes(x)) ? c : '';
}
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => ABC[b & 31]).join('');   // 80 random bits
const pretty = c => 'HAM-' + c.match(/.{4}/g).join('-');
const int = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.trunc(v))) : lo);
const dayOf = ms => new Date(ms).toISOString().slice(0, 10);
const okDay = d => typeof d === 'string' && [-1, 0, 1].some(n => dayOf(Date.now() + n * 864e5) === d);
const ID = /^[a-z0-9-]{1,24}$/, SLOTS = ['c', 'head', 'face', 'neck', 'trail', 'back', 'pet', 'win'];
const okOwn = a => (Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && ID.test(x)))].slice(0, 200) : []);
export function okLook(l) { if (!l || typeof l !== 'object') return null; const o = {}; for (const k of SLOTS) if (typeof l[k] === 'string' && ID.test(l[k])) o[k] = l[k]; return o; }
export async function hash(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function walletApi(req, env, path, origin) {
  const head = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'no-store' };
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { ...head, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' } });
  }
  const say = (o, status = 200) => Response.json(o, { status, headers: head });
  if (req.method !== 'POST') return say({ error: 'post only' }, 405);
  let b;
  try { const t = await req.text(); if (t.length > 8000) throw 0; b = JSON.parse(t); if (!b || typeof b !== 'object') throw 0; } catch (e) { return say({ error: 'bad request' }, 400); }
  const stub = async code => env.WALLET.get(env.WALLET.idFromName('purse:' + await hash(code)));

  if (path === 'new' || path === 'open' || path === 'gift') {
    // brake against mass creation and guessing; the counter lives in memory only
    const gate = env.WALLET.get(env.WALLET.idFromName('gate:' + await hash(req.headers.get('CF-Connecting-IP') || 'local')));
    if (!await gate.allow(path, path === 'new' ? 8 : 30)) return say({ error: 'slow down' }, 429);
  }
  if (path === 'new') {
    const code = newCode();
    return say({ code: pretty(code), ...await (await stub(code)).create({ bal: b.bal, total: b.total, day: b.day, own: b.own, look: b.look }) });
  }
  const code = cleanCode(b.code);
  if (!code) return say({ error: 'bad code' }, 400);
  if (path === 'open') { const s = await (await stub(code)).open(); return s ? say(s) : say({ error: 'unknown code' }, 404); }
  if (path === 'gift') {
    const g = cleanCode(b.gift), key = g && await hash('gift:' + g), n = Object.hasOwn(GIFTS, key) ? GIFTS[key] : 0;
    if (!n) return say({ error: 'unknown gift' }, 404);
    const purse = await stub(code); if (!await purse.open()) return say({ error: 'unknown code' }, 404);
    if (!await env.WALLET.get(env.WALLET.idFromName('gift:' + key)).claim(await hash(code))) return say({ error: 'gift is gone' }, 409);
    return say(await purse.gift(key, n));      // safe to repeat: the purse counts each gift once
  }
  if (path === 'sync') {
    const op = b.op;
    if (op != null && (typeof op !== 'object' || typeof op.id !== 'string' || !/^[a-z0-9-]{8,40}$/i.test(op.id))) return say({ error: 'bad op' }, 400);
    const s = await (await stub(code)).sync(op || null); return s ? say(s) : say({ error: 'unknown code' }, 404);
  }
  return say({ error: 'not found' }, 404);
}

export class Wallet extends DurableObject {
  view(s) { return { bal: s.bal, total: s.total, day: s.day, own: s.own || [], look: s.look || null }; }
  allow(kind, max) {
    const now = Date.now(), k = (this.hits ||= {}); const l = (k[kind] || []).filter(t => now - t < 600000);
    if (l.length >= max) { k[kind] = l; return false; }
    l.push(now); k[kind] = l; return true;
  }
  async create(b) {
    const total = int(b.total, 0, MAX_IMPORT);
    const s = { bal: int(b.bal, 0, MAX_IMPORT), total, day: okDay(b.day) ? b.day : dayOf(Date.now()), ops: [], ed: '', en: 0, own: okOwn(b.own), look: okLook(b.look) };
    await this.ctx.storage.put('s', s); return this.view(s);
  }
  // a gift object remembers which purse took it
  async claim(who) { const c = await this.ctx.storage.get('by'); if (!c) await this.ctx.storage.put('by', who); return !c || c === who; }
  async gift(key, n) {
    const s = await this.ctx.storage.get('s'), old = s.gifts || [], got = old.includes(key) ? 0 : n;
    if (got) { s.bal = int(s.bal + n, 0, MAX_BAL); s.gifts = [...old, key]; await this.ctx.storage.put('s', s); }
    return { got, ...this.view(s) };
  }
  async open() { const s = await this.ctx.storage.get('s'); return s ? this.view(s) : null; }
  async sync(op) {
    const s = await this.ctx.storage.get('s'); if (!s) return null;
    if (!op || s.ops.includes(op.id)) return this.view(s);
    const today = dayOf(Date.now());
    if (s.ed !== today) { s.ed = today; s.en = 0; }
    const earned = Math.min(int(op.t, 0, MAX_BAL), MAX_EARN_DAY - s.en); s.en += earned;
    // the daily bonus counts once per purse, not once per device
    const bb = int(op.bb, 0, 150), fresh = bb > 0 && okDay(op.day) && op.day > s.day;
    const change = Math.min(int(op.d, -MAX_BAL, MAX_BAL) - bb, earned);      // more than earned is not possible
    s.bal = int(s.bal + change + (fresh ? bb : 0), 0, MAX_BAL); s.total = int(s.total + earned, 0, MAX_BAL * 10);
    if (okDay(op.day) && op.day > s.day) s.day = op.day;
    if (op.buy) s.own = okOwn([...(s.own || []), ...okOwn(op.buy)]); if (op.look) s.look = okLook(op.look) || s.look;
    s.ops.push(op.id); if (s.ops.length > KEEP_OPS) s.ops.shift();
    await this.ctx.storage.put('s', s); return this.view(s);
  }
}
