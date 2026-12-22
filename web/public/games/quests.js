// Daily quests, shared by all Hamstr games: three small tasks a day (new at 0:00 UTC, the same for everyone), paid in play sats.
//   localStorage['hamstr-day'] = {day, c:{event: count}, got:[quest ids], streak, last}
// The games only report what happened: HQ.did('tk-win'). The hub shows the tasks and hands out the reward.
(function () {
'use strict';
var KEY = 'hamstr-day', SATS = 'hamstr-sats', CHEST = 300, L = function (d, e) { return window.HL ? HL.t(d, e) : d; };
var DEF = {
  'cr-daily': { n: 1, pay: 100, game: 'candle-runner', de: 'Renn die Strecke des Tages', en: 'Run the track of the day' },
  'tk-win': { n: 1, pay: 200, game: 'tanks', de: 'Gewinn eine Runde Tank the Dip', en: 'Win a round of Tank the Dip' },
  'hb-win': { n: 1, pay: 200, game: 'hodl-boom', de: 'Gewinn eine Runde HODL BOOM', en: 'Win a round of HODL BOOM' },
  'hb-play': { n: 3, pay: 150, game: 'hodl-boom', de: 'Spiel 3 Runden HODL BOOM', en: 'Play 3 rounds of HODL BOOM' },
  'rb-day': { n: 1, pay: 150, game: 'rekt-burger', de: 'Schaff eine Schicht im Rekt Burger', en: 'Finish a shift at Rekt Burger' },
  'rb-star': { n: 2, pay: 200, game: 'rekt-burger', de: 'Hol 2 Sterne in einer Schicht', en: 'Earn 2 stars in one shift' }
};
var MIX = [['tk-win', 'rb-day'], ['hb-play', 'tk-win'], ['rb-star', 'hb-win'], ['tk-win', 'hb-play'], ['hb-win', 'rb-day']];
function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function dayAt(n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); }
function list(day) { var i = Math.floor(Date.parse(day) / 864e5) % MIX.length; return ['cr-daily'].concat(MIX[i]); }
function pay(n) { var w = get(SATS); if (!w || !n) return false; w.bal += n; w.total = (w.total || 0) + n; if (!set(SATS, w)) return false; dispatchEvent(new Event('hamstr-purse')); if (window.HamstrPurse) HamstrPurse.sync(); return true; }
function load() {
  var s = get(KEY), t = dayAt(0); if (s && s.day === t && s.c && Array.isArray(s.got)) return s;
  var late = 0, o = { day: t, c: {}, got: [], streak: s && s.streak || 0, last: s && s.last || '' };
  if (s && s.c && Array.isArray(s.got) && s.day < t) list(s.day).forEach(function (q) { if ((s.c[q] || 0) >= DEF[q].n && s.got.indexOf(q) < 0) late += DEF[q].pay; });   // done but not collected: nothing gets lost
  if (o.last !== t && o.last !== dayAt(-1)) o.streak = 0;
  if (set(KEY, o) && late) { pay(late); o.late = late; } return o;
}
function mark(s) { if (s.last !== s.day) { s.streak = (s.last === dayAt(-1) ? s.streak : 0) + 1; s.last = s.day; } }
function note(q) {
  var b = document.createElement('div'); b.setAttribute('role', 'status'); b.textContent = '✅ ' + L('Tagesaufgabe geschafft! ' + DEF[q].pay + ' Sats warten im Dashboard.', 'Daily quest done! ' + DEF[q].pay + ' sats are waiting on the dashboard.');
  b.style.cssText = 'position:fixed;left:50%;top:14px;transform:translate(-50%,-140%);z-index:9999;max-width:min(440px,calc(100vw - 24px));background:#12805c;color:#fff;border:2px solid #fff;border-radius:18px;padding:11px 18px;font:800 15px/1.3 "M PLUS Rounded 1c",system-ui,sans-serif;text-align:center;box-shadow:0 10px 30px rgba(5,0,25,.45);transition:transform .35s cubic-bezier(.2,1.4,.4,1);pointer-events:none';
  document.body.appendChild(b); requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.transform = 'translate(-50%,0)'; }); }); setTimeout(function () { b.style.transform = 'translate(-50%,-140%)'; }, 4200); setTimeout(function () { b.remove(); }, 4800);
}
window.HQ = {
  CHEST: CHEST,
  did: function (id, n) { var s = load(), was = s.c[id] || 0, d = DEF[id]; if (!d) return; s.c[id] = was + (n || 1); if (list(s.day).indexOf(id) >= 0 && was < d.n && s.c[id] >= d.n) { mark(s); note(id); } set(KEY, s); },
  today: function () { var s = load(); return { streak: s.streak, late: s.late || 0, chest: s.got.indexOf('chest') >= 0, q: list(s.day).map(function (id) { var d = DEF[id]; return { id: id, text: L(d.de, d.en), game: d.game, pay: d.pay, n: d.n, have: Math.min(d.n, s.c[id] || 0), got: s.got.indexOf(id) >= 0 }; }) }; },
  claim: function (id) { var s = load(), l = list(s.day), n = 0; if (s.got.indexOf(id) >= 0) return 0;
    if (id === 'chest') { if (l.every(function (q) { return s.got.indexOf(q) >= 0; })) n = CHEST; } else if (l.indexOf(id) >= 0 && (s.c[id] || 0) >= DEF[id].n) n = DEF[id].pay;
    if (!n) return 0; s.got.push(id); if (!set(KEY, s)) return 0; pay(n); if (window.HS) HS('quest', id); return n; },
  last: function () { var g = get('hamstr-last'); return typeof g === 'string' && /^(tanks|hodl-boom|rekt-burger|candle-runner)$/.test(g) ? g : ''; }
};
var m = /\/games\/(tanks|hodl-boom|rekt-burger|candle-runner)\/?$/.exec(location.pathname); if (m) set('hamstr-last', m[1]);
})();
