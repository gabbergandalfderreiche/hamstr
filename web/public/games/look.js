// The player's look, shared by all Hamstr games: which hamster, what it wears, and what is owned.
//   localStorage['hamstr-look'] = {c, head, face, neck, trail}      localStorage['hamstr-own'] = [item ids]
// Looks only, nothing here changes how a game plays. purse.js keeps both in step between devices.
(function () {
'use strict';
var LOOK = 'hamstr-look', OWN = 'hamstr-own', SATS = 'hamstr-sats', SLOTS = ['head', 'face', 'neck', 'trail'], CHARS = ['hamstr', 'sora', 'kuro', 'yuki'];
var ITEMS = {
  beanie: { slot: 'head', price: 9000, name: ['Wintermütze', 'Winter beanie'], text: ['Für lange Bärenmärkte', 'For long bear markets'] },
  tophat: { slot: 'head', price: 12000, name: ['Zylinder', 'Top hat'], text: ['Alter Geldadel, seit gestern', 'Old money, since yesterday'] },
  halo: { slot: 'head', price: 40000, name: ['Heiligenschein', 'Halo'], text: ['Hat noch nie verkauft', 'Never sold a single sat'] },
  crown: { slot: 'head', price: 69000, name: ['ATH-Krone', 'ATH crown'], text: ['Für alle, die oben waren', 'For those who saw the top'] },
  shades: { slot: 'face', price: 8000, name: ['Coole Brille', 'Cool shades'], text: ['Verluste? Welche Verluste?', 'Losses? What losses?'] },
  laser: { slot: 'face', price: 50000, name: ['Laseraugen', 'Laser eyes'], text: ['Bis zum nächsten Hoch', 'Until the next high'] },
  bowtie: { slot: 'neck', price: 7000, name: ['Fliege', 'Bow tie'], text: ['Fein gemacht für den Dip', 'Dressed up for the dip'] },
  chain: { slot: 'neck', price: 21000, name: ['Goldkette', 'Gold chain'], text: ['Schwer wie dein Stack', 'Heavy as your stack'] },
  gold: { slot: 'trail', price: 10000, name: ['Goldspur', 'Gold trail'], text: ['Glänzt bei jedem Schritt', 'Shines with every step'], col: ['#fff0b0', '#ffc53a', '#f7931a'] },
  frost: { slot: 'trail', price: 10000, name: ['Frostspur', 'Frost trail'], text: ['Kalt wie 2018', 'Cold as 2018'], col: ['#ffffff', '#c8f4ff', '#7fdcff'] },
  rainbow: { slot: 'trail', price: 30000, name: ['Regenbogen', 'Rainbow'], text: ['Hopium zum Anschauen', 'Hopium you can see'], col: ['#ff5a6e', '#ffb42e', '#ffe95e', '#35e08c', '#5fdcff', '#a56bff'] }
};
function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function has(id) { return Object.prototype.hasOwnProperty.call(ITEMS, id); }
// only known hamsters and items, each in its own slot (also for looks that come from other players)
function clean(l) { var o = { c: l && CHARS.indexOf(l.c) >= 0 ? l.c : 'hamstr' }; if (l) SLOTS.forEach(function (s) { if (typeof l[s] === 'string' && has(l[s]) && ITEMS[l[s]].slot === s) o[s] = l[s]; }); return o; }
function owned() { var o = get(OWN); return Array.isArray(o) ? o.filter(has) : []; }
function mine() { var l = clean(get(LOOK)), o = owned(); SLOTS.forEach(function (s) { if (l[s] && o.indexOf(l[s]) < 0) delete l[s]; }); return l; }
function changed() { dispatchEvent(new Event('hamstr-look')); if (window.HamstrPurse) window.HamstrPurse.sync(); }

// ---- anchors as part of the square picture: top of the head, middle of the eyes, neck, each [x, y], r = tilt
var A = {
  stand: { h: [.51, .13], e: [.505, .37], n: [.51, .665], r: 0 }, front: { h: [.51, .13], e: [.475, .37], n: [.5, .665], r: -.03 }, back: { h: [.5, .13], r: 0 },
  side: { h: [.605, .145], e: [.79, .36], n: [.69, .67], r: .22, side: 1 }, ko: { h: [.49, .20], e: [.475, .475], n: [.49, .73], r: 0 }, cheer: { h: [.485, .09], e: [.51, .315], n: [.5, .62], r: -.04 },
  round: { h: [.5, .09], e: [.5, .40], n: [.5, .63], r: 0 }
};
A.new = A.stand;
var INK = '#1d0f0a';
function P(g, pts, close) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); if (close !== false) g.closePath(); }
function box(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function fs(g, f, w) { g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = w || 5; g.stroke(); g.fillStyle = f; g.fill(); }
function ell(g, x, y, a, b) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); }
function coin(g, x, y, r) { ell(g, x, y, r, r); fs(g, '#ffc53a', 4.5); ell(g, x, y, r * .72, r * .72); g.fillStyle = '#f7931a'; g.fill(); g.fillStyle = '#fff6da'; g.font = '900 ' + r * 1.25 + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₿', x, y + r * .08); }
// items are drawn around their anchor, 100 units = width of the hamster picture
var DRAW = {
  crown: function (g) {
    P(g, [[-23, 5], [-27, -20], [-13, -8], [0, -28], [13, -8], [27, -20], [23, 5]]); fs(g, '#ffc53a');
    P(g, [[-23, 5], [-27, -20], [-13, -8], [-9, -15], [-12, 5]]); g.fillStyle = '#ffe28a'; g.fill(); box(g, -23, -1, 46, 7, 2); g.fillStyle = '#e88a10'; g.fill();
    [[-27, -20], [0, -28], [27, -20]].forEach(function (p) { ell(g, p[0], p[1], 3.6, 3.6); fs(g, '#ff5a6e', 3.5); }); ell(g, 0, 2.5, 3, 3); g.fillStyle = '#8fe9ff'; g.fill();
  },
  tophat: function (g) {
    ell(g, 0, 2, 31, 7); fs(g, '#332c40'); P(g, [[-18, 0], [-21, -34], [21, -34], [18, 0]]); fs(g, '#3d354c'); ell(g, 0, -34, 21, 4.5); g.fillStyle = '#5a5070'; g.fill();
    P(g, [[-18.4, -4], [-19.3, -13], [19.3, -13], [18.4, -4]]); g.fillStyle = '#f7931a'; g.fill(); P(g, [[-15, -16], [-16, -29], [-11, -29], [-10.5, -16]]); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill();
  },
  beanie: function (g) {
    g.beginPath(); g.moveTo(-25, 3); g.bezierCurveTo(-27, -32, 27, -32, 25, 3); g.closePath(); fs(g, '#f7931a');
    g.strokeStyle = 'rgba(255,240,215,.75)'; g.lineWidth = 3; [-12, 0, 12].forEach(function (x) { g.beginPath(); g.moveTo(x, -3); g.quadraticCurveTo(x * .9, -14, x * .45, -21); g.stroke(); });
    box(g, -28, -3, 56, 11, 5.5); fs(g, '#fff2dc'); ell(g, 0, -27, 8, 8); fs(g, '#fff2dc'); ell(g, -2, -29, 3, 3); g.fillStyle = '#fff'; g.fill();
  },
  halo: function (g) { g.lineWidth = 11; g.strokeStyle = INK; ell(g, 0, -15, 23, 6.5); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#ffd45e'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#fff8d8'; g.stroke(); },
  shades: function (g, a) {
    if (a.side) { P(g, [[-28, -4], [-6, -3]], false); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); box(g, -10, -9, 19, 19, 7); fs(g, '#2b2740', 4); P(g, [[-5, -5], [0, -5], [-4, 4], [-7, 4]]); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); return; }
    P(g, [[-30, -7], [30, -7]], false); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
    [-1, 1].forEach(function (d) { g.beginPath(); var x = d * 16; g.moveTo(x - 13, -9); g.lineTo(x + 13, -9); g.quadraticCurveTo(x + 14, 12, x, 12); g.quadraticCurveTo(x - 14, 12, x - 13, -9); fs(g, '#2b2740', 4);
      P(g, [[x - 8, -6], [x - 1, -6], [x - 6, 5], [x - 9, 1]]); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); });
  },
  laser: function (g, a) {
    (a.side ? [0] : [-15, 15]).forEach(function (x) {
      var b = a.side ? 40 : 24, q = g.createRadialGradient(x, 0, 1, x, 0, 17); q.addColorStop(0, 'rgba(255,70,60,.95)'); q.addColorStop(1, 'rgba(255,30,30,0)'); g.fillStyle = q; ell(g, x, 0, 17, 17); g.fill();
      g.fillStyle = 'rgba(255,60,50,.9)'; P(g, a.side ? [[x, -4], [x + b, -1], [x + b, 1], [x, 4]] : [[x - b, 0], [x, -4], [x + b, 0], [x, 4]]); g.fill();
      ell(g, x, 0, 5.5, 5.5); g.fillStyle = '#ff3b30'; g.fill(); ell(g, x, 0, 2.8, 2.8); g.fillStyle = '#fff'; g.fill(); });
  },
  bowtie: function (g) { [-1, 1].forEach(function (d) { P(g, [[0, 0], [d * 17, -9], [d * 17, 9]]); fs(g, '#f7931a', 4.5); P(g, [[d * 5, 0], [d * 15, -5], [d * 15, 0]]); g.fillStyle = '#ffc06a'; g.fill(); }); box(g, -5, -5.5, 10, 11, 3.5); fs(g, '#e0760c', 4); },
  chain: function (g, a) { var w = a.side ? 13 : 21; g.beginPath(); g.moveTo(-w, -7); g.quadraticCurveTo(0, 15, w, -7); g.lineCap = 'round'; g.lineWidth = 7.5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#ffd45e'; g.stroke(); g.setLineDash([1, 5]); g.lineWidth = 2; g.strokeStyle = '#c97a08'; g.stroke(); g.setLineDash([]); coin(g, 0, 9, 8.5); }
};
function item(g, id, at, a, x, y, s) { g.save(); g.translate(x + at[0] * s, y + at[1] * s); if (a.r) g.rotate(a.r); g.scale(s / 100, s / 100); DRAW[id](g, a); g.restore(); }
// puts everything the look wears onto a hamster picture drawn at x, y with width s
function wear(g, l, pose, x, y, s, noHat) {
  var a = A[pose]; if (!l || !a) return;
  if (l.neck && a.n) item(g, l.neck, a.n, a, x, y, s); if (l.face && a.e) item(g, l.face, a.e, a, x, y, s); if (l.head && !noHat) item(g, l.head, a.h, a, x, y, s);
}
// ribbon behind a moving player; pts = [[x, y], ...] from old to new
function trail(g, id, pts, w) {
  if (!id || !has(id) || !ITEMS[id].col || pts.length < 2) return;
  var c = ITEMS[id].col, n = c.length, p = [pts[0]], N = [], i, q, m, L;
  for (i = 1; i < pts.length; i++) { var u = pts[i - 1], v = pts[i]; p.push([u[0] * .75 + v[0] * .25, u[1] * .75 + v[1] * .25], [u[0] * .25 + v[0] * .75, u[1] * .25 + v[1] * .75]); }   // round corners
  p.push(pts[pts.length - 1]); m = p.length;
  for (i = 0; i < m; i++) { var e = p[Math.max(0, i - 1)], f = p[Math.min(m - 1, i + 1)], dx = f[0] - e[0], dy = f[1] - e[1]; L = Math.hypot(dx, dy) || 1; N.push([-dy / L, dx / L, (.35 + .65 * i / (m - 1)) * w]); }
  var A0 = p[0], B0 = p[m - 1], far = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]) > w;
  // the first colour stays on top, also when running to the left
  var up = B0[0] < A0[0] ? -1 : 1;
  g.save();
  for (q = 0; q < n; q++) {
    var o1 = (q / n - .5) * up, o2 = ((q + 1.06) / n - .5) * up, col = c[q]; g.beginPath();
    for (i = 0; i < m; i++) g.lineTo(p[i][0] + N[i][0] * N[i][2] * o1, p[i][1] + N[i][1] * N[i][2] * o1);
    for (i = m; i--;) g.lineTo(p[i][0] + N[i][0] * N[i][2] * o2, p[i][1] + N[i][1] * N[i][2] * o2);
    if (far) { var r = g.createLinearGradient(A0[0], A0[1], B0[0], B0[1]); r.addColorStop(0, col + '00'); r.addColorStop(.45, col + 'b0'); r.addColorStop(1, col + 'f0'); g.fillStyle = r; } else g.fillStyle = col + '90';
    g.closePath(); g.fill();
  }
  g.restore();
}

