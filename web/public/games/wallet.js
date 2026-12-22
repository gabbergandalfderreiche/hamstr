// Big sats display at the top right of the hub and the shop. Stands directly after the <header>, needs i18n.js.
// The header stays visible while scrolling; a tap shows how to get more sats. The number counts up or down when it changes.
(function () {
'use strict';
var head = document.querySelector('header'), css = document.createElement('style');
css.textContent =
  'header{position:sticky;top:0;z-index:20;padding:10px 0!important}' +
  // full width bar without making the page wider: a shadow, cut off above and below
  'header::before,header::after{content:"";position:absolute;left:0;right:0;bottom:0;z-index:-1;opacity:0;transition:opacity .2s;clip-path:inset(0 -100vmax);pointer-events:none}header::before{top:0;background:var(--cream);box-shadow:0 0 0 100vmax var(--cream)}header::after{height:2px;background:var(--line);box-shadow:0 0 0 100vmax var(--line)}header.down::before,header.down::after{opacity:1}' +
  '.hnav{align-items:center} .hw{position:relative;margin-left:6px}' +
  '.hw>button{display:flex;align-items:center;gap:10px;height:56px;padding:0 9px 0 6px;border:2.5px solid var(--orange);border-radius:999px;background:var(--card);color:var(--ink);font:900 26px/1 var(--f-round);font-variant-numeric:tabular-nums;cursor:pointer;box-shadow:0 4px 0 var(--orange-d);transition:transform .1s,box-shadow .1s;white-space:nowrap}' +
  '.hw>button:hover{filter:brightness(1.04)} .hw>button:active{transform:translateY(3px);box-shadow:0 1px 0 var(--orange-d)} .hw>button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}' +
  '.hw .co{width:42px;height:42px;flex:none;border-radius:50%;display:grid;place-items:center;font:900 24px/1 var(--f-round);color:#fff;background:radial-gradient(circle at 35% 30%,#ffe2a6,#f7931a 58%,#c9650a);box-shadow:inset 0 0 0 3px rgba(255,235,190,.55)}' +
  '.hw small{font:800 14px/1 var(--f-round);color:var(--muted);margin-left:-3px} .hw .pl{width:30px;height:30px;flex:none;border-radius:50%;display:grid;place-items:center;font:900 22px/1 var(--f-round);color:#fff;background:linear-gradient(#22b573,#0f8a52);box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}' +
  '.hw.up>button{animation:hwUp .5s cubic-bezier(.2,1.6,.4,1)} .hw.no>button{animation:hwNo .45s;border-color:#e0453a} @keyframes hwUp{40%{transform:scale(1.12)}} @keyframes hwNo{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}' +
  '.hwp{position:absolute;right:0;top:calc(100% + 12px);width:min(330px,calc(100vw - 24px));background:var(--card);color:var(--ink);border:2px solid var(--orange);border-radius:22px;padding:16px;box-shadow:0 18px 50px rgba(20,8,40,.35)} .hwp[hidden]{display:none}' +
  '.hwp b.t{display:block;font:900 18px/1.2 var(--f-round);margin-bottom:10px} .hwp p{display:grid;grid-template-columns:34px 1fr;gap:4px 8px;margin:0 0 10px;font:500 13.5px/1.4 var(--f-body);color:var(--muted)} .hwp p i{font-style:normal;font-size:24px;line-height:1.2;grid-row:span 2} .hwp p b{color:var(--ink);font:800 14.5px/1.25 var(--f-round)}' +
  '.hwp .go{display:block;text-align:center;text-decoration:none;font:900 16px var(--f-round);color:#fff;background:linear-gradient(#ffa63d,#f07f00);border-radius:14px;padding:12px;box-shadow:0 4px 0 var(--orange-d);text-shadow:0 1px 2px rgba(110,50,0,.5);margin:4px 0 12px} .hwp .k{display:block;text-align:center;color:var(--muted);font:600 13px var(--f-body)}' +
  '@media (max-width:700px){header{padding:8px 0!important}.hw{margin-left:2px}.hw>button{height:46px;gap:7px;font-size:20px;padding:0 6px 0 5px}.hw .co{width:34px;height:34px;font-size:19px}.hw small{display:none}.hw .pl{width:24px;height:24px;font-size:18px}.lang button[aria-pressed="true"]{display:none}}' +
  '@media (max-width:400px){.hnav{gap:5px!important}.hw.long .pl{display:none}header{gap:6px!important}.hw{margin-left:0}.hw.long>button{padding-right:10px;font-size:16px}.hw>button{font-size:18px;gap:5px}.hw .co{width:30px;height:30px;font-size:17px}} @media (max-height:480px){header{padding-block:4px!important}.hw>button{height:42px;font-size:19px}.hw .co{width:32px;height:32px;font-size:18px}}' +
  '@media (prefers-reduced-motion:reduce){.hw>button{animation:none!important}}';
document.head.appendChild(css);
var box = document.createElement('div'), shown = null, goal = 0, timer = 0;
box.className = 'hw'; box.innerHTML = '<button type="button" aria-expanded="false"><span class="co" aria-hidden="true">₿</span><span class="n"></span><small>Sats</small><span class="pl" aria-hidden="true">+</span></button><div class="hwp" hidden></div>';
(head.querySelector('.hnav') || head).appendChild(box);
var btn = box.firstChild, pop = box.lastChild, num = btn.querySelector('.n');
function read() { try { var w = JSON.parse(localStorage.getItem('hamstr-sats')); return w && w.bal >= 0 ? w.bal : 500; } catch (e) { return 500; } }
function put(n) { shown = n; box.classList.toggle('long', n >= 1e6); num.textContent = HL.num(n); }
function kick(c) { box.classList.remove('up', 'no'); void box.offsetWidth; box.classList.add(c); }
function show() {
  var n = read(); btn.setAttribute('aria-label', HL.t('Deine Sats: ', 'Your sats: ') + HL.num(n) + HL.t('. Mehr Sats bekommen', '. Get more sats'));
  if (shown === null || document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches) { clearInterval(timer); timer = 0; goal = n; put(n); return; }
  if (n === goal) { if (!timer) put(n); return; }
  var from = shown, t0 = Date.now(); if (n > from) kick('up'); goal = n; clearInterval(timer);
  timer = setInterval(function () { var k = Math.min(1, (Date.now() - t0) / 700); put(Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3)))); if (k === 1) { clearInterval(timer); timer = 0; } }, 30);
}
function fill() {
  var hub = !!document.getElementById('boerse'), safe = window.HamstrPurse && HamstrPurse.code;
  pop.innerHTML = '<b class="t">' + HL.t('So bekommst du mehr Sats', 'How to get more sats') + '</b>' +
    '<p><i>🎮</i><b>' + HL.t('Spielen', 'Play') + '</b><span>' + HL.t('In jedem Spiel verdienst du Sats.', 'You earn sats in every game.') + '</span></p>' +
    '<p><i>📋</i><b>' + HL.t('Tagesaufgaben', 'Daily quests') + '</b><span>' + HL.t('Drei kleine Aufgaben und eine Kiste, jeden Tag neu.', 'Three small quests and a chest, new every day.') + '</span></p>' +
    '<p><i>🎁</i><b>' + HL.t('Jeden Tag vorbeischauen', 'Come back every day') + '</b><span>' + HL.t('+50 Sats geschenkt, unter ' + HL.num(1000) + ' Sats sogar +150.', '+50 sats for free, even +150 if you have less than ' + HL.num(1000) + '.') + '</span></p>' +
    '<a class="go" href="/games' + (hub ? '#gF' : '') + '">' + HL.t('Spiel aussuchen', 'Pick a game') + '</a>' +
    '<a class="k" href="/games#code">' + (safe ? HL.t('🔑 Dein Konto ist gesichert ✓', '🔑 Your purse is saved ✓') : HL.t('🔑 Sats mit einem Code sichern', '🔑 Keep your sats safe with a code')) + '</a>';
}
function open(o) { if (o) fill(); pop.hidden = !o; btn.setAttribute('aria-expanded', o); }
btn.onclick = function () { open(pop.hidden); };
pop.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; open(false); var s = document.getElementById('safe'); if (a.className === 'k' && s) { e.preventDefault(); s.click(); } });
document.addEventListener('click', function (e) { if (!box.contains(e.target)) open(false); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) { open(false); btn.focus(); } });
function edge() { head.classList.toggle('down', scrollY > 8); document.documentElement.style.setProperty('--hh', head.offsetHeight + 'px'); }
addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); addEventListener('load', edge); edge();
['hamstr-purse', 'storage', 'pageshow'].forEach(function (k) { addEventListener(k, show); });
addEventListener('hamstr-lang', function () { put(read()); show(); if (!pop.hidden) fill(); });
window.HamstrWallet = { show: show, tooFew: function () { kick('no'); } };
show();
})();
