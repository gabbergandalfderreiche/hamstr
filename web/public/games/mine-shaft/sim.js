// Mine Shaft: rules without any graphics. Same seed + same inputs = exactly the same game on every device
// (only + - * /, no Math.sin, no Math.random, no clock). A shaft of W columns, rows go down, 1 row = 1 metre, 60 steps per second.
// The hamster drills down on its own, the player only steers left and right. A bear digs after it.
(function (root) {
'use strict';
var VERSION = 1, TPS = 60, W = 7, LEVEL = 100, LIMIT = 30 * 60 * TPS;
var AIR = 0, DIRT = 1, ROCK = 2, STEEL = 3, ORE = 4, GEM = 5, BOULDER = 6, TRAP = 7, CRATE = 8;
// input codes: steer left / right / let go, dynamite, 10..12 = choose one of three upgrades
var LEFT = 1, RIGHT = 2, FREE = 0, BOMB = 3, PICK = 10;
//        pick turbo magnet helmet beartrap heart nose chain belt
var MAX = [2, 3, 2, 3, 3, 1, 2, 2, 2], KINDS = MAX.length;
var UP = { PICK: 0, TURBO: 1, MAGNET: 2, HELMET: 3, BEAR: 4, HEART: 5, NOSE: 6, CHAIN: 7, BELT: 8 };
function rng(a) { a >>>= 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function create(seed) {
  var S = { seed: seed >>> 0, r: rng(seed), rp: rng((seed ^ 0x9e3779b9) >>> 0), t: 0, rows: [], base: 0, x: 3, y: 0, fx: 3, fy: 0, act: '', at: 0, an: 1, dir: 0, held: 0, latch: 0, face: 1, stun: 0,
    bear: -9, up: [], shield: 0, level: 0, choose: null, ore: 0, score: 0, chain: 0, ct: 0, best: 0, bombs: 1, toBomb: 0, over: false, ev: [], falls: [], last: null, safe: 0 };
  for (var i = 0; i < KINDS; i++) S.up.push(0);
  while (S.rows.length < 40) S.rows.push(row(S, S.rows.length)); return S;
}
function hp(S, k) { return k === ROCK ? 3 - S.up[UP.PICK] : k === GEM ? 2 : k === BOULDER ? 4 - S.up[UP.PICK] : 1; }
// the ground: patches of rock, steel shelves (never in two rows on top of each other, never the full width), ore in little veins
function row(S, y) {
  var r = S.r, o = [], i, lv = Math.floor(y / LEVEL), hard = Math.min(8, lv), nose = 1 + S.up[UP.NOSE] * .35, m = y % LEVEL;
  if (y < 2) { for (i = 0; i < W; i++) o.push({ k: y ? DIRT : AIR, h: 1 }); return o; }
  if (m < 2 && y > 5) { for (i = 0; i < W; i++) o.push({ k: AIR, h: 0 }); S.last = null; return o; }                 // a hall between two worlds
  var p = S.rows[S.rows.length - 1];
  for (i = 0; i < W; i++) {
    var up = p[i].k, side = i ? o[i - 1].k : 0, v = r(), k = DIRT;
    var rock = .1 + hard * .018 + (up === ROCK ? .24 : 0) + (side === ROCK ? .22 : 0), ore = (.055 + (up === ORE ? .2 : 0) + (side === ORE ? .1 : 0)) * nose, gem = .007 * nose + hard * .0012, trap = y < 12 ? 0 : .022 + hard * .007, air = .045 + (up === AIR ? .3 : 0), bo = y < 25 ? 0 : .02 + hard * .004;
    if (v < ore) k = ORE; else if ((v -= ore) < gem) k = GEM; else if ((v -= gem) < rock) k = ROCK; else if ((v -= rock) < trap) k = TRAP; else if ((v -= trap) < air) k = AIR; else if ((v -= air) < bo) k = BOULDER; else if ((v -= bo) < .004) k = CRATE;
    if (k === BOULDER && (up === BOULDER || y % LEVEL > LEVEL - 3)) k = DIRT;
    o.push({ k: k, h: 0 });
  }
  if (y > 8 && !S.last && m > 4 && m < LEVEL - 3 && r() < .16 + hard * .02) {
    var n = 2 + Math.floor(r() * (hard > 2 ? 4 : 3)), a = Math.floor(r() * (W - n + 1)); for (i = a; i < a + n; i++) o[i].k = STEEL; S.last = 1;
  } else S.last = null;
  for (i = 0; i < W; i++) o[i].h = hp(S, o[i].k); return o;
}
function cell(S, x, y) { return x < 0 || x >= W ? null : y < S.base ? null : S.rows[y - S.base] ? S.rows[y - S.base][x] : null; }
function ev(S, e, x, y, o) { o = o || {}; o.e = e; o.x = x; o.y = y; S.ev.push(o); }
function gain(S, x, y, c) {
  var gem = c.k === GEM; S.chain++; S.ct = 200 + S.up[UP.CHAIN] * 90; if (S.chain > S.best) S.best = S.chain; S.ore += gem ? 5 : 1;
  var m = Math.min(5 + S.up[UP.CHAIN], 1 + Math.floor(S.chain / 4)), pts = (gem ? 50 : 10) * (1 + S.level) * m; S.score += pts; ev(S, gem ? 'gem' : 'ore', x, y, { pts: pts, chain: S.chain, m: m });
  S.toBomb += gem ? 3 : 1; if (S.toBomb >= 12) { S.toBomb -= 12; bomb(S, 1); }
}
function bomb(S, n) { var mx = 3 + S.up[UP.BELT]; S.bombs = Math.min(mx, S.bombs + n); ev(S, 'crate', S.x, S.y, { n: n }); }
function hurt(S, x, y, why) {
  if (S.shield > 0) { S.shield--; ev(S, 'shield', x, y, { why: why }); return; }
  S.stun = 48; S.chain = 0; S.ct = 0; S.act = ''; S.latch = 0; ev(S, 'hurt', x, y, { why: why });
}
function take(S, x, y, c) {              // a block is through
  var k = c.k; c.k = AIR; c.h = 0; ev(S, 'break', x, y, { k: k }); if (k === ORE || k === GEM) gain(S, x, y, { k: k }); else if (k === CRATE) bomb(S, 1); else if (k === TRAP) hurt(S, x, y, 'trap'); else S.score += 1;
}
function magnet(S) { var n = S.up[UP.MAGNET]; if (!n) return; for (var dy = n > 1 ? -1 : 0; dy <= (n > 1 ? 1 : 0); dy++) for (var dx = -1; dx <= 1; dx += 2) { var c = cell(S, S.x + dx, S.y + dy); if (c && (c.k === ORE || c.k === GEM)) { var k = c.k; c.k = AIR; c.h = 0; ev(S, 'pull', S.x + dx, S.y + dy, { k: k }); gain(S, S.x + dx, S.y + dy, { k: k }); } } }
function go(S, x, y, n) { S.fx = S.x; S.fy = S.y; S.x = x; S.y = y; S.act = 'move'; S.at = 0; S.an = n; }
function step(S, codes) {
  if (S.over) return; S.ev.length = 0; var i, c, k;
  if (codes) for (i = 0; i < codes.length; i++) { k = codes[i];
    if (S.choose) { if (k >= PICK && k < PICK + S.choose.length) { var u = S.choose[k - PICK]; S.up[u]++; if (u === UP.HELMET) S.shield += 2; if (u === UP.BELT) bomb(S, 2); if (u === UP.PICK) S.rows.forEach(function (o) { o.forEach(function (c) { if ((c.k === ROCK || c.k === BOULDER) && c.h > 1) c.h--; }); }); S.choose = null; S.held = S.latch = 0; ev(S, 'picked', S.x, S.y, { u: u }); } continue; }
    if (k === LEFT || k === RIGHT) { S.held = k; S.latch = k; } else if (k === FREE) S.held = 0;
    else if (k === BOMB && S.bombs > 0 && S.stun <= 0) blast(S);
  }
  if (S.choose) return;
  S.t++; if (S.ct > 0 && --S.ct === 0) { if (S.chain > 3) ev(S, 'chainend', S.x, S.y, { n: S.chain }); S.chain = 0; }
  boulders(S);
  if (S.stun > 0) S.stun--;
  else if (S.act) {
    if (++S.at >= S.an) {
      if (S.act === 'move') { S.act = ''; S.fx = S.x; S.fy = S.y; arrive(S); }
      else { S.act = ''; var tx = S.x + (S.dir === LEFT ? -1 : S.dir === RIGHT ? 1 : 0), ty = S.y + (S.dir ? 0 : 1); c = cell(S, tx, ty);
        if (c && c.k !== AIR && c.k !== STEEL) { c.h--; if (c.h <= 0) { take(S, tx, ty, c); if (S.stun <= 0) go(S, tx, ty, 5); } else ev(S, 'hit', tx, ty, { k: c.k, h: c.h }); } }
    }
  }
  if (!S.act && S.stun <= 0 && !S.choose) decide(S);
  // the bear: faster from world to world, never further away than 11 rows
  var py = S.y - (S.act === 'move' ? (S.y - S.fy) * (1 - S.at / S.an) : 0), d = S.y / LEVEL, v = (1.55 + Math.min(d, 1) * .55 + Math.max(0, Math.min(d, 6) - 1) * .27 + Math.max(0, Math.min(d, 20) - 6) * .4) * (1 - S.up[UP.BEAR] * .06);
  if (S.safe > 0) S.safe--; else S.bear += v / TPS; if (py - S.bear > 11) S.bear = py - 11;
  if (S.bear > py - .75) { if (S.up[UP.HEART] === 1) { S.up[UP.HEART] = 2; S.bear = py - 10; S.safe = 60; S.stun = 0; ev(S, 'heart', S.x, S.y); } else over(S); }
  if (S.t >= LIMIT) over(S);
  while (S.rows.length + S.base < S.y + 26) S.rows.push(row(S, S.rows.length + S.base)); while (S.base < S.y - 14) { S.rows.shift(); S.base++; }
}
function over(S) { S.over = true; ev(S, 'over', S.x, S.y); }
function arrive(S) {
  magnet(S); var lv = Math.floor(S.y / LEVEL); if (lv <= S.level) return;
  S.level = lv; S.score += 100 * lv; var pool = []; for (var i = 0; i < KINDS; i++) if (S.up[i] < MAX[i]) pool.push(i);
  S.choose = []; while (S.choose.length < 3 && pool.length) S.choose.push(pool.splice(Math.floor(S.rp() * pool.length), 1)[0]); if (!S.choose.length) S.choose = null; S.bear = Math.min(S.bear, S.y - 8); ev(S, 'level', S.x, S.y, { n: lv });
}
function decide(S) {
  var want = S.latch || S.held, c; S.latch = 0;
  if (want) { var tx = S.x + (want === LEFT ? -1 : 1); S.face = want === LEFT ? -1 : 1; c = cell(S, tx, S.y); if (c && c.k !== STEEL) { S.dir = want; if (c.k === AIR) go(S, tx, S.y, 6); else dig(S); return; } }
  c = cell(S, S.x, S.y + 1); S.dir = 0; if (!c || c.k === STEEL) return; if (c.k === AIR) go(S, S.x, S.y + 1, 5); else dig(S);
}
function dig(S) { S.act = 'dig'; S.at = 0; S.an = 10 - S.up[UP.TURBO]; }
function blast(S) {
  S.bombs--; S.act = ''; S.fx = S.x; S.fy = S.y; S.bear -= 4; ev(S, 'bomb', S.x, S.y + 2);
  for (var y = S.y; y <= S.y + 4; y++) for (var x = S.x - 1; x <= S.x + 1; x++) { var c = cell(S, x, y); if (!c || c.k === AIR) continue; var k = c.k; c.k = AIR; c.h = 0; ev(S, 'break', x, y, { k: k }); if (k === ORE || k === GEM) gain(S, x, y, { k: k }); else if (k === CRATE) bomb(S, 1); }
}
// a boulder whose ground is gone wobbles for half a second, then drops until something stops it
function boulders(S) {
  var y, x, c, d, i, f; for (i = S.falls.length; i--;) { f = S.falls[i];
    if (f.w > 0) { c = cell(S, f.x, f.y); if (!c || c.k !== BOULDER) { S.falls.splice(i, 1); continue; } if (--f.w === 0) { c.k = AIR; c.h = 0; f.p = 0; ev(S, 'drop', f.x, f.y); } continue; }
    if (++f.p >= 4) { f.p = 0; f.y++; }
    if (f.x === S.x && (f.y === S.y || f.y + 1 === S.y) && !(S.act === 'move' && S.fx !== S.x && S.at < 2)) { S.falls.splice(i, 1); hurt(S, f.x, f.y, 'boulder'); ev(S, 'crash', f.x, f.y); continue; }
    d = cell(S, f.x, f.y + 1); if (!d) { S.falls.splice(i, 1); continue; } if (d.k !== AIR) { S.falls.splice(i, 1); ev(S, 'crash', f.x, f.y); } }
  for (y = Math.max(S.base, S.y - 7); y < S.y + 9; y++) for (x = 0; x < W; x++) { c = cell(S, x, y); if (!c || c.k !== BOULDER) continue; d = cell(S, x, y + 1); if (d && d.k === AIR && !(x === S.x && y + 1 === S.y && S.act === 'move' && S.at < 1)) { for (i = 0; i < S.falls.length; i++) if (S.falls[i].x === x && S.falls[i].y === y) break; if (i === S.falls.length && Math.abs(y - S.y) < 8) S.falls.push({ x: x, y: y, w: 30, p: 0 }); } }
}
root.MineSim = { VERSION: VERSION, TPS: TPS, W: W, LEVEL: LEVEL, KINDS: KINDS, MAX: MAX, UP: UP, K: { AIR: AIR, DIRT: DIRT, ROCK: ROCK, STEEL: STEEL, ORE: ORE, GEM: GEM, BOULDER: BOULDER, TRAP: TRAP, CRATE: CRATE }, LEFT: LEFT, RIGHT: RIGHT, FREE: FREE, BOMB: BOMB, PICK: PICK, rng: rng, create: create, step: step, cell: cell };
})(typeof window !== 'undefined' ? window : globalThis);
