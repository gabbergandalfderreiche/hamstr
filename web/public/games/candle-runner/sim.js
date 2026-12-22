// Candle Runner: the rules of the game, without any drawing or sound.
// Runs the same in the browser and on a server (Node), so a stored run
// (seed + input list) can be replayed exactly and a highscore can be checked.
// Rules for this file: no Math.random, no clock, no Math.log/sin/pow
// (their last digit may differ between browsers). Only + - * / and Math.round/floor.
// Changing anything that affects a run means raising VERSION.
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.CandleSim = make();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const VERSION = 3;
const TPS = 120;                      // simulation steps per second
const WIDE = 132;                     // width of a crash day (px), normal days: cw of the chapter
const CALM = 2.5;                     // seconds without obstacles at the start
const BOUNCE = 900, FLIGHT = 1.2;     // trampoline: launch speed, seconds kept free behind it
const UP_WICK = 0.018, LOW_WICK = 0.024; // ln length from which a wick may become a spike
const V0 = 640, G_HOLD = 1700, G_CUT = 4300, G_FALL = 2600, G_DIVE = 9000;
const COYOTE = 13, BUFFER = 17;       // ticks: late jump after the edge, early jump before landing
const SLIDE_MIN = 54;                 // ticks a slide lasts at least
const STAND = 42, LOW = 22, CLEAR = 31; // body heights, room under a hanging wick
const STEP = 18;                      // px the hamster can still climb at the far edge
const JUMP = 1, JUMP_UP = 2, DUCK = 3, DUCK_UP = 4;   // input codes

const CHAPTERS = {
  // cw: width of a day, scale: px per 1.0 of ln(price), drop: loss that makes an abyss, pad: gain that makes a trampoline
  hype2017: { name: '2017 Hype', from: '2017-01-01', to: '2017-12-17', v0: 296, v1: 372, cw: 42, scale: 360, drop: 0.07, pad: 0 },
  winter2018: { name: 'Krypto-Winter 2018', from: '2017-12-18', to: '2018-12-15', v0: 300, v1: 376, cw: 42, scale: 400, drop: 0.07, pad: 0.04 },
  covid2020: { name: 'Covid-Dip 2020', from: '2020-01-01', to: '2020-07-27', v0: 304, v1: 372, cw: 42, scale: 420, drop: 0.055, pad: 0.07, deep: true },
  ath2021: { name: 'ATH 2021', from: '2020-12-16', to: '2021-11-10', v0: 306, v1: 382, cw: 42, scale: 380, drop: 0.07, pad: 0.09, deep: true },
  bear2022: { name: 'Bärenmarkt 2022', from: '2021-11-11', to: '2022-11-21', v0: 308, v1: 388, cw: 42, scale: 420, drop: 0.07, pad: 0.06, deep: true },
  etf2024: { name: 'ETF 2024', from: '2024-01-01', to: '2024-12-05', v0: 312, v1: 392, cw: 42, scale: 460, drop: 0.045, pad: 0.06, deep: true },
  // the whole history up to the last day of the data; "to" is fixed, so stored runs stay valid when the data grows
  endless: { name: 'Endlos', from: '2015-01-01', to: '2026-12-21', v0: 300, v1: 470, cw: 42, scale: 380, drop: 0.07, pad: 0.08, deep: true, pads: 60, shields: 14, wick: 0.5 }
};

function rng(seed) {                  // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function ln(x) {                      // own logarithm: identical on every machine
  let k = 0; while (x > 1.5) { x /= 2; k++; } while (x < 0.75) { x *= 2; k--; }
  const z = (x - 1) / (x + 1), q = z * z; let s = 0, p = z;
  for (let n = 1; n < 40; n += 2) { s += p / n; p *= q; }
  return 2 * s + k * 0.6931471805599453;
}
const dayNo = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);

