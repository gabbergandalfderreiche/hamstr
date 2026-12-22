// Hamster Stampede: rules of the race, without any graphics. Same seed + same inputs = exactly the same race, on every device
// (only + - * / and sqrt, no Math.sin, no Math.random, no clock). x = across, z = forward, y = up. 60 steps per second.
(function (root) {
'use strict';
var VERSION = 1, TPS = 60, DT = 1 / 60, TAU = 6.283185307179586, HALF = 5, SPEED = 7, GRAV = 26, QUOTA = [8, 4, 1], LIMIT = 80 * TPS;
var IDLE = 32, JUMP = 40, DIVE = 41;                       // input codes: 0..31 direction (0 = forward, clockwise), 32 = stand still
function rng(a) { a >>>= 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function sn(x) { x /= TAU; x -= Math.floor(x); var s = 1; if (x > .5) { x -= .5; s = -1; } if (x > .25) x = .5 - x; x *= TAU; var q = x * x; return s * x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110))))); }
function cs(x) { return sn(x + TAU / 4); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
var DIRS = []; for (var i = 0; i < 32; i++) DIRS.push([sn(i / 32 * TAU), cs(i / 32 * TAU)]);

// ---------------------------------------------------------------- track
// floors: {x0,x1,z0,z1,k}  k: 'n' normal, 'ice', 'tile' (falls after a step)
var POOL = [['gaps', 'spin', 'paws', 'roll', 'doors', 'pump'], ['gaps', 'spin', 'paws', 'roll', 'doors', 'pump', 'ice', 'tiles'], ['spin', 'paws', 'roll', 'tiles', 'ice', 'gaps', 'pump']], COUNT = [4, 5, 5];
function buildTrack(seed, round) {
  var r = rng(seed), pool = POOL[round].slice(), segs = [], floors = [], z = 6, i, j, T;
  function fl(x0, x1, z0, z1, k) { var f = { x0: x0, x1: x1, z0: z0, z1: z1, k: k || 'n', s: segs.length }; floors.push(f); return f; }
  fl(-HALF, HALF, -10, z); var hard = round;
  for (i = 0; i < COUNT[round]; i++) {
    var type = pool.splice(Math.floor(r() * pool.length), 1)[0], g = { type: type, z0: z, i: i }; fl(-HALF, HALF, z, z + 4); z += 4;
    if (type === 'gaps') { for (j = 0; j < 4; j++) { var hole = 2.3 + hard * .3 + r() * .5, w = hard ? 3.2 : 4.2, c = (r() * 2 - 1) * (HALF - w); z += hole; fl(c - w, c + w, z, z + 3.8); z += 3.8; } z += 2.4; }
    else if (type === 'spin') { g.sp = []; for (j = 0; j < 2; j++) { fl(-HALF, HALF, z, z + 11); g.sp.push({ z: z + 5.5, w: (j % 2 ? -1 : 1) * (1.25 + hard * .3 + r() * .35), a: r() * TAU }); z += 11; } }
    else if (type === 'paws') { g.pw = []; fl(-HALF, HALF, z, z + 19); for (j = 0; j < 4; j++) g.pw.push({ z: z + 3 + j * 4.4, w: 1.5 + hard * .25 + r() * .5, a: r() * TAU, R: 3.4 }); z += 19; }
    else if (type === 'roll') { g.L = 26; fl(-HALF, HALF, z, z + 24); g.ro = []; var n = 5 + hard; for (j = 0; j < n; j++) g.ro.push({ x: (j % 5 - 2) * 2, v: 5.5 + hard * .6 + r() * 2, p: r() * g.L }); z += 24; }
    else if (type === 'doors') { g.dr = []; fl(-HALF, HALF, z, z + 18); for (j = 0; j < 3; j++) { var a = Math.floor(r() * 5), b = (a + 1 + Math.floor(r() * 4)) % 5; g.dr.push({ z: z + 3.5 + j * 5.5, ok: [0, 1, 2, 3, 4].map(function (q) { return q === a || q === b && j < 2; }), open: [0, 0, 0, 0, 0], known: [0, 0, 0, 0, 0] }); } z += 18; }
    else if (type === 'pump') { g.pd = []; for (j = 0; j < 2; j++) { fl(-HALF, HALF, z, z + 5); [-3, 0, 3].forEach(function (x) { g.pd.push({ x: x, z: z + 3.8, r: 1.05 }); }); z += 5 + 6.2 + hard * .15; fl(-HALF, HALF, z, z + 2.5); z += 2.5; } }
    else if (type === 'ice') { g.bp = []; var o = r() < .5 ? -1 : 1; for (j = 0; j < 4; j++) { fl(o < 0 ? -HALF : -1.6, o < 0 ? 1.6 : HALF, z, z + 6, 'ice'); g.bp.push({ x: o * (1.2 + r() * 2.6), z: z + 2 + r() * 2.5, r: .75 }); z += 6; o = -o; } }
    else if (type === 'tiles') { g.tz = z; for (j = 0; j < 45; j++) { var t = fl(-HALF + j % 5 * 2, -HALF + j % 5 * 2 + 2, z + Math.floor(j / 5) * 2, z + Math.floor(j / 5) * 2 + 2, 'tile'); t.t = 0; } z += 18; }
    g.z1 = z; segs.push(g);
  }
  T = { seed: seed, round: round, segs: segs, floors: floors, end: z + 4 }; fl(-HALF, HALF, z, z + 14);
  // index of the floors by metre, so looking one up stays cheap
  T.idx = []; floors.forEach(function (f) { for (var q = Math.floor(f.z0) + 12; q <= Math.floor(f.z1) + 12; q++) (T.idx[q] = T.idx[q] || []).push(f); });
  return T;
}
function floorAt(T, x, z, m) { var l = T.idx[Math.floor(z) + 12]; if (!l) return null; for (var i = 0; i < l.length; i++) { var f = l[i]; if (x > f.x0 - m && x < f.x1 + m && z >= f.z0 - m && z <= f.z1 + m && !(f.k === 'tile' && f.t > 32)) return f; } return null; }
function pawX(p, t) { return p.R * sn(p.a + p.w * t); }
function rollZ(g, c, t) { var q = (c.p + c.v * t) / g.L; return g.z1 + 1 - (q - Math.floor(q)) * g.L; }

// ---------------------------------------------------------------- race: ids = who takes part, 0 is the person
function create(seed, round, ids) {
  var T = buildTrack(seed, round), r = rng(seed ^ 0x9E3779B9), S = { T: T, t: 0, round: round, r: r, ev: [], done: [], over: false, quota: QUOTA[round], h: [] };
  ids.forEach(function (id, n) { var k = r();
    S.h.push({ id: id, bot: id !== 0, k: k, x: (n % 6 - 2.5) * 1.55, z: n < 6 ? -3 : -5, y: 0, vx: 0, vz: 0, vy: 0, g: true, dir: IDLE, wx: 0, wz: 0, jb: 0, co: 0, dive: 0, stun: 0, dead: 0, cp: 0, seg: 0, falls: 0, fin: -1, face: 0,
      spd: id === 0 ? SPEED : SPEED * (.86 + .075 * k + round * .015), tx: 0, tn: 0, late: 0, react: 0, door: -1, dz: 0, wait: Math.floor(r() * 16) }); });
  S.me = S.h.filter(function (h) { return !h.bot; })[0] || null; return S;
}
function emit(S, h, e) { S.ev.push({ e: e, h: h }); }
function hit(S, h, vx, vz, vy, stun) { if (h.stun > .15 && vy > 3) return; h.vx = vx; h.vz = vz; if (vy) { h.vy = vy; h.g = false; } h.stun = stun; h.dive = 0; emit(S, h, vy > 3 ? 'hit' : 'bump'); }

function think(S, h) {                                       // bots see the same track as the person and make mistakes
  var T = S.T, t = S.t * DT, r = S.r, g = T.segs[h.seg], go = 1, q, i, d;
  if (h.wait > 0) { h.wait--; h.wx = h.wz = 0; return; }
  if (S.t >= h.tn) { h.tn = S.t + 40 + Math.floor(r() * 60); h.tx = (r() * 2 - 1) * 3.8; h.late = r() < .05 + (1 - h.k) * .14 ? .45 : 0; h.react = r(); }
  var gx = h.tx, wx, ahead = h.z + 2.6, jump = false, f;
  if (g && h.z > g.z0 - 1 && h.z < g.z1) {
    if (g.type === 'spin') for (i = 0; i < 2; i++) { var s = g.sp[i]; d = h.z - s.z; if (d > -6 && d < 5.4) {
        if (h.x > -1.3 && h.x < 1.3) gx = h.x < 0 ? -2.2 : 2.2; else gx = h.x;
        var ca = cs(s.a + s.w * t), sa = sn(s.a + s.w * t), px = h.x + h.vx * .1, pz = d + h.vz * .1, v = -px * sa + pz * ca, u = px * ca + pz * sa, rate = -s.w * u;   // v = distance to the bar, rate = how fast it changes by turning
        rate += -h.vx * sa + h.vz * ca; if (v * rate < 0 && u * u < 26) { var tti = (Math.abs(v) - .75) / Math.abs(rate); if (tti < .2 - h.late * .3 && tti > -.1) jump = true; } } }
    if (g.type === 'paws') for (i = 0; i < 4; i++) { var p = g.pw[i]; d = p.z - h.z; if (d > -.4 && d < 2.6) { q = pawX(p, t + d / 6.5); if (Math.abs(q - h.x) < 2.3 && !h.late) { if (d < 1.9) go = d < 1.3 ? -.3 : .1; gx = pawX(p, t + d / 6.5 + .3) > h.x ? -4 : 4; if (Math.abs(q) < 1) gx = h.x; } } }
    if (g.type === 'roll') g.ro.forEach(function (c) { d = rollZ(g, c, t) - h.z; if (d > -.6 && d < 3.5 + h.k * 4 && Math.abs(c.x - h.x) < 1.5 && !h.late) gx = c.x > 3 ? c.x - 2 : c.x < -3 ? c.x + 2 : c.x + (h.x >= c.x ? 2 : -2); });
    if (g.type === 'doors') for (i = 0; i < 3; i++) { var w = g.dr[i]; d = w.z - h.z; if (d > -.2 && d < 5.4) {
        if (h.dz !== w.z || h.door < 0 || w.known[h.door]) { h.dz = w.z; h.door = Math.floor(r() * 5); for (q = 0; q < 5 && w.known[h.door]; q++) h.door = (h.door + 1) % 5; }
        for (q = 0; q < 5; q++) if (w.open[q] && Math.abs((q - 2) * 2 - h.x) < 2.2 + h.k * 5) h.door = q;
        gx = (h.door - 2) * 2; if (d < 1.6 && Math.abs(gx - h.x) > .8) go = d < .8 ? -.3 : .15; break; } }
    if (g.type === 'pump') { var bb = 9; g.pd.forEach(function (p) { if (p.z > h.z - .8 && p.z < h.z + 6 && Math.abs(p.x - h.x) < bb) { bb = Math.abs(p.x - h.x); gx = p.x + (h.react - .5) * .9; } }); if (h.g && bb > 1.1 && !floorAt(T, h.x, h.z + 1.2, 0)) go = 0; }
    if (g.type === 'tiles') { var col = clamp(Math.floor((h.x + HALF) / 2), 0, 4), bc = col, bd = 9; for (q = 0; q < 5; q++) { f = floorAt(T, q * 2 - 4, h.z + 1.9, 0); if (f && !(f.t > 12) && Math.abs(q - col) + (q === h.id % 5 ? -.5 : 0) < bd) { bd = Math.abs(q - col) + (q === h.id % 5 ? -.5 : 0); bc = q; } } gx = bc * 2 - 4; }
    if (g.type === 'ice') { ahead = h.z + 3.4; g.bp.forEach(function (b) { d = b.z - h.z; if (d > 0 && d < 4 && Math.abs(b.x - gx) < 1.4) gx = b.x > 0 ? b.x - 1.7 : b.x + 1.7; }); }
  }
  f = null; var l = T.idx[Math.floor(ahead) + 12] || T.idx[Math.floor(ahead + 2.5) + 12]; if (l && (!g || g.type !== 'tiles')) { f = l[0]; for (i = 1; i < l.length; i++) if (l[i].z1 > f.z1) f = l[i]; gx = clamp(gx, f.x0 + .8, f.x1 - .8); }
  // jump at an edge if there is ground behind it
  if (h.g) { d = .5 - h.late; if (!floorAt(T, h.x + h.vx * .07, h.z + d, 0) && h.vz > 2) for (q = 1.6; q < 4.6; q += .6) if (floorAt(T, h.x + h.vx * .4, h.z + d + q, 0)) { jump = true; break; }
    var here = floorAt(T, h.x, h.z, .2); if (here && here.k === 'tile' && here.t > 14) jump = true; }
  wx = clamp((gx - h.x) * 1.4 - (g && g.type === 'ice' ? h.vx * .45 : h.vx * .1), -.85, .85);
  h.wx = wx; h.wz = go; if (jump && h.jb <= 0) h.jb = .1;
  if (h.k > .5 && h.z > T.end - 1.6 && h.g && h.dive <= 0) h.jd = 1;
}

function step(S, codes) {
  if (S.over) return; var T = S.T, t = S.t * DT, H = S.h, i, j, me = S.me; S.ev.length = 0;
  if (codes && me) for (i = 0; i < codes.length; i++) { var c = codes[i]; if (c <= IDLE) me.dir = c; else if (c === JUMP) me.jb = .13; else if (c === DIVE) me.jd = 1; }
  T.floors.forEach(function (f) { if (f.t > 0) { f.t++; if (f.t > 190) f.t = 0; } });
  for (i = 0; i < H.length; i++) {
    var h = H[i]; if (h.fin >= 0) continue;
    if (h.dead > 0) { h.dead -= DT; if (h.dead <= 0) { h.dead = 0; h.x = (h.id % 5 - 2) * 1.5; h.z = (h.cp < T.segs.length ? T.segs[h.cp].z0 : T.end - 4) + 1; h.y = 3; h.vx = h.vz = h.vy = 0; h.g = false; h.stun = 0; h.dive = 0; h.seg = h.cp; emit(S, h, 'back'); } continue; }
    if (h.bot) think(S, h); else { var v = DIRS[h.dir]; h.wx = v ? v[0] : 0; h.wz = v ? v[1] : 0; }
    var fl = h.g ? floorAt(T, h.x, h.z, .25) : null, ice = fl && fl.k === 'ice', ctrl = h.stun <= 0 && h.dive <= 0, m = Math.sqrt(h.wx * h.wx + h.wz * h.wz), k = m > 1 ? 1 / m : 1, ax, az, a;
    if (h.stun > 0) h.stun -= DT; if (h.dive > 0) h.dive -= DT; if (h.jb > 0) h.jb -= DT; h.co = h.g ? .09 : h.co - DT;
    if (ctrl) { ax = h.wx * k * h.spd; az = h.wz * k * h.spd; if (!h.g && h.vz > h.spd && h.wz > .3) az = h.vz; a = h.g ? ice ? 10 : 48 : 19; if (m > .1) h.face = h.wx; }
    else { ax = az = 0; a = h.g ? h.dive > 0 ? ice ? 3 : 15 : ice ? 3 : 13 : 0; }
    var ex = ax - h.vx, ez = az - h.vz, e = Math.sqrt(ex * ex + ez * ez), st = a * DT; if (e > st) { ex *= st / e; ez *= st / e; } h.vx += ex; h.vz += ez;
    if (ctrl && h.jb > 0 && h.co > 0) { h.vy = 8.6; h.g = false; h.jb = h.co = 0; emit(S, h, 'jump'); }
    if (h.jd) { h.jd = 0; if (ctrl) { var dx = m > .1 ? h.wx / m : 0, dz = m > .1 ? h.wz / m : 1; h.vx = dx * 10; h.vz = dz * 10; h.vy = h.g ? 3.4 : Math.max(h.vy, 2.6); h.g = false; h.co = 0; h.dive = .62; emit(S, h, 'dive'); } }
    h.x += h.vx * DT; h.z += h.vz * DT; if (h.z < -9) { h.z = -9; if (h.vz < 0) h.vz = 0; }
    // height and floor
    var was = h.g; if (!h.g) { h.vy -= GRAV * DT; h.y += h.vy * DT; }
    fl = floorAt(T, h.x, h.z, .25);
    if (fl && h.vy <= 0 && h.y <= 0 && h.y > -.5) { h.y = 0; h.vy = 0; h.g = true; if (!was) emit(S, h, 'land'); if (fl.k === 'tile' && !fl.t) fl.t = 1; if (fl.s > h.cp && fl.s <= T.segs.length) h.cp = fl.s; }
    else if (h.g && !fl) { h.g = false; h.vy = 0; }
    if (h.y < -8) { h.dead = .75; h.falls++; emit(S, h, 'fall'); continue; }
    while (h.seg < T.segs.length && h.z > T.segs[h.seg].z1 - .2) h.seg++;
    if (h.y > -.6) obstacles(S, h, t);
    if (h.z >= T.end && h.y > -.5) { h.fin = S.done.length; S.done.push(h.id); h.at = S.t; emit(S, h, 'fin'); if (S.done.length >= S.quota) S.over = true; }
  }
  // hamsters push each other a little
  for (i = 0; i < H.length; i++) for (j = i + 1; j < H.length; j++) { var p = H[i], q = H[j]; if (p.fin >= 0 || q.fin >= 0 || p.dead > 0 || q.dead > 0) continue; var X = q.x - p.x, Z = q.z - p.z, D = X * X + Z * Z, Y = p.y - q.y;
    if (D > 1.1 || Y > 1 || Y < -1) continue; D = Math.sqrt(D) || .01; if (D < .02) X = .01; var o = (1.05 - D) * .5 / D; p.x -= X * o; p.z -= Z * o; q.x += X * o; q.z += Z * o;
    var P = p.dive > 0, Q = q.dive > 0; if (P !== Q) { var u = P ? q : p, n = P ? 1 : -1; if (u.stun <= 0) hit(S, u, X / D * 5 * n, Z / D * 5 * n, 2.4, .3); } }
  S.t++; if (S.t >= LIMIT && !S.over) { S.over = true; H.filter(function (h) { return h.fin < 0; }).sort(function (a, b) { return b.z - a.z || a.id - b.id; }).slice(0, S.quota - S.done.length).forEach(function (h) { h.fin = S.done.length; S.done.push(h.id); }); }
}
function obstacles(S, h, t) {
  var g = S.T.segs[h.seg], i, d, dx, dz; if (!g) return;
  if (g.sp) for (i = 0; i < g.sp.length; i++) { var s = g.sp[i]; dz = h.z - s.z; d = h.x * h.x + dz * dz; if (d > 28) continue;
      if (d < 1 && h.y < 2) { d = Math.sqrt(d) || .01; h.x = h.x / d; h.z = s.z + dz / d; }
      var ca = cs(s.a + s.w * t), sa = sn(s.a + s.w * t), v = -h.x * sa + dz * ca, u = h.x * ca + dz * sa; if (h.y < .62 && v < .62 && v > -.62 && u < 4.9 && u > -4.9 && h.stun <= 0) { var f = s.w * u, n = f < 0 ? -1 : 1; f = n * (4.5 + Math.abs(f) * .55); hit(S, h, -sa * f, ca * f, 5.2, .6); } }
  if (g.pw) for (i = 0; i < 4; i++) { var p = g.pw[i]; dz = h.z - p.z; if (dz > 1.05 || dz < -1.05 || h.y > 1.9) continue; var px = pawX(p, t), pv = p.R * p.w * cs(p.a + p.w * t); dx = h.x - px; if (dx > 1.75 || dx < -1.75) continue;
      if (1.75 - Math.abs(dx) < 1.05 - Math.abs(dz)) { n = dx < 0 ? -1 : 1; h.x = px + n * 1.75; if (pv * n > 1.2) hit(S, h, pv * 1.25 + n * 2, h.vz * .2, 3.4, .45); else if (h.vx * n < 0) h.vx = 0; }
      else { n = dz < 0 ? -1 : 1; h.z = p.z + n * 1.05; if (h.vz * n < 0) h.vz = 0; } }
  if (g.ro) for (i = 0; i < g.ro.length; i++) { var c = g.ro[i]; dx = h.x - c.x; dz = h.z - rollZ(g, c, t); d = h.y + .5 - .95; if (dx * dx + dz * dz + d * d < 1.7 && h.stun <= 0) hit(S, h, dx * 3, -c.v - 1, 5, .7); }
  if (g.dr) for (i = 0; i < 3; i++) { var w = g.dr[i]; dz = h.z - w.z; if (dz > .65 || dz < -.65) continue; var q = clamp(Math.floor((h.x + HALF) / 2), 0, 4), l = h.x + HALF - q * 2;
      if (w.open[q]) { if (dz < .3 && dz > -.3) h.x = clamp(l, .4, 1.6) + q * 2 - HALF; continue; }
      if (dz < 0 && w.ok[q] && h.vz > .2) { w.open[q] = 1; h.vz *= .5; emit(S, h, 'door'); continue; }
      n = dz < 0 ? -1 : 1; h.z = w.z + n * .65; if (h.vz * n < 0) { if (n < 0 && !w.ok[q]) w.known[q] = 1; if (n < 0 && h.vz > 2.5) { hit(S, h, h.vx * .3, -4, 2, .35); emit(S, h, 'fake'); } else h.vz = 0; } }
  if (g.pd && h.g) for (i = 0; i < g.pd.length; i++) { var o = g.pd[i]; dx = h.x - o.x; dz = h.z - o.z; if (dx * dx + dz * dz < o.r * o.r) { h.vy = 14; h.g = false; h.co = 0; h.vz = Math.max(h.vz, 8.2); h.dive = 0; emit(S, h, 'pad'); break; } }
  if (g.bp) for (i = 0; i < g.bp.length; i++) { o = g.bp[i]; dx = h.x - o.x; dz = h.z - o.z; d = dx * dx + dz * dz; if (d < 1.44 && h.y < 1.2) { d = Math.sqrt(d) || .01; h.x = o.x + dx / d * 1.2; h.z = o.z + dz / d * 1.2; hit(S, h, dx / d * 6, dz / d * 6, 2.2, .22); } }
}
// place in the race right now, 1 = first
function place(S, h) { if (h.fin >= 0) return h.fin + 1; var n = 1; S.h.forEach(function (o) { if (o !== h && (o.fin >= 0 || o.z > h.z)) n++; }); return n; }
var roundSeed = function (seed, r) { return (Math.imul(seed ^ 0x51ED27, 2654435761) + Math.imul(r + 1, 0x9E3779B1)) >>> 0; };
root.StampedeSim = { VERSION: VERSION, TPS: TPS, HALF: HALF, QUOTA: QUOTA, IDLE: IDLE, JUMP: JUMP, DIVE: DIVE, rng: rng, sn: sn, cs: cs, create: create, step: step, place: place, floorAt: floorAt, pawX: pawX, rollZ: rollZ, roundSeed: roundSeed, think: think };
})(typeof window !== 'undefined' ? window : globalThis);