// ---- pictures for the page: plain file first, the dressed one replaces it as soon as it is painted
var DIR = '/games/hodl-boom/assets/', done = {}, wait = {};
function key(l, pose) { return [l.c, l.head || '', l.face || '', l.neck || '', pose].join('.'); }
function plain(l, pose) { return DIR + l.c + '-' + pose + '.webp'; }
function paint(l, pose) {
  var k = key(l, pose); if (done[k] || wait[k]) return; wait[k] = 1; var im = new Image();
  im.onload = function () { var c = document.createElement('canvas'), S = 220, z = l.head ? .84 : 1, w = S * z, x = (S - w) / 2, y = S - w; c.width = c.height = S; var g = c.getContext('2d'); g.drawImage(im, x, y, w, w); wear(g, l, pose, x, y, w);
    done[k] = c.toDataURL(); document.querySelectorAll('img[data-look="' + k + '"]').forEach(function (e) { e.src = done[k]; }); };
  im.onerror = function () { delete wait[k]; }; im.src = plain(l, pose);
}
function dressed(l) { return l.head || l.face || l.neck; }
function attr(l, pose) { l = clean(l); if (!dressed(l)) return 'src="' + plain(l, pose) + '"'; var k = key(l, pose); paint(l, pose); return 'src="' + (done[k] || plain(l, pose)) + '" data-look="' + k + '"'; }
function put(img, l, pose) { l = clean(l); if (!dressed(l)) { img.removeAttribute('data-look'); img.src = plain(l, pose); return; } var k = key(l, pose); img.dataset.look = k; paint(l, pose); img.src = done[k] || plain(l, pose); }
function icon(id) {
  var c = document.createElement('canvas'), g; c.width = c.height = 144; g = c.getContext('2d'); var it = ITEMS[id];
  if (it.col) { g.translate(-10, 72); trail(g, id, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [i * 20, Math.sin(i * .8) * 14]; }), 52); return c.toDataURL(); }
  var z = { shades: 1.9, laser: 1.7, bowtie: 2.7, chain: 2.5, halo: 2.2, crown: 2, tophat: 1.9, beanie: 1.9 }[id], dy = { crown: 11, tophat: 16, beanie: 12, halo: 15, chain: -5, shades: -1 }[id] || 0;
  g.translate(72, 72); g.scale(z, z); g.translate(0, dy); DRAW[id](g, {}); return c.toDataURL();
}
// who plays which hamster: wishes first (in seat order), nobody twice, everyone else gets what is left
function cast(seats) {
  var used = {}, out = {};
  seats.forEach(function (s) { if (s.look) { var c = clean(s.look).c; if (!used[c]) { used[c] = 1; out[s.i] = c; } } });
  seats.forEach(function (s) { if (!out[s.i]) { var d = CHARS[s.i]; if (used[d]) d = CHARS.filter(function (c) { return !used[c]; })[0]; used[d] = 1; out[s.i] = d; } });
  return out;
}
window.HLook = {
  ITEMS: ITEMS, SLOTS: SLOTS, CHARS: CHARS, clean: clean, mine: mine, owned: owned, wear: wear, trail: trail, attr: attr, put: put, icon: icon, cast: cast,
  save: function (l) { set(LOOK, clean(l)); changed(); },
  // pays with play sats; false = not enough, already owned or storage is full
  buy: function (id) { var w = get(SATS), o = owned(); if (!has(id) || !w || o.indexOf(id) >= 0 || w.bal < ITEMS[id].price) return false;
    if (!set(OWN, o.concat(id))) return false; w.bal -= ITEMS[id].price; if (!set(SATS, w)) { set(OWN, o); return false; } changed(); return true; }
};
})();