// Track of the day, id 'daily-2026-12-22': a real piece of history that only depends on the date, so everybody runs the same one.
// Gaps, trampolines and height adapt to the piece, so quiet years are as much fun as wild ones.
const DAILY = /^daily-(\d{4}-\d\d-\d\d)$/, DAILY_DAYS = 330, DAILY_FROM = '2015-01-01', DAILY_TO = '2026-12-21';   // fixed, so old days stay the same when the data grows
const dailySeed = date => Math.imul(dayNo(date), 2654435761) >>> 0;
function dailyChapter(data, id) {
  const m = DAILY.exec(id); if (!m) return null;
  const R = rng(dailySeed(m[1]) ^ 0x0DA117), base = dayNo(data.start), lo = dayNo(DAILY_FROM), hi = dayNo(DAILY_TO) - DAILY_DAYS + 1;
  const a = lo + Math.floor(R() * (hi - lo + 1)) - base, F = []; let sum = 0;
  for (let i = a; i < a + DAILY_DAYS; i++) { const f = data.c[i] / data.o[i] - 1; F.push(f); sum += f < 0 ? -f : f; }
  F.sort((p, q) => p - q);
  return { name: 'Tagesstrecke', first: a, count: DAILY_DAYS, v0: 306, v1: 392, cw: 42, scale: Math.round(Math.min(560, Math.max(360, 10 / (sum / DAILY_DAYS)))),
    drop: Math.max(0.025, -F[13]), pad: Math.max(0.03, F[DAILY_DAYS - 7]), deep: true, pads: 4, wick: 0.5 };
}
const chapterOf = (data, id) => Object.prototype.hasOwnProperty.call(CHAPTERS, id) ? CHAPTERS[id] : dailyChapter(data, id);

