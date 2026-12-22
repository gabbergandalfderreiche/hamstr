// The player's look, shared by all Hamstr games: which hamster, what it wears, and what is owned.
//   localStorage['hamstr-look'] = {c, head, face, neck, trail}      localStorage['hamstr-own'] = [item ids]
// Looks only, nothing here changes how a game plays. purse.js keeps both in step between devices.
(function () {
'use strict';
var LOOK = 'hamstr-look', OWN = 'hamstr-own', SATS = 'hamstr-sats', SLOTS = ['head', 'face', 'neck', 'trail'], CHARS = ['hamstr', 'sora', 'kuro', 'yuki'];
// size of each hat inside its cell
var CELL = 176, SIZE = [[172,131],[172,131],[172,135],[172,158],[172,119],[172,128],[172,103],[172,106],[172,144],[172,115],[172,139],[172,98],[172,135],[172,99],[172,115],[154,172],[172,132],[172,122],[172,73],[172,119],[172,97],[172,128],[172,159],[172,117]];
function hat(cell, w, b, price, de, en, tde, ten) { return { slot: 'head', cell: cell, w: w, b: b, h: w * SIZE[cell][1] / SIZE[cell][0], price: price, name: [de, en], text: [tde, ten] }; }
var ITEMS = {
  // painted hats, items/hats.webp (6 x 4 cells of 176 px): cell, w = width, b = lower edge below the top of the head, both in % of the hamster
  headband: hat(13, 90, 36, 5000, 'Stirnband', 'Headband', 'Volle Konzentration', 'Fully focused'),
  cap: hat(2, 72, 15, 6000, 'Bitcoin-Kappe', 'Bitcoin cap', 'Schlicht und orange', 'Plain and orange'),
  party: hat(15, 46, 7, 7000, 'Partyhut', 'Party hat', 'Gefeiert wird jeder Pump', 'Every pump is a party'),
  straw: hat(6, 82, 12, 7500, 'Strohhut', 'Straw hat', 'Urlaub vom Chart', 'A break from the chart'),
  chef: hat(5, 60, 6, 8000, 'Kochmütze', 'Chef hat', 'Gelernt bei Rekt Burger', 'Trained at Rekt Burger'),
  beanie: hat(3, 70, 13, 9000, 'Wintermütze', 'Winter beanie', 'Für lange Bärenmärkte', 'For long bear markets'),
  builder: hat(4, 72, 12, 9500, 'Bauhelm', 'Hard hat', 'Wir bauen weiter', 'Still building'),
  tophat: hat(1, 66, 9, 12000, 'Zylinder', 'Top hat', 'Alter Geldadel, seit gestern', 'Old money, since yesterday'),
  flowers: hat(20, 76, 15, 13000, 'Blütenkranz', 'Flower crown', 'Frühling im Portfolio', 'Spring in the portfolio'),
  santa: hat(14, 76, 11, 14000, 'Nikolausmütze', 'Santa hat', 'Die Rallye kommt bestimmt', 'The rally will come'),
  cowboy: hat(7, 84, 14, 15000, 'Cowboyhut', 'Cowboy hat', 'Wilder Westen, wilder Markt', 'Wild west, wild market'),
  miner: hat(17, 72, 13, 16000, 'Miner-Helm', 'Miner helmet', 'Gräbt noch selbst', 'Still digs by hand'),
  phones: hat(21, 124, 50, 18000, 'Gaming-Kopfhörer', 'Gaming headset', 'Hört nur auf gute Calls', 'Only hears good calls'),
  pirate: hat(11, 84, 14, 20000, 'Piratenhut', 'Pirate hat', 'Not your keys, not your ship', 'Not your keys, not your ship'),
  tanker: hat(16, 84, 35, 22000, 'Panzerhaube', 'Tank cap', 'Für echte Dip-Fahrer', 'For real dip drivers'),
  devil: hat(19, 74, 24, 24000, 'Teufelshörner', 'Devil horns', 'Kauft, wenn alle weinen', 'Buys when others cry'),
  horned: hat(9, 78, 13, 26000, 'Hörnerhelm', 'Horned helmet', 'Plündert jeden Dip', 'Raids every dip'),
  wizard: hat(8, 78, 12, 30000, 'Zauberhut', 'Wizard hat', 'Magisches Internetgeld', 'Magic internet money'),
  rocket: hat(22, 66, 25, 33000, 'Mond-Rakete', 'Moon rocket', 'Startet immer morgen', 'Always launching tomorrow'),
  whale: hat(23, 76, 13, 36000, 'Wal-Mütze', 'Whale hat', 'Kleiner Fisch? Von wegen', 'Small fish? No way'),
  halo: hat(18, 52, -5, 40000, 'Heiligenschein', 'Halo', 'Hat noch nie verkauft', 'Never sold a single sat'),
  samurai: hat(12, 88, 33, 48000, 'Samurai-Helm', 'Samurai helmet', 'Hält mit Ehre', 'Holds with honour'),
  crown: hat(0, 62, 7, 69000, 'ATH-Krone', 'ATH crown', 'Für alle, die oben waren', 'For those who saw the top'),
  astro: hat(10, 108, 68, 90000, 'Astronautenhelm', 'Astronaut helmet', 'Nächster Halt: Mond', 'Next stop: moon'),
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
var SHEET = new Image(), ready = false, waiting = [];
SHEET.onload = function () { ready = true; waiting.splice(0).forEach(function (f) { f(); }); dispatchEvent(new Event('hamstr-look')); };
SHEET.src = '/games/items/hats.webp?v=1';
function sheet(g, t, cx, cy, w) { var k = w / SIZE[t.cell][0] * CELL; if (ready) g.drawImage(SHEET, t.cell % 6 * CELL, Math.floor(t.cell / 6) * CELL, CELL, CELL, cx - k / 2, cy - k / 2, k, k); }
function item(g, id, at, a, x, y, s) { g.save(); g.translate(x + at[0] * s, y + at[1] * s); if (a.r) g.rotate(a.r); g.scale(s / 100, s / 100); var t = ITEMS[id]; if (t.cell !== undefined) { if (a.side && t.b > 25) { g.translate(5, 0); g.scale(.74, 1); } sheet(g, t, 0, t.b - t.h / 2, t.w); } else DRAW[id](g, a); g.restore(); }
// how far a hat reaches above the picture, as part of its width
function top(l, pose) { var t = l && l.head && ITEMS[l.head], a = A[pose || 'stand']; return t ? Math.max(0, (t.h - t.b) / 100 - a.h[1] + .02) : 0; }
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
  var k = key(l, pose); if (done[k] || wait[k]) return; wait[k] = 1; if (l.head && !ready) { waiting.push(function () { delete wait[k]; paint(l, pose); }); return; } var im = new Image();
  im.onload = function () { var c = document.createElement('canvas'), S = 220, z = 1 / Math.max(1 + top(l, pose), l.head ? 1.06 : 1), w = S * z, x = (S - w) / 2, y = S - w; c.width = c.height = S; var g = c.getContext('2d'); g.drawImage(im, x, y, w, w); wear(g, l, pose, x, y, w);
    done[k] = c.toDataURL(); document.querySelectorAll('img[data-look="' + k + '"]').forEach(function (e) { e.src = done[k]; }); };
  im.onerror = function () { delete wait[k]; }; im.src = plain(l, pose);
}
function dressed(l) { return l.head || l.face || l.neck; }
function attr(l, pose) { l = clean(l); if (!dressed(l)) return 'src="' + plain(l, pose) + '"'; var k = key(l, pose); paint(l, pose); return 'src="' + (done[k] || plain(l, pose)) + '" data-look="' + k + '"'; }
function put(img, l, pose) { l = clean(l); if (!dressed(l)) { img.removeAttribute('data-look'); img.src = plain(l, pose); return; } var k = key(l, pose); img.dataset.look = k; paint(l, pose); img.src = done[k] || plain(l, pose); }
function icon(id) {
  var c = document.createElement('canvas'), g; c.width = c.height = 144; g = c.getContext('2d'); var it = ITEMS[id];
  if (it.col) { g.translate(-10, 72); trail(g, id, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [i * 20, Math.sin(i * .8) * 14]; }), 52); return c.toDataURL(); }
  g.translate(72, 72); if (it.cell !== undefined) { sheet(g, it, 0, 0, 132 * Math.min(1, SIZE[it.cell][0] / SIZE[it.cell][1])); return c.toDataURL(); }
  var z = { shades: 1.9, laser: 1.7, bowtie: 2.7, chain: 2.5 }[id], dy = { chain: -5, shades: -1 }[id] || 0;
  g.scale(z, z); g.translate(0, dy); DRAW[id](g, {}); return c.toDataURL();
}
// who plays which hamster: wishes first (in seat order), nobody twice, everyone else gets what is left
function cast(seats) {
  var used = {}, out = {};
  seats.forEach(function (s) { if (s.look) { var c = clean(s.look).c; if (!used[c]) { used[c] = 1; out[s.i] = c; } } });
  seats.forEach(function (s) { if (!out[s.i]) { var d = CHARS[s.i]; if (used[d]) d = CHARS.filter(function (c) { return !used[c]; })[0]; used[d] = 1; out[s.i] = d; } });
  return out;
}
window.HLook = {
  get ready() { return ready; }, top: top,
  ITEMS: ITEMS, SLOTS: SLOTS, CHARS: CHARS, clean: clean, mine: mine, owned: owned, wear: wear, trail: trail, attr: attr, put: put, icon: icon, cast: cast,
  save: function (l) { set(LOOK, clean(l)); changed(); },
  // pays with play sats; false = not enough, already owned or storage is full
  buy: function (id) { var w = get(SATS), o = owned(); if (!has(id) || !w || o.indexOf(id) >= 0 || w.bal < ITEMS[id].price) return false;
    if (!set(OWN, o.concat(id))) return false; w.bal -= ITEMS[id].price; if (!set(SATS, w)) { set(OWN, o); return false; } changed(); return true; }
};
})();
