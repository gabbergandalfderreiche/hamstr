// Anonymous visitor counter for all Hamstr sites (hamstr.online, bet., price., games). Server side: games-server/src/stats.js
// Sends the page path, the site a visitor came from and that the page is still open. No cookies, no ids, no query, no wallet address.
// Not counted: devices that switched it off on /admin, automated browsers and local previews.
(function () {
'use strict';
var API = 'https://hamstr-games.hamstr-games-server.workers.dev', d = document, l = location, dev = '', left = 200, last = '';
window.HS = function () {};
if (window.top !== window || navigator.webdriver || /(^|; )hs_off=1/.test(d.cookie)) return;
if (/^(localhost|127\.0\.0\.1)$/.test(l.hostname)) { try { dev = localStorage.getItem('hs-dev'); } catch (e) {} if (!dev) return; API = 'http://localhost:8787'; }
else if (!/^((www|bet|price)\.)?hamstr\.online$/.test(l.hostname)) return;
var price = /^price\./.test(l.hostname) || /^\/preisvergleich/.test(l.pathname), games = /^\/games(\/|$)/.test(l.pathname);
function path() {      // the price page keeps its sub pages in the hash; any other hash is never sent
  var h = price && /^#(ueber-uns|haendler|impressum|datenschutz|fehler-melden)$/.exec(l.hash); return h ? l.pathname.replace(/\/$/, '') + '/' + h[1] : l.pathname;
}
function send(o) { if (left-- <= 0) return; o.p = path(); if (dev) o.dev = dev; try { fetch(API + '/stats/hit', { method: 'POST', body: JSON.stringify(o), keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {} }
// games only: did somebody come back? Kept in this browser, only one of four words is sent, once a day
function back() {
  try { var n = new Date(), t = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5, s = JSON.parse(localStorage.getItem('hamstr-first') || 'null'); if (s && s[1] === t) return;
    var a = s ? t - s[0] : 0; localStorage.setItem('hamstr-first', JSON.stringify([s ? s[0] : t, t])); return a < 1 ? 'new' : a === 1 ? 'd1' : a <= 7 ? 'week' : 'later'; } catch (e) {}
}
function view(first) {
  var p = path(); if (p === last) return; last = p; var o = { k: 'v' };
  if (first) { try { o.r = d.referrer ? new URL(d.referrer).hostname : ''; } catch (e) {} o.u = new URLSearchParams(l.search).get('utm_source') || undefined; if (games) o.b = back(); }
  send(o);
}
window.HS = function (name, what) { send({ k: 'e', n: name, g: String(what) }); };
['pushState', 'replaceState'].forEach(function (k) { var f = history[k]; history[k] = function () { var r = f.apply(this, arguments); setTimeout(view, 0); return r; }; });
addEventListener('popstate', function () { setTimeout(view, 0); }); if (price) addEventListener('hashchange', function () { view(); });
setInterval(function () { if (!d.hidden) send({ k: 'p' }); }, 120000);
view(true);
})();
