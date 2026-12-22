/* Lightning Swing: rules only, no drawing. Same seed + same inputs = same run, on every device (only + - * / and sqrt). */
(function (root) {
'use strict';
var VERSION = 1, TPS = 60, WORLD = 200, G = 17, REACH = 8.6, HOLD = 1, LET = 2, LIMIT = 60 * 60 * 15;
var NODE = { NORMAL: 0, GOLD: 1, WEAK: 2, DRONE: 3 }, ITEM = { COIN: 0, CLOUD: 1, WHALE: 2, RING: 3 }, NEED = 25;
function rng(a) { a = a >>> 0; return function () { a = (a + 0x6d2b79f5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function create(seed) {
  var S = { seed: seed >>> 0, r: rng(seed), t: 0, x: 0, y: 9, vx: 0, vy: 0, hold: false, rope: null, len: 0, stun: 0, nodes: [], items: [], gx: 1, gy: 11.5, ni: 0,
    score: 0, pts: 0, coins: 0, fill: 0, save: 1, need: NEED, combo: 0, best: 0, perfect: 0, whales: 0, far: 0, level: 0, over: false, ev: [], cause: '', idle: 0 };
  while (S.gx < 60) grow(S); var n = S.nodes[0]; S.x = n.x - 3; S.y = n.y - 2.6; S.vx = S.vy = 0; S.rope = n; S.len = 3.97; n.q = n.full = 5; S.hold = false; S.easy = true; return S;
}
function ev(S, e, o) { o = o || {}; o.e = e; if (o.x === undefined) { o.x = S.x; o.y = S.y; } S.ev.push(o); }
function tri(t) { t = t - Math.floor(t); return t < .5 ? t * 4 - 1 : 3 - t * 4; }
var ARC = [[-3.1, -2.7], [-1.7, -3.8], [0, -4.2], [1.7, -3.8], [3.1, -2.7]];
function grow(S) {              // next node, always within reach of a normal swing
  var r = S.r, d = S.gx, h = Math.min(1, d / 700), z = Math.min(1, d / 2200), wd = Math.floor(d / WORLD) % 5, first = S.ni < 4, dx = first ? 7 : 6.6 + r() * (1.6 + h * 1.4) + z * 1.3, y = first ? 11.5 : S.gy + (r() - .5) * (3 + h * 3), k = NODE.NORMAL, q = r();
  if (S.ni === 0) dx = 4; y = Math.max(9, Math.min(15, y));
  if (!first) { if (q < .1) k = NODE.GOLD; else if (d > WORLD * 2 && q < .1 + (wd === 2 ? .4 : .14)) k = NODE.DRONE; else if (d > WORLD * 3 && q > 1 - (wd === 3 ? .4 : .14)) k = NODE.WEAK; }
  var full = k === NODE.WEAK ? 1.25 - z * .25 : k === NODE.GOLD ? 3 : 2.6 - h * .7 - z * .6, px = S.gx; S.gx += dx; S.gy = y;
  S.nodes.push({ i: S.ni++, x: S.gx, y: y, x0: S.gx, y0: y, k: k, q: full, full: full, ph: r(), used: false });
  var c = r(), i;
  if (c < .55) for (i = 0; i < 5; i++) S.items.push({ k: ITEM.COIN, x: S.gx + ARC[i][0], y: y + ARC[i][1], on: true });
  else if (c < .8) for (i = 0; i < 4; i++) { var u = (i - 1.5) / 1.5; S.items.push({ k: ITEM.COIN, x: S.gx - dx / 2 + u * 1.8, y: y - 1.2 - u * u * .9, on: true }); }
  if (d > WORLD && S.ni % 2 === 0 && r() < .15 + h * .3 + z * .4 + (wd === 1 ? .22 : 0)) { var up = r() < .6; S.items.push({ k: ITEM.CLOUD, x: S.gx - dx / 2, y: up ? y + 2.6 + r() * 1.5 : y - 6.6 - r(), y0: 0, ph: r(), on: true }); }
  if (r() < (d < 120 ? .3 : .17)) S.items.push({ k: ITEM.WHALE, x: S.gx - dx / 2 + r(), y: 0, on: true });
  if (!first && r() < .09) S.items.push({ k: ITEM.RING, x: px + dx * .55, y: Math.max(y, 10) + .3, on: true });
}
function aim(S) {                // the node a press would grab right now
  var b = null, bs = 1e9; for (var i = 0; i < S.nodes.length; i++) { var n = S.nodes[i], dx = n.x - S.x, dy = n.y - S.y, d = Math.sqrt(dx * dx + dy * dy); if (n.q <= 0 || n.used || d > REACH || dy < .9 || dx < -1.2) continue; var ax = dx - 3, ay = dy - 3.2, s = ax * ax + ay * ay * .5; if (s < bs) { bs = s; b = n; } } return b;
}
function open(S) { var n = S.rope; return !!n && S.x > n.x + .2 && S.vx > 0 && S.vy > S.vx * .3 && S.vy < S.vx * 1.5; }   // is the rope green?
function grab(S, n) {
  var dx = S.x - n.x, dy = S.y - n.y, d = Math.sqrt(dx * dx + dy * dy), sp = Math.sqrt(S.vx * S.vx + S.vy * S.vy), tx = -dy / d, ty = dx / d, a = S.vx * tx + S.vy * ty; S.rope = n; S.len = d;
  sp = Math.min(15, Math.max(6.5, sp * .97)); if (a < -5) sp = -sp * .6; S.vx = tx * sp; S.vy = ty * sp; ev(S, 'grab', { x: n.x, y: n.y, k: n.k });
}
function drop(S, why) {
  var n = S.rope, p = open(S), sp = Math.sqrt(S.vx * S.vx + S.vy * S.vy), was = S.combo; S.rope = null; n.used = true;
  if (why === 'cloud') return;
  if (p) { S.combo++; S.perfect++; if (S.combo > S.best) S.best = S.combo; var to = Math.min(16.5, Math.max(12.2, sp * 1.1) + (n.k === NODE.GOLD ? 1.8 : 0)), f = to / sp; S.vx *= f; S.vy *= f; S.pts += 5 * mult(S); ev(S, 'perfect', { n: S.combo, m: mult(S), k: n.k }); }
  else { S.combo = 0; ev(S, why === 'empty' ? 'empty' : 'drop', { n: was }); }
}
function mult(S) { return Math.min(5, 1 + Math.floor(S.combo / 3)); }
function step(S, codes) {
  if (S.over) return; S.ev.length = 0; var i, n, it;
  if (codes) for (i = 0; i < codes.length; i++) { if (codes[i] === HOLD) { S.hold = true; S.easy = false; } else if (codes[i] === LET) { S.hold = false; if (S.rope && !S.easy) drop(S, 'let'); } }
  S.t++; var DT = Math.min(2.4, 1 + S.level * .05) / 60, T = S.t / 60;
  for (i = 0; i < S.nodes.length; i++) { n = S.nodes[i]; if (n.k === NODE.DRONE) n.y = n.y0 + tri(T * .22 + n.ph) * 1.5; }
  if (S.stun > 0) S.stun--; else if (S.hold && !S.rope) { n = aim(S); if (n) grab(S, n); }
  S.vy -= G * DT;
  if (S.rope) { n = S.rope; if (!S.easy) S.len = Math.max(2.6, S.len - .9 * DT); if (n.y - S.len < 1.2) S.len = Math.max(2.6, S.len - 5 * DT); }
  var sp = Math.sqrt(S.vx * S.vx + S.vy * S.vy); if (sp > 18) { S.vx *= 18 / sp; S.vy *= 18 / sp; }
  S.x += S.vx * DT; S.y += S.vy * DT;
  if (S.rope) {
    n = S.rope; var dx = S.x - n.x, dy = S.y - n.y, d = Math.sqrt(dx * dx + dy * dy); if (d > S.len) { dx /= d; dy /= d; S.x = n.x + dx * S.len; S.y = n.y + dy * S.len; var o = S.vx * dx + S.vy * dy; if (o > 0) { S.vx -= dx * o; S.vy -= dy * o; } }
    if (!S.easy) n.q -= DT; if (n.q <= 0) { n.q = 0; drop(S, 'empty'); }
  }
  for (i = 0; i < S.items.length; i++) { it = S.items[i]; if (it.k === ITEM.CLOUD) it.oy = tri(T * .13 + it.ph) * .8; if (!it.on) continue; var ix = it.x - S.x, iy = it.y + (it.oy || 0) - S.y, q = ix * ix + iy * iy;
    if (it.k === ITEM.COIN) { if (q < 2) { it.on = false; S.coins++; S.pts += 10 * mult(S); ev(S, 'coin', { x: it.x, y: it.y, n: S.coins, p: 10 * mult(S) }); if (S.save < 2 && ++S.fill >= S.need) { S.fill = 0; S.need += 15; S.save++; ev(S, 'charged'); } } }
    else if (it.k === ITEM.RING) { if (q < 2.6) { it.on = false; S.vx = Math.max(S.vx, 11); S.vy = Math.max(S.vy, 6.5); S.pts += 50; if (S.rope) drop(S, 'ring'); ev(S, 'ring', { x: it.x, y: it.y }); } }
    else if (it.k === ITEM.CLOUD) { if (q < 2.4) { it.on = false; if (S.rope) drop(S, 'cloud'); S.vx = 4.5; S.vy = 7.5; S.stun = 14; S.combo = 0; ev(S, 'zap', { x: it.x, y: it.y + it.oy }); S.cause = 'cloud'; S.ct = S.t; } }
    else if (ix < 2.1 && ix > -2.1 && S.y < 1.1 && S.vy < 0) { it.on = false; if (S.rope) drop(S, 'whale'); S.y = 1.1; S.vy = 15; S.vx = Math.max(S.vx, 8); S.whales++; ev(S, 'whale', { x: it.x, y: 0 }); }
  }
  if (S.y < 0) {
    if (S.save > 0) { S.save--; S.y = .1; if (S.rope) S.rope = null; S.vy = 16; S.vx = Math.max(S.vx, 8); S.combo = 0; ev(S, 'save'); }
    else { S.over = true; if (S.rope) S.rope = null; if (!(S.cause === 'cloud' && S.t - S.ct < 150)) S.cause = 'fall'; ev(S, 'over'); }
  }
  if (S.x > S.far) { S.far = S.x; S.idle = 0; } else if (!S.easy && ++S.idle > 600) { S.over = true; S.cause = 'fall'; ev(S, 'over'); }
  var l = Math.floor(S.far / WORLD); if (l > S.level) { S.level = l; ev(S, 'level', { n: l }); }
  S.score = Math.floor(S.far) + S.pts; if (S.t >= LIMIT && !S.over) { S.over = true; S.cause = 'time'; ev(S, 'over'); }
  while (S.gx < S.x + 60) grow(S); while (S.nodes.length && S.nodes[0].x < S.x - 30 && S.nodes[0] !== S.rope) S.nodes.shift(); while (S.items.length && S.items[0].x < S.x - 34) S.items.shift();
}
root.SwingSim = { VERSION: VERSION, TPS: TPS, WORLD: WORLD, REACH: REACH, NODE: NODE, ITEM: ITEM, NEED: NEED, HOLD: HOLD, LET: LET, create: create, step: step, aim: aim, open: open, mult: mult, rng: rng };
})(typeof window === 'undefined' ? globalThis : window);