function buildTrack(data, chapterId, seed) {
  const ch = chapterOf(data, chapterId), base = dayNo(data.start);
  const a = ch.count ? ch.first : dayNo(ch.from) - base, n = ch.count ? a + ch.count : dayNo(ch.to) - base + 1;
  const C = [], CW = ch.cw, SCALE = ch.scale, first = Math.ceil(ch.v0 * CALM / CW), apart = Math.ceil(256 / CW);
  for (let i = a; i < n; i++) C.push({ day: base + i, o: data.o[i], h: data.h[i], l: data.l[i], c: data.c[i] });
  const N = C.length;
  // abysses first, because they change the width of a day
  let last = -9, run = 0;
  C.forEach((k, i) => {
    k.gap = false; k.w = CW;
    if (ch.deep || i < first || i > N - 9 || k.c / k.o - 1 > -ch.drop) return;
    if (i === last + 1 && run < 2) { k.gap = true; run++; last = i; }
    else if (i - last >= apart) { k.gap = true; k.w = WIDE; run = 1; last = i; }
  });
  if (ch.deep) {                      // the deepest falls of the chapter come first, so no famous crash is left out
    const G = [];
    for (let i = first; i <= N - 9; i++) if (C[i].c / C[i].o - 1 <= -ch.drop) G.push(i);
    G.sort((p, q) => C[p].c / C[p].o - C[q].c / C[q].o || p - q);
    for (const i of G) { let ok = true; for (let q = Math.max(0, i - apart); q < Math.min(N, i + apart + 1); q++) if (C[q].gap) ok = false;
      if (ok) { C[i].gap = true; C[i].w = C[i].c / C[i].o < 0.75 ? 174 : WIDE; } }
  }
  const X = [0], Y = [];
  const y0 = ln(C[0].o);
  for (let i = 0; i < N; i++) { X.push(X[i] + C[i].w); Y.push(Math.round((ln(C[i].o) - y0) * SCALE)); }
  Y.push(Math.round((ln(C[N - 1].c) - y0) * SCALE));
  const end = X[N], speed = x => ch.v0 + (ch.v1 - ch.v0) * Math.min(1, Math.max(0, x / end));
  // obstacles: gaps are fixed, then the longest wicks win until it would get too tight
  const obs = [];
  for (let i = 0; i < N; i++) if (C[i].gap) {
    const p = obs[obs.length - 1];
    if (p && p.b === X[i]) { p.b = X[i + 1]; p.j = i; } else obs.push({ t: 'gap', i, j: i, a: X[i], b: X[i + 1] });
  }
  // dead cat bounce: the strongest green days of a bear market throw you into the air
  if (ch.pad) {
    const P = [];
    for (let i = first; i < N - 14; i++) if (C[i].c / C[i].o - 1 >= ch.pad) P.push(i);
    P.sort((p, q) => C[q].c / C[q].o - C[p].c / C[p].o || p - q);
    let n = 0;
    for (const i of P) {
      const a = X[i] + CW / 2, v = speed(a), b = a + v * FLIGHT;
      if (n < (ch.pads || 6) && b < end - 200 && obs.every(o => a - o.b >= v * (o.t === 'pad' ? 2 : 0.8) || o.a - b >= v * (o.t === 'pad' ? 2 : 0.35))) { obs.push({ t: 'pad', i, a, b }); n++; }
    }
  }
  const cand = [], WK = ch.wick || 1;   // WK < 1: shorter wicks count too, so calm years are not empty
  for (let i = first; i < N - 8; i++) if (!C[i].gap) {
    const k = C[i], x = X[i] + k.w / 2, up = ln(k.h / Math.max(k.o, k.c)), lo = ln(Math.min(k.o, k.c) / k.l);
    if (up >= UP_WICK * WK && !(ch.count && Y[i + 2] - Y[i - 1] > 55)) cand.push({ t: 'spike', i, a: x, b: x, s: up / UP_WICK, h: Math.round(Math.min(64, Math.max(38, up * SCALE * 1.7))) });
    if (lo >= LOW_WICK * WK) cand.push({ t: 'hang', i, a: x, b: x, s: lo / LOW_WICK, h: Math.round(Math.min(150, Math.max(50, lo * SCALE * 1.7))) });
  }
  cand.sort((p, q) => q.s - p.s || p.i - q.i || (p.t < q.t ? -1 : 1));
  for (const c of cand) {
    const v = speed(c.a), room = v * (1.12 - 0.3 * c.a / end);
    if (obs.every(o => c.a - o.b >= (o.t === 'gap' ? Math.max(room, v * 0.95) : o.t === 'pad' ? v * 0.35 : room) || o.a - c.a >= room)) obs.push(c);
  }
  obs.sort((p, q) => p.a - q.a);
  // sats and shields: number is always the same, position and shape come from the seed
  const R = rng(seed), items = [], line = x => lineY(X, Y, x);
  const put = (x, h, kind) => items.push({ x: Math.round(x), y: Math.round(line(x) + h), k: kind });
  const spots = [];
  for (let q = 0; q <= obs.length; q++) {
    const l = q ? obs[q - 1].b : X[6], r = q < obs.length ? obs[q].a : end - 60;
    if (r - l >= 230) spots.push([l, r]);
    const o = obs[q]; if (!o) continue;
    if (o.t === 'gap') { const w = o.b - o.a; put(o.a + w * 0.2, 84, 0); put(o.a + w * 0.5, 104, 0); put(o.a + w * 0.8, 84, 0); }
    else if (o.t === 'pad') { const v = speed(o.a), y = line(o.a);
      for (const [t, h] of [[0.22, 157], [0.38, 219], [0.54, 238], [0.7, 200], [0.86, 97]]) items.push({ x: Math.round(o.a + v * t), y: Math.round(y + h), k: 0 }); }
    else if (o.t === 'spike') put(o.a, 104, 0);
    else { put(o.a - 26, 16, 0); put(o.a + 26, 16, 0); }
  }
  const at = ch.shields ? Array.from({ length: ch.shields }, (_, i) => (i + 0.6) / ch.shields) : [0.2, 0.5, 0.78];
  const sh = at.map(f => { let b = 0; spots.forEach((s, i) => { if (Math.abs((s[0] + s[1]) / 2 - f * end) < Math.abs((spots[b][0] + spots[b][1]) / 2 - f * end)) b = i; }); return b; });
  spots.forEach(([l, r], i) => {
    const slack = Math.min(40, (r - l - 200) / 2), m = (l + r) / 2 + (R() * 2 - 1) * slack, p = Math.floor(R() * 4);
    const H = p === 0 ? [20, 20, 20, 20] : p === 1 ? [62, 96, 96, 62] : p === 2 ? [88, 88, 88, 88] : [20, 48, 76, 100];
    for (let q = 0; q < 4; q++) put(m + (q - 1.5) * 38, H[q], 0);
    if (sh.includes(i)) put(m, 128, 1);
  });
  items.sort((p, q) => p.x - q.x || p.y - q.y);
  return { id: chapterId, ch, seed: seed >>> 0, C, X, Y, N, end, obs, items, speed };
}
function idx(X, x) {                  // day under x
  let l = 0, r = X.length - 2;
  if (x <= 0) return 0; if (x >= X[r]) return r;
  while (l < r) { const m = (l + r + 1) >> 1; if (X[m] <= x) l = m; else r = m - 1; }
  return l;
}
function lineY(X, Y, x) {             // price line, also above an abyss
  if (x <= 0) return Y[0]; if (x >= X[X.length - 1]) return Y[Y.length - 1];
  const i = idx(X, x); return Y[i] + (Y[i + 1] - Y[i]) * (x - X[i]) / (X[i + 1] - X[i]);
}

