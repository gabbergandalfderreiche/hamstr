// The player's look, shared by all Hamstr games: which hamster, what it wears, and what is owned.
//   localStorage['hamstr-look'] = {c, head, face, neck, back, trail, pet, win}      localStorage['hamstr-own'] = [item ids]
// Looks only, nothing here changes how a game plays. purse.js keeps both in step between devices.
(function () {
'use strict';
// the logo in every game is the way back to all games, and looks like a button
(function () { var st = document.createElement('style'); st.textContent = 'header .brand.home{gap:7px;background:var(--card,#fffdf9);border:2px solid #f7931a;border-radius:999px;padding:3px 15px 3px 5px;color:var(--ink,#2a1e14);box-shadow:0 3px 0 #c9650a;transition:transform .12s,box-shadow .12s;flex:none}' +
  'header .brand.home i{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#f7931a;color:#fff;font:900 17px/1 system-ui,sans-serif;transition:transform .15s}header .brand.home img{width:34px;height:34px;margin:0}' +
  'header .brand.home div{display:flex;flex-direction:column;gap:2px;line-height:1}header .brand.home b{font-size:16px}header .brand.home em{font:800 12px/1.05 var(--f-round,system-ui);color:#b85a00;white-space:nowrap}:root[data-theme="dark"] header .brand.home em{color:#ffb45c}' +
  'header .brand.home:hover{transform:translateY(-1px);box-shadow:0 4px 0 #c9650a}header .brand.home:hover i{transform:translateX(-2px)}header .brand.home:active{transform:translateY(2px);box-shadow:0 1px 0 #c9650a}header .brand.home:focus-visible{outline:3px solid #4aa8ff;outline-offset:2px}' +
  '@media (max-width:560px){header .brand.home{gap:5px;padding:2px 9px 2px 3px}header .brand.home i{width:24px;height:24px;font-size:15px}header .brand.home img{width:28px;height:28px}}@media (max-width:430px){header .brand.home em{white-space:normal;width:min-content;font-size:11.5px}header .brand.home b{display:none}}@media (max-width:374px){header .brand.home img{display:none}}' +
  '@media (max-height:560px){header .brand.home{padding-block:1px}header .brand.home i{width:22px;height:22px}header .brand.home img{width:26px;height:26px}header .brand.home b{font-size:14px}header .brand.home em{font-size:11px}}'; document.head.append(st); })();
var LOOK = 'hamstr-look', OWN = 'hamstr-own', SATS = 'hamstr-sats', SLOTS = ['head', 'face', 'neck', 'back', 'trail', 'pet', 'win'], CHARS = ['hamstr', 'sora', 'kuro', 'yuki', 'gold', 'diamond', 'lava', 'galaxy', 'robot', 'zombie', 'dragon', 'cyber'];   // same order as the rows of hamsters12.webp
// painted sheets (6 x 4 cells of 176 px) and the size of each picture inside its cell; a sheet is loaded when it is needed for the first time
var CELL = 176, SIZES = { hats: [[172,131],[172,131],[172,135],[172,158],[172,119],[172,128],[172,103],[172,106],[172,144],[172,115],[172,139],[172,98],[172,135],[172,99],[172,115],[154,172],[172,132],[172,122],[172,73],[172,119],[172,97],[172,128],[172,159],[172,117]],
  wear: [[172,72],[172,54],[172,82],[172,82],[172,79],[172,102],[172,79],[172,105],[172,66],[135,172],[172,128],[172,130],[170,172],[172,158],[172,97],[91,172],[172,135],[172,145],[172,119],[172,129],[172,113],[172,144],[172,145],[172,144]],
  fun: [[172,159],[164,172],[163,172],[160,172],[151,172],[170,172],[172,153],[172,161],[172,126],[172,153],[158,172],[172,140],[172,159],[172,157],[172,157],[172,158],[172,159],[172,158],[172,170],[162,172],[172,170],[172,156],[155,172],[155,172]] };
function hat(cell, w, b, price, de, en, tde, ten) { return { slot: 'head', sh: 'hats', cell: cell, w: w, b: b, h: w * SIZES.hats[cell][1] / SIZES.hats[cell][0], price: price, name: [de, en], text: [tde, ten] }; }
// worn: w = width, dx/dy = middle of the picture from the anchor (eyes, neck, back), all in % of the hamster; more = {fy: squeeze}
function put1(slot, cell, w, dx, dy, price, de, en, tde, ten, more) { var o = { slot: slot, sh: 'wear', cell: cell, w: w, dx: dx, dy: dy, price: price, name: [de, en], text: [tde, ten] }; for (var k in more) o[k] = more[k]; return o; }
function fun(slot, cell, price, de, en, tde, ten, more) { var o = { slot: slot, sh: 'fun', cell: cell, price: price, name: [de, en], text: [tde, ten] }; for (var k in more) o[k] = more[k]; return o; }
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
  moustache: put1('face', 8, 46, 0, 15, 6500, 'Schnurrbart', 'Moustache', 'Sieht sofort seriös aus', 'Instantly trustworthy'),
  shades: put1('face', 0, 64, 0, 0, 8000, 'Coole Brille', 'Cool shades', 'Verluste? Welche Verluste?', 'Losses? What losses?'),
  round: put1('face', 2, 66, 0, 0, 9000, 'Runde Brille', 'Round glasses', 'Sieht alles in Orange', 'Sees everything in orange'),
  patch: put1('face', 7, 60, 8, -3, 10000, 'Augenklappe', 'Eye patch', 'Ein Auge immer am Chart', 'One eye on the chart'),
  hearts: put1('face', 3, 64, 0, 1, 11000, 'Herzbrille', 'Heart glasses', 'Verliebt in den Dip', 'In love with the dip'),
  ninja: put1('face', 11, 62, 0, 28, 12000, 'Ninja-Tuch', 'Ninja cloth', 'Kauft leise nach', 'Stacks in silence'),
  pixel: put1('face', 1, 66, 0, 1, 15000, 'Pixelbrille', 'Pixel shades', 'Kommt mit dem Kurs runter', 'Drops in with the price'),
  monocle: put1('face', 9, 33, 17, 7, 20000, 'Monokel', 'Monocle', 'Liest das Kleingedruckte', 'Reads the fine print'),
  visor: put1('face', 4, 66, 0, 1, 25000, 'Cyber-Visier', 'Cyber visor', 'Zeigt die Zukunft, ungefähr', 'Shows the future, roughly'),
  ski: put1('face', 5, 72, 0, 0, 28000, 'Skibrille', 'Ski goggles', 'Abfahrt mit Stil', 'Downhill in style'),
  fox: put1('face', 10, 78, 0, -8, 45000, 'Fuchsmaske', 'Fox mask', 'Schlauer als der Markt', 'Smarter than the market'),
  diamond: put1('face', 6, 64, 0, 3, 60000, 'Diamantbrille', 'Diamond glasses', 'Passend zu den Pfoten', 'Matches the paws'),
  laser: { slot: 'face', price: 50000, name: ['Laseraugen', 'Laser eyes'], text: ['Bis zum nächsten Hoch', 'Until the next high'] },
  bowtie: put1('neck', 14, 38, 0, 2, 7000, 'Fliege', 'Bow tie', 'Fein gemacht für den Dip', 'Dressed up for the dip'),
  tie: put1('neck', 15, 19, 0, 15, 8500, 'Krawatte', 'Tie', 'Für das Meeting mit der Bank', 'For the meeting with the bank'),
  bell: put1('neck', 16, 42, 0, 4, 9000, 'Glöckchen', 'Bell collar', 'Man hört dich kommen', 'They hear you coming', { fy: .85 }),
  scarf: put1('neck', 13, 58, 0, 13, 11000, 'Schal', 'Scarf', 'Gestrickt im Bärenmarkt', 'Knitted in a bear market', { fy: .84 }),
  lei: put1('neck', 17, 64, 0, 3, 14000, 'Blumenkette', 'Flower garland', 'Gewinne am Strand', 'Profits on the beach', { fy: .5 }),
  chain: put1('neck', 12, 48, 0, 11, 21000, 'Goldkette', 'Gold chain', 'Schwer wie dein Stack', 'Heavy as your stack'),
  backpack: put1('back', 22, 116, 0, 2, 17000, 'Rucksack', 'Backpack', 'Alles auf dem eigenen Rücken', 'Carries its own keys'),
  cape: put1('back', 18, 126, 0, 8, 22000, 'Umhang', 'Cape', 'Rettet nur das eigene Depot', 'Saves its own bag only', { sx: -20 }),
  bat: put1('back', 20, 146, 0, -10, 32000, 'Fledermausflügel', 'Bat wings', 'Handelt nur nachts', 'Trades at night only'),
  angel: put1('back', 19, 144, 0, -4, 42000, 'Engelsflügel', 'Angel wings', 'Hat noch nie geshortet', 'Never went short'),
  jetpack: put1('back', 21, 126, 0, 4, 55000, 'Jetpack', 'Jetpack', 'Mond im Direktflug', 'Non-stop to the moon'),
  royal: put1('back', 23, 132, 0, 4, 80000, 'Königsmantel', 'Royal cloak', 'Adel verpflichtet zum Halten', 'Nobility holds', { sx: -18 }),
  gold: { slot: 'trail', price: 10000, name: ['Goldspur', 'Gold trail'], text: ['Glänzt bei jedem Schritt', 'Shines with every step'], col: ['#fff0b0', '#ffc53a', '#f7931a'] },
  frost: { slot: 'trail', price: 10000, name: ['Frostspur', 'Frost trail'], text: ['Kalt wie 2018', 'Cold as 2018'], col: ['#ffffff', '#c8f4ff', '#7fdcff'] },
  rainbow: { slot: 'trail', price: 30000, name: ['Regenbogen', 'Rainbow'], text: ['Hopium zum Anschauen', 'Hopium you can see'], col: ['#ff5a6e', '#ffb42e', '#ffe95e', '#35e08c', '#5fdcff', '#a56bff'] },
  // trails made of pieces: row and number of pieces in items/bits.webp (5 x 6 cells of 72 px)
  snow: { slot: 'trail', price: 14000, name: ['Schneespur', 'Snow trail'], text: ['Der Krypto-Winter kommt mit', 'Brings the crypto winter'], bits: [2, 3] },
  petals: { slot: 'trail', price: 16000, name: ['Blütenspur', 'Petal trail'], text: ['Frühling auf Schritt und Tritt', 'Spring at every step'], bits: [3, 4] },
  coins: { slot: 'trail', price: 20000, name: ['Münzspur', 'Coin trail'], text: ['Nicht aufheben, nur Deko', 'Just for show, hands off'], bits: [0, 3] },
  fire: { slot: 'trail', price: 25000, name: ['Feuerspur', 'Fire trail'], text: ['Der Kurs brennt', 'The chart is on fire'], bits: [1, 3] },
  bolts: { slot: 'trail', price: 28000, name: ['Blitzspur', 'Lightning trail'], text: ['Schnell wie Lightning', 'Fast as Lightning'], bits: [4, 3] },
  stars: { slot: 'trail', price: 35000, name: ['Sternenspur', 'Star trail'], text: ['Fünf Sterne, keine Bewertung', 'Five stars, no reviews'], bits: [5, 5] },
  // pets walk behind you, fly = floats above the ground
  chick: fun('pet', 9, 40000, 'Küken', 'Chick', 'Frisch im Markt', 'New to the market'),
  ghost: fun('pet', 11, 45000, 'Geist', 'Ghost', 'Der Geist alter Hochs', 'The ghost of old highs', { fly: 1 }),
  bear: fun('pet', 7, 55000, 'Bärchen', 'Little bear', 'Schlecht gelaunt seit 2022', 'Grumpy since 2022'),
  bull: fun('pet', 6, 60000, 'Bulle', 'Little bull', 'Läuft nur bergauf', 'Only walks uphill'),
  whaly: fun('pet', 8, 75000, 'Baby-Wal', 'Baby whale', 'Bewegt noch keine Märkte', 'Does not move markets yet', { fly: 1 }),
  robot: fun('pet', 10, 95000, 'Trading-Bot', 'Trading bot', 'Handelt nicht, schaut nur', 'Does not trade, just looks', { fly: 1 }),
  // emotes: everything you own is in the emote menu during a match
  'e-lol': fun('emote', 12, 0, 'Lachen', 'Laugh', 'Gratis für alle', 'Free for everyone'),
  'e-flag': fun('emote', 17, 0, 'Weiße Fahne', 'White flag', 'Gratis für alle', 'Free for everyone'),
  'e-cry': fun('emote', 14, 3000, 'Heulen', 'Cry', 'Wenn die Bombe sitzt', 'When the bomb hits'),
  'e-rage': fun('emote', 13, 3500, 'Wut', 'Rage', 'Revanche. Sofort.', 'Rematch. Now.'),
  'e-moon': fun('emote', 15, 6000, 'Rakete', 'Rocket', 'Ab jetzt nur noch hoch', 'Only up from here'),
  'e-gem': fun('emote', 16, 9000, 'Diamant', 'Diamond', 'Hier wird nicht verkauft', 'Not selling'),
  // shown behind you when you win
  confetti: fun('win', 19, 15000, 'Konfetti', 'Confetti', 'Der Klassiker', 'The classic'),
  fountain: fun('win', 18, 20000, 'Münzregen', 'Coin fountain', 'Zahltag', 'Payday'),
  firework: fun('win', 20, 30000, 'Feuerwerk', 'Firework', 'Silvester mitten im Jahr', 'New Year in July'),
  candle: fun('win', 23, 36000, 'Grüne Kerze', 'Green candle', 'Bricht durch den Boden', 'Breaks through the floor'),
  beam: fun('win', 22, 45000, 'Lichtstrahl', 'Light beam', 'Fertig zum Abheben', 'Ready for lift-off'),
  trophy: fun('win', 21, 60000, 'Pokal', 'Trophy', 'Größer als du', 'Bigger than you')
};
// hamsters: the first one is free, the others are bought once (item id 'c-' + hamster)
[['sora', 25000, 'Sora'], ['kuro', 40000, 'Kuro'], ['yuki', 60000, 'Yuki'], ['zombie', 90000, 'Rekto'], ['lava', 120000, 'Magma'], ['robot', 140000, 'Chip'], ['galaxy', 160000, 'Nova'], ['cyber', 185000, 'Byte'], ['gold', 210000, 'Goldie'], ['dragon', 250000, 'Drako'], ['diamond', 300000, 'Karat']].forEach(function (c) { var n = c[2]; ITEMS['c-' + c[0]] = { slot: 'c', c: c[0], price: c[1], name: [n, n], text: ['', ''] }; });
function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function has(id) { return Object.prototype.hasOwnProperty.call(ITEMS, id); }
// only known hamsters and items, each in its own slot (also for looks that come from other players)
function clean(l) { var o = { c: l && CHARS.indexOf(l.c) >= 0 ? l.c : 'hamstr' }; if (l) SLOTS.forEach(function (s) { if (typeof l[s] === 'string' && has(l[s]) && ITEMS[l[s]].slot === s) o[s] = l[s]; }); return o; }
var FREE = ['e-lol', 'e-flag'];
// the hamster somebody already plays with stays theirs, it was free when they picked it
function kept(o) { var l = get(LOOK), id = 'c-' + (l && l.c); return has(id) && o.indexOf(id) < 0 ? o.concat(id) : o; }
function owned() { var o = get(OWN); return FREE.concat(kept(Array.isArray(o) ? o.filter(function (x) { return has(x) && FREE.indexOf(x) < 0; }) : [])); }
function mine() { var l = clean(get(LOOK)), o = owned(); SLOTS.forEach(function (s) { if (l[s] && o.indexOf(l[s]) < 0) delete l[s]; }); return l; }
function changed() { dispatchEvent(new Event('hamstr-look')); if (window.HamstrPurse) window.HamstrPurse.sync(); }

// ---- anchors as part of the square picture: top of the head, middle of the eyes, neck, each [x, y], r = tilt
var A = {
  stand: { h: [.51, .13], e: [.505, .37], n: [.51, .665], b: [.51, .60], r: 0 }, front: { h: [.51, .13], e: [.475, .37], n: [.5, .665], b: [.5, .60], r: -.03 }, back: { h: [.5, .13], b: [.5, .62], r: 0, rear: 1 },
  side: { h: [.605, .145], e: [.79, .36], n: [.69, .67], b: [.42, .50], r: .22, side: 1 }, ko: { h: [.49, .20], e: [.475, .475], n: [.49, .73], b: [.49, .68], r: 0 }, cheer: { h: [.485, .09], e: [.51, .315], n: [.5, .62], b: [.5, .56], r: -.04 },
  guest: { h: [.5, .06], e: [.5, .357], r: 0 },      // guests of Rekt Burger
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
  laser: function (g, a) {
    (a.side ? [0] : [-15, 15]).forEach(function (x) {
      var b = a.side ? 40 : 24, q = g.createRadialGradient(x, 0, 1, x, 0, 17); q.addColorStop(0, 'rgba(255,70,60,.95)'); q.addColorStop(1, 'rgba(255,30,30,0)'); g.fillStyle = q; ell(g, x, 0, 17, 17); g.fill();
      g.fillStyle = 'rgba(255,60,50,.9)'; P(g, a.side ? [[x, -4], [x + b, -1], [x + b, 1], [x, 4]] : [[x - b, 0], [x, -4], [x + b, 0], [x, 4]]); g.fill();
      ell(g, x, 0, 5.5, 5.5); g.fillStyle = '#ff3b30'; g.fill(); ell(g, x, 0, 2.8, 2.8); g.fillStyle = '#fff'; g.fill(); });
  }
};
var SH = { hats: 1, wear: 1, fun: 1, bits: 1 }, loaded = 0, waiting = [];
function load(n) {
  var s = SH[n]; if (s !== 1) return s.ok ? s : null;
  s = SH[n] = new Image(); s.onload = function () { s.ok = true; loaded++; waiting.splice(0).forEach(function (f) { f(); }); dispatchEvent(new Event('hamstr-look')); }; s.src = '/games/items/' + n + '.webp?v=1'; return null;
}
function sheetOf(id) { return ITEMS[id].bits ? 'bits' : ITEMS[id].sh; }
function loadedAll(ids) { var ok = true; ids.forEach(function (id) { var n = id && sheetOf(id); if (n && !load(n)) ok = false; }); return ok; }
// one cell of a sheet, w = width of the picture itself; half = left half only
function cellAt(g, t, cx, cy, w, half) { var im = load(t.sh), k = w / SIZES[t.sh][t.cell][0] * CELL; if (im) g.drawImage(im, t.cell % 6 * CELL, Math.floor(t.cell / 6) * CELL, half ? CELL / 2 : CELL, CELL, cx - k / 2, cy - k / 2, half ? k / 2 : k, k); }
function item(g, id, at, a, x, y, s, max) {
  var t = ITEMS[id]; g.save(); g.translate(x + at[0] * s, y + at[1] * s); if (a.r) g.rotate(a.r); g.scale(s / 100, s / 100);
  if (t.cell === undefined) DRAW[id](g, a);
  else if (t.slot === 'head') { if (a.side && t.b > 25) { g.translate(5, 0); g.scale(.74, 1); } cellAt(g, t, 0, t.b - t.h / 2, t.w); }
  else if (t.slot === 'back') { var w = Math.min(t.w, max || 999); if (a.side) cellAt(g, t, w * .16 + (t.sx || 0), t.dy, w, true); else cellAt(g, t, 0, t.dy, a.rear ? Math.min(w, 134) * .84 : w); }
  else { if (a.side) { g.translate(t.slot === 'face' ? -7 : -3, 0); g.scale(t.slot === 'face' ? .62 : .74, 1); } if (t.fy) g.scale(1, t.fy); cellAt(g, t, a.side && t.slot === 'face' ? t.dx * .6 : t.dx, t.dy / (t.fy || 1), t.w); }
  g.restore();
}
// how far a hat reaches above the picture, as part of its width
function top(l, pose) { var t = l && l.head && ITEMS[l.head], a = A[pose || 'stand']; return t ? Math.max(0, (t.h - t.b) / 100 - a.h[1] + .02) : 0; }
// puts everything the look wears onto a hamster picture drawn at x, y with width s
function wear(g, l, pose, x, y, s, noHat) {
  var a = A[pose]; if (!l || !a) return;
  if (l.back && a.rear) item(g, l.back, a.b, a, x, y, s);
  if (l.neck && a.n) item(g, l.neck, a.n, a, x, y, s); if (l.face && a.e) item(g, l.face, a.e, a, x, y, s); if (l.head && !noHat) item(g, l.head, a.h, a, x, y, s);
}
// what sits behind the hamster, call it before drawing the hamster picture
function behind(g, l, pose, x, y, s, max) { var a = A[pose]; if (l && l.back && a && a.b && !a.rear) item(g, l.back, a.b, a, x, y, s, max); }
// pet with its feet at x, y; dir = where it looks, t = seconds
function pet(g, id, x, y, s, dir, t, still) {
  if (!id || !has(id) || ITEMS[id].slot !== 'pet') return; var p = ITEMS[id], z = SIZES.fun[p.cell], up = p.fly ? s * .28 + Math.sin(t * 2.6) * s * .07 : still ? 0 : Math.abs(Math.sin(t * 9)) * s * .13;
  g.save(); g.fillStyle = 'rgba(40,18,8,.2)'; ell(g, x, y, s * .3, s * .08); g.fill(); g.translate(x, y - up); g.scale(dir < 0 ? -1 : 1, 1); cellAt(g, p, 0, -s * z[1] / z[0] / 2, s); g.restore();
}
// pulls a pet behind its owner like on a leash; o keeps the position between frames
function leash(o, x, y, gap) {
  var p = o.pet0; if (!p || Math.hypot(p.x - x, p.y - y) > gap * 5) p = o.pet0 = { x: x - gap, y: y, d: 1 };
  var dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); p.go = d > gap + .5; if (p.go) { p.x += dx * (d - gap) / d; p.y += dy * (d - gap) / d; } if (Math.abs(dx) > gap * .3) p.d = dx < 0 ? -1 : 1; return p;
}
// speech bubble, x, y = tip of the tail, age in seconds; false = over
var EMO_T = 2.4;
function emote(g, id, x, y, s, age) {
  if (age > EMO_T || !has(id) || ITEMS[id].slot !== 'emote') return false; var k = age < .22 ? 1.15 * Math.sin(age / .22 * 1.75) : 1; k = Math.max(.01, k) * (age > EMO_T - .2 ? (EMO_T - age) / .2 : 1);
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(Math.sin(age * 7) * .05); cellAt(g, ITEMS[id], s * .4, -s * .44, s); g.restore(); return true;
}
// victory effect behind the winner, x, y = feet, s = size of the hamster, age in seconds
function win(g, id, x, y, s, age) {
  if (!id || !has(id) || ITEMS[id].slot !== 'win') return; var t = ITEMS[id], z = SIZES.fun[t.cell], k = Math.min(1, age / .35), w = s * 2.05; k = k < 1 ? 1.25 * Math.sin(k * 2.21) : 1 + Math.sin(age * 5) * .035;
  g.save(); g.translate(x, y + s * .06); g.scale(k, k); if (id === 'firework') { g.translate(0, -w * .5); g.rotate(age * .25); g.translate(0, w * .5); } cellAt(g, t, 0, -w * z[1] / z[0] / 2, w); g.restore();
}
// trail of pieces: they hang on the path behind the player, smaller and paler towards the end
function pieces(g, b, pts, w) {
  var im = load('bits'), i = pts.length - 1, d = w * .55, k = 0, S = 72, now = performance.now() / 1000; if (!im) return;
  var x = pts[i][0], y = pts[i][1]; g.save();
  while (i > 0 && k < 9) {
    var dx = pts[i - 1][0] - x, dy = pts[i - 1][1] - y, L = Math.hypot(dx, dy); if (L < d) { d -= L; i--; x = pts[i][0]; y = pts[i][1]; continue; }
    x += dx / L * d; y += dy / L * d; d = w * .62; var f = 1 - k / 9, q = w * (.45 + .45 * f);
    g.globalAlpha = Math.min(1, f * 1.5); g.save(); g.translate(x - dy / L * w * .2 * (k % 2 ? 1 : -1), y + Math.abs(dx / L) * w * .2 * (k % 2 ? 1 : -1)); g.rotate(b[0] === 1 || b[0] === 4 ? Math.sin(now * 6 + k) * .2 : Math.sin(now * 2 + k * 1.7) * .7); g.drawImage(im, k % b[1] * S, b[0] * S, S, S, -q / 2, -q / 2, q, q); g.restore(); k++;
  }
  g.restore();
}
// ribbon behind a moving player; pts = [[x, y], ...] from old to new
function trail(g, id, pts, w) {
  if (!id || !has(id) || pts.length < 2) return; if (ITEMS[id].bits) { pieces(g, ITEMS[id].bits, pts, w); return; } if (!ITEMS[id].col) return;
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
function key(l, pose, party) { return [l.c, l.head || '', l.face || '', l.neck || '', l.back || '', pose].concat(party ? ['p', l.pet || '', l.win || ''] : []).join('.'); }
function plain(l, pose) { return DIR + l.c + '-' + pose + '.webp'; }
// party = result picture: with the pet and the victory effect
function paint(l, pose, party) {
  var k = key(l, pose, party); if (done[k] || wait[k]) return; wait[k] = 1;
  if (!loadedAll([l.head, l.face, l.neck, l.back].concat(party ? [l.pet, l.win] : []))) { waiting.push(function () { delete wait[k]; paint(l, pose, party); }); return; } var im = new Image();
  im.onload = function () { var c = document.createElement('canvas'), S = party ? 300 : 220, z = 1 / Math.max(1 + top(l, pose), l.head ? 1.06 : 1, l.back ? 1.2 : 1, party ? (l.win ? 1.7 : l.pet ? 1.35 : 1) : 1), w = S * z, x = (S - w) / 2, y = S - w; c.width = c.height = S; var g = c.getContext('2d');
    if (party) { if (l.win) win(g, l.win, S / 2, S * .97, w * .8, 9.42); }
    behind(g, l, pose, x, y, w, 120); g.drawImage(im, x, y, w, w); wear(g, l, pose, x, y, w); if (party && l.pet) pet(g, l.pet, l.win || l.back ? S * .17 : x + w * .02 + S * .02, S * .97, S * .27, 1, 0, true);
    done[k] = c.toDataURL(); document.querySelectorAll('img[data-look="' + k + '"]').forEach(function (e) { e.src = done[k]; }); };
  im.onerror = function () { delete wait[k]; }; im.src = plain(l, pose);
}
function dressed(l, party) { return l.head || l.face || l.neck || l.back || party && (l.pet || l.win); }
function attr(l, pose) { l = clean(l); if (!dressed(l)) return 'src="' + plain(l, pose) + '"'; var k = key(l, pose); paint(l, pose); return 'src="' + (done[k] || plain(l, pose)) + '" data-look="' + k + '"'; }
function put(img, l, pose, party) { l = clean(l); if (!dressed(l, party)) { img.removeAttribute('data-look'); img.src = plain(l, pose); return; } var k = key(l, pose, party); img.dataset.look = k; paint(l, pose, party); img.src = done[k] || plain(l, pose); }
function icon(id) {
  var c = document.createElement('canvas'), g; c.width = c.height = 144; g = c.getContext('2d'); var it = ITEMS[id];
  if (it.col || it.bits) { g.translate(-10, 72); trail(g, id, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [i * 20, Math.sin(i * .8) * (it.bits ? 24 : 14)]; }), 52); return c.toDataURL(); }
  g.translate(72, 72); if (it.cell !== undefined) { var z = SIZES[it.sh][it.cell]; cellAt(g, it, 0, 0, 132 * Math.min(1, z[0] / z[1])); return c.toDataURL(); }
  g.scale(1.7, 1.7); DRAW[id](g, {}); return c.toDataURL();
}
// emote menu for a match: a button in the top bar, key T, then a click or 1 to 6. active() = match is running, send(id) shows it
function emoteBar(send, active) {
  var nav = document.querySelector('.hnav'), b = document.createElement('button'), m = document.createElement('div'), last = 0, st = document.createElement('style');
  st.textContent = '#emoBtn[hidden],#emoBox[hidden]{display:none!important}#emoBox{box-sizing:border-box;max-width:calc(100vw - 12px);position:fixed;z-index:60;display:flex;gap:4px;padding:6px;border-radius:20px;background:var(--card,#fff);border:2px solid var(--line,#ecd9c2);box-shadow:0 10px 26px rgba(30,10,0,.28)}#emoBox button{flex:0 1 52px;min-width:0;width:52px;height:50px;padding:2px;border:0;border-radius:14px;background:none;cursor:pointer;touch-action:manipulation}#emoBox button:hover,#emoBox button:focus-visible{background:rgba(247,147,26,.22)}#emoBox img{width:100%;height:100%;object-fit:contain;display:block}@media (max-width:480px){.emo-on #theme{display:none!important}#emoBox button{flex-basis:48px;height:46px}}';
  document.head.append(st); b.id = 'emoBtn'; b.type = 'button'; b.className = 'pill icon'; b.textContent = '😄'; b.title = 'Emotes (T)'; b.setAttribute('aria-label', 'Emotes'); b.setAttribute('aria-expanded', 'false'); b.hidden = true; m.id = 'emoBox'; m.hidden = true; m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Emotes');
  nav.insertBefore(b, document.getElementById('pauseBtn')); document.body.append(m);
  function mineE() { return Object.keys(ITEMS).filter(function (i) { return ITEMS[i].slot === 'emote' && owned().indexOf(i) >= 0; }); }
  function close() { m.hidden = true; b.setAttribute('aria-expanded', 'false'); }
  function fill() { m.innerHTML = mineE().map(function (i) { return '<button type="button" data-e="' + i + '" aria-label="' + ITEMS[i].name[0] + '"><img src="' + icon(i) + '" alt=""></button>'; }).join(''); }
  function open() { load('fun'); fill(); m.hidden = false; b.setAttribute('aria-expanded', 'true'); var r = b.getBoundingClientRect(), w = m.offsetWidth; m.style.top = r.bottom + 6 + 'px'; m.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; }
  function pick(i) { close(); if (!i || !active() || performance.now() - last < 1000) return; last = performance.now(); send(i); }
  // no focus on the buttons: Space and the arrows belong to the game
  b.onpointerdown = m.onpointerdown = function (e) { e.preventDefault(); };
  b.onclick = function () { b.blur(); if (m.hidden) open(); else close(); };
  m.onclick = function (e) { var q = e.target.closest('[data-e]'); if (q) pick(q.dataset.e); };
  addEventListener('hamstr-look', function () { if (!m.hidden) fill(); });
  addEventListener('pointerdown', function (e) { if (!m.hidden && !m.contains(e.target) && !b.contains(e.target)) close(); }, true);
  addEventListener('keydown', function (e) {
    if (e.repeat || !active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyT') { if (m.hidden) open(); else close(); return; } if (m.hidden) return;
    if (/^Digit[1-9]$/.test(e.code)) { e.stopImmediatePropagation(); pick(mineE()[+e.code.slice(5) - 1]); } else if (e.code === 'Escape') { e.stopImmediatePropagation(); close(); }
  }, true);
  setInterval(function () { var on = !!active(); if (b.hidden === on) { b.hidden = !on; document.body.classList.toggle('emo-on', on); if (!on) close(); else load('fun'); } }, 250);
}
// who plays which hamster: wishes first (in seat order), nobody twice, everyone else gets what is left
function cast(seats) {
  var used = {}, out = {};
  seats.forEach(function (s) { if (s.look) { var c = clean(s.look).c; if (!used[c]) { used[c] = 1; out[s.i] = c; } } });
  seats.forEach(function (s) { if (!out[s.i]) { var d = CHARS[s.i]; if (used[d]) d = CHARS.filter(function (c) { return !used[c]; })[0]; used[d] = 1; out[s.i] = d; } });
  return out;
}
// calm backdrop colour (hue) that lets each hamster stand out
var HUE = { hamstr: 256, sora: 196, kuro: 338, yuki: 214, gold: 262, diamond: 286, lava: 216, galaxy: 334, robot: 262, zombie: 276, dragon: 268, cyber: 292 };
window.HLook = { hue: function (c) { return HUE[c] || 262; },
  get ready() { return loaded; }, loaded: function (id) { return loadedAll([id]); }, top: top, behind: behind, pet: pet, leash: leash, emote: emote, win: win, emoteBar: emoteBar,
  isEmote: function (id) { return typeof id === 'string' && has(id) && ITEMS[id].slot === 'emote'; },
  ITEMS: ITEMS, SLOTS: SLOTS, CHARS: CHARS, clean: clean, mine: mine, owned: owned, wear: wear, trail: trail, attr: attr, put: put, icon: icon, cast: cast,
  save: function (l) { var o = get(OWN) || [], k = kept(o); if (k !== o) set(OWN, k); set(LOOK, clean(l)); changed(); },
  // pays with play sats; false = not enough, already owned or storage is full
  buy: function (id) { var w = get(SATS), o = owned(); if (!has(id) || !w || o.indexOf(id) >= 0 || w.bal < ITEMS[id].price) return false;
    if (!set(OWN, o.concat(id))) return false; w.bal -= ITEMS[id].price; if (!set(SATS, w)) { set(OWN, o); return false; } changed(); if (window.HS) HS('buy', id); return true; }
};
})();
