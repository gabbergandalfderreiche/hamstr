// Whale Up: rules without any graphics. Same seed + same inputs = exactly the same game on every device
// (only + - * / and sqrt, no Math.sin, no Math.random, no clock). The tank is W wide, y = 0 is its floor, y goes up. 60 steps per second.
(function (root) {
'use strict';
var VERSION = 4, TPS = 60, SUB = 4, DT = 1 / 60 / SUB, W = 10, LINE = 12.4, TOP = 14.2, GRAV = 34, COOL = 32, NEED = 26, PULL = 110, LIMIT = 40 * 60 * TPS;
//  plankton shrimp crab octopus fish puffer dolphin shark whale humpback golden whale | the coin: earned with a chain of four, lifts whatever it touches
var R = [.5, .68, .89, 1.1, 1.33, 1.58, 1.85, 2.12, 2.4, 2.65, 2.92, .62], PUMP = -1, GOLD = 10, COIN = 11;
var PTS = [2, 4, 7, 12, 20, 33, 55, 90, 150, 250, 1000];
var BAG = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3];          // what the crane carries: only the four small ones
function rng(a) { a >>>= 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function create(seed) {
  var S = { seed: seed >>> 0, r: rng(seed), t: 0, n: 0, b: [], bag: [], q: [], cool: 0, score: 0, combo: 0, cw: 0, best: 0, gauge: 0, pull: 0, merges: 0, over: false, danger: 0, ev: [], drops: 0, moons: 0 };
  for (var i = 0; i < 3; i++) S.q.push(i ? draw(S) : 0); return S;
}
// a shuffled bag instead of pure luck: no long droughts, the start stays small
function draw(S) { if (!S.bag.length) { S.bag = BAG.slice(); for (var i = S.bag.length; i-- > 1;) { var j = Math.floor(S.r() * (i + 1)), t = S.bag[i]; S.bag[i] = S.bag[j]; S.bag[j] = t; } } var v = S.bag.pop(); return S.n + S.q.length < 5 && v > 2 ? v - 2 : v; }
function add(S, k, x, y, vy, r) { var o = { id: S.n++, k: k, x: x, y: y, px: x, py: y, vx: 0, vy: vy, r: r || R[k], a: 0, w: 0, age: 0, hot: 0, hit: false, dead: false }; S.b.push(o); return o; }
// input: x in hundredths = drop there, PUMP = set off the magnet
function step(S, codes) {
  if (S.over) return; var i, j, n, b, c, s; S.ev.length = 0;
  if (codes) for (i = 0; i < codes.length; i++) {
    if (codes[i] === PUMP) { if (S.gauge >= NEED) { S.gauge = 0; S.pull = 84; S.ev.push({ e: 'pump' }); } }
    else if (S.cool <= 0) { var k = S.q.shift(), x = clamp(codes[i] / 100, R[k] + .02, W - R[k] - .02); while (S.q.length < 3) S.q.push(draw(S)); add(S, k, clamp(x + (S.r() - .5) * .06, R[k], W - R[k]), TOP, -4); S.drops++; S.combo = 0; S.cool = COOL; S.ev.push({ e: 'drop', k: k, x: x }); }
  }
  // drops land a hair to the side, so nothing balances on a point; a combo is only what ONE drop (or the magnet) sets off
  if (S.cool > 0) S.cool--; if (S.pull > 0) S.pull--; if (S.cw > 0 && --S.cw === 0) S.combo = 0;
  var B = S.b;
  for (s = 0; s < SUB; s++) {
    n = B.length;
    if (S.pull > 0) for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (B[i].k === B[j].k && B[i].k !== COIN) {       // magnet: equals pull each other, the nearer the stronger
      b = B[i]; c = B[j]; var ux = c.x - b.x, uy = c.y - b.y, ud = Math.sqrt(ux * ux + uy * uy) || 1, f = PULL * DT / (1 + ud * .22) / ud; b.vx += ux * f; b.vy += uy * f; c.vx -= ux * f; c.vy -= uy * f; }
    for (i = 0; i < n; i++) { b = B[i]; if (b.r < R[b.k]) b.r = Math.min(R[b.k], b.r + R[b.k] * .02); b.vy -= GRAV * DT; b.px = b.x; b.py = b.y; b.x += b.vx * DT; b.y += b.vy * DT; }
    for (var it = 0; it < 3; it++) for (i = 0; i < n; i++) { b = B[i]; if (b.dead) continue;
      for (j = i + 1; j < n; j++) { c = B[j]; if (c.dead) continue; var dx = c.x - b.x, dy = c.y - b.y, m = b.r + c.r, d = dx * dx + dy * dy; if (d >= m * m) continue;
        b.hit = c.hit = true; if ((b.k === c.k ? b.k !== COIN : b.k === COIN || c.k === COIN) && b.age > 3 && c.age > 3) { if (b.k === COIN) merge(S, c, b); else merge(S, b, c); if (b.dead) break; continue; }
        d = Math.sqrt(d); if (d < .001) { dx = b.id < c.id ? .001 : -.001; dy = 0; d = .001; } var p = (m - d) / d * .92, mb = b.r * b.r, mc = c.r * c.r, q = mc / (mb + mc); b.x -= dx * p * q; b.y -= dy * p * q; c.x += dx * p * (1 - q); c.y += dy * p * (1 - q); }
      if (b.x < b.r) b.x = b.r; else if (b.x > W - b.r) b.x = W - b.r; if (b.y < b.r) { b.y = b.r; b.hit = true; } }
    for (i = 0; i < n; i++) { b = B[i]; var vx = (b.x - b.px) / DT, vy = (b.y - b.py) / DT, bang = b.vy - vy; b.vx = clamp(vx, -9, 9); b.vy = clamp(vy, -26, S.pull > 0 ? 9 : 5); if (bang < -7 && !b.dead && b.age > 2 && !b.snd) { b.snd = 12; S.ev.push({ e: 'land', k: b.k, v: -bang, x: b.x, y: b.y }); }
      if (b.y < b.r + .02) b.vx *= .985; else if (b.hit) b.vx *= .996; b.w += (-b.vx / b.r - b.w) * .06; b.a += b.w * DT; }
  }
  if (B.some(function (b) { return b.dead; })) S.b = B = B.filter(function (b) { return !b.dead; });
  // liquidation: whoever sticks out above the line for two seconds ends the game
  var worst = 0; for (i = 0; i < B.length; i++) { b = B[i]; b.age++; if (b.snd) b.snd--; if (b.age > 50 && b.hit && b.y + b.r > LINE && S.pull <= 0) b.hot++; else b.hot = Math.max(0, b.hot - 3); if (b.hot > worst) worst = b.hot; }
  S.danger = Math.min(1, worst / 120); S.t++;
  if (worst >= 120 || S.t >= LIMIT) { S.over = true; S.ev.push({ e: 'over' }); }
}
function merge(S, b, c) {
  var k = b.k, coin = c.k === COIN, x = coin ? b.x : (b.x + c.x) / 2, y = coin ? b.y : (b.y + c.y) / 2; c.dead = true; S.merges++; S.combo++; S.cw = 75; S.best = Math.max(S.best, Math.min(k + 1, GOLD));
  var base = PTS[k], pts; if (k >= GOLD) { b.dead = true; S.moons++; }
  pts = base * Math.min(5, S.combo); S.score += pts; if (S.pull <= 0) S.gauge = Math.min(NEED, S.gauge + 1);
  if (!b.dead) { b.k = k + 1; b.x = b.px = x; b.y = b.py = y; b.vx = (b.vx + c.vx) / 2; b.vy = (b.vy + c.vy) / 2 + 2; b.r = Math.max(b.r, R[k + 1] * .8); b.age = 0; b.hot = 0; }
  S.ev.push({ e: 'merge', k: k + 1, coin: coin, id: b.id, x: x, y: y, pts: pts, combo: S.combo });
  if (S.combo === 4 && S.pull <= 0 && S.q.indexOf(COIN) < 0) { S.q.splice(1, 0, COIN); S.ev.push({ e: 'coin' }); }
}
root.WhaleSim = { VERSION: VERSION, TPS: TPS, W: W, LINE: LINE, TOP: TOP, R: R, NEED: NEED, PUMP: PUMP, COIN: COIN, rng: rng, create: create, step: step };
})(typeof window !== 'undefined' ? window : globalThis);