function create(track) {
  return { t: 0, x: 24, y: track.Y[0], vy: 0, ground: true, air: 0, jumped: false, boost: false, held: false, buf: 0, duckHeld: false, slide: 0,
    shield: 0, safe: 0, oi: 0, ii: 0, got: new Uint8Array(track.items.length), coins: 0, day: 0, score: 0, end: '', why: '', ev: [] };
}
function clone(s) { const c = Object.assign({}, s); c.got = s.got.slice(); c.ev = []; return c; }

// one step; input = list of codes that arrive in this step
function step(T, s, input) {
  if (s.end) return s;
  s.ev.length = 0;
  for (const c of input) {
    if (c === JUMP) { s.held = true; s.buf = BUFFER; }
    else if (c === JUMP_UP) s.held = false;
    else if (c === DUCK) { s.duckHeld = true; s.slide = SLIDE_MIN; s.buf = 0; s.held = false; }
    else if (c === DUCK_UP) s.duckHeld = false;
  }
  s.t++;
  if (s.safe > 0) s.safe--;
  if (s.buf > 0 && (s.ground || (s.air <= COYOTE && !s.jumped))) {
    s.vy = V0; s.ground = false; s.jumped = true; s.buf = 0; s.air = COYOTE + 1; s.slide = 0; s.duckHeld = false; s.ev.push('jump');
  } else if (s.buf > 0) s.buf--;
  s.x += T.speed(s.x) / TPS;
  const i = idx(T.X, s.x), g = lineY(T.X, T.Y, s.x);
  const hole = T.C[i].gap && s.x > T.X[i] + 0 && s.x < T.X[i + 1];
  if (s.ground) {
    if (hole) { s.ground = false; s.jumped = false; s.air = 1; s.vy = 0; }
    else s.y = g;
    if (s.slide > 0) s.slide--;
  } else {
    s.air++;
    const dive = s.duckHeld || s.slide > 0;
    s.vy -= (dive ? G_DIVE : s.vy > 0 ? (s.held || s.boost ? G_HOLD : G_CUT) : G_FALL) / TPS;
    if (s.vy < -1100) s.vy = -1100;
    s.y += s.vy / TPS;
    if (!hole && s.y <= g) {
      const wall = i > 0 && T.C[i - 1].gap && s.x - T.X[i] < 8 && s.y < g - STEP;
      if (wall) hurt(T, s, 'gap', T.Y[i]);
      else { s.y = g; if (s.vy <= 0) { s.ground = true; s.jumped = s.boost = false; s.air = 0; s.vy = 0; s.ev.push('land'); } }
    } else if (hole) {
      let j = i; while (T.C[j].gap) j++;
      if (s.y < T.Y[j] - 150) hurt(T, s, 'gap', T.Y[j]);
    }
  }
  const low = s.ground && (s.duckHeld || s.slide > 0), top = low ? LOW : STAND;
  while (s.oi < T.obs.length && T.obs[s.oi].b < s.x - 40) s.oi++;
  for (let q = s.oi; q < T.obs.length && T.obs[q].a < s.x + 40; q++) {
    const o = T.obs[q];
    if (o.t === 'pad') { if (s.ground && Math.abs(o.a - s.x) < 9) { s.vy = BOUNCE; s.ground = false; s.jumped = s.boost = true; s.air = COYOTE + 1; s.slide = 0; s.duckHeld = false; s.buf = 0; s.ev.push('bounce'); } continue; }
    if (o.t === 'gap' || s.safe > 0) continue;
    const dx = Math.abs(o.a - s.x), up = s.y - g;
    if (o.t === 'spike' ? dx < 14 && up < o.h * 0.78 - dx * 0.8 : dx < 15 && up + top > CLEAR) hurt(T, s, o.t, 0);
  }
  while (s.ii < T.items.length && T.items[s.ii].x < s.x - 40) s.ii++;
  for (let q = s.ii; q < T.items.length && T.items[q].x < s.x + 32; q++) {
    const it = T.items[q]; if (s.got[q]) continue;
    if (Math.abs(it.x - s.x) < 30 && Math.abs(it.y - s.y - 20) < 36) {
      s.got[q] = 1;
      if (it.k) { s.shield = Math.min(2, s.shield + 1); s.ev.push('shield'); } else { s.coins++; s.ev.push('coin'); }
    }
  }
  s.day = Math.max(s.day, i);
  if (!s.end && s.x >= T.end - 40) { s.end = 'win'; s.day = T.N; s.ev.push('win'); }
  s.score = s.day * 10 + s.coins * 5 + (s.end === 'win' ? 1000 + s.shield * 250 : 0);
  return s;
}
function hurt(T, s, why, edge) {
  if (s.shield > 0) {                 // Diamond Hands: one mistake is free
    s.shield--; s.safe = 130; s.ev.push('saved');
    if (why === 'gap') { s.y = Math.max(s.y, edge - 10); s.vy = 700; s.held = true; s.ground = false; s.jumped = true; s.air = COYOTE + 1; s.slide = 0; s.duckHeld = false; }
    return;
  }
  s.end = 'dead'; s.why = why; s.ev.push('dead');
}

// a stored run: { v, chapter, seed, inputs:[[tick, code], ...], ticks, score, coins, days, win }
function pack(T, s, inputs) {
  return { v: VERSION, chapter: T.id, seed: T.seed, inputs, ticks: s.t, score: s.score, coins: s.coins, days: s.day, win: s.end === 'win' };
}
function replay(data, r) {
  const T = buildTrack(data, r.chapter, r.seed), s = create(T); let p = 0, buf = [];
  while (!s.end && s.t < 120 * 1200) {
    buf = []; while (p < r.inputs.length && r.inputs[p][0] === s.t) buf.push(r.inputs[p++][1]);
    step(T, s, buf);
  }
  return pack(T, s, r.inputs);
}
function verify(data, r) {            // true only if the run really gives this result
  if (!r || r.v !== VERSION || typeof r.chapter !== 'string' || !chapterOf(data, r.chapter) || !Array.isArray(r.inputs) || r.inputs.length > 20000) return false;
  let t = -1; for (const e of r.inputs) { if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] < t || !(e[1] >= 1 && e[1] <= 4)) return false; t = e[0]; }
  const q = replay(data, r);
  return q.ticks === r.ticks && q.score === r.score && q.coins === r.coins && q.days === r.days && q.win === r.win;
}
return { VERSION, TPS, STAND, LOW, CLEAR, JUMP, JUMP_UP, DUCK, DUCK_UP, CHAPTERS, DAILY, dailySeed, rng, buildTrack, create, clone, step, pack, replay, verify, idx, lineY };
});
