// Sats purse sync, shared by all Hamstr games. Play money without real value.
// The games keep using localStorage['hamstr-sats'] = {bal, total, day}. If this browser has a purse code,
// this file reports the changes to the server and takes over what other devices did.
//   localStorage['hamstr-purse'] = {code, base:{bal,total,day}, op, at}
//   base = state both sides agree on, op = change that was sent but not confirmed yet (sent again until it is)
(function () {
'use strict';
var URL_ = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://hamstr-games.hamstr-games-server.workers.dev';
var SATS = 'hamstr-sats', PURSE = 'hamstr-purse', busy = null, state = 'ok';
function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function today() { return new Date().toISOString().slice(0, 10); }
function tell() {
  var w = get(SATS), b = document.getElementById('bal');
  if (w && b) b.textContent = w.bal.toLocaleString('de-CH');
  dispatchEvent(new Event('hamstr-purse'));
}
function post(path, body) {
  return fetch(URL_ + '/wallet/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true })
    .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || 'error'); e.status = r.status; throw e; } return j; }); });
}
// only one tab at a time may compare and send
function alone(f) { return navigator.locks ? navigator.locks.request('hamstr-purse', f) : f(); }
function pick(w) { return { bal: w.bal, total: w.total || 0, day: w.day }; }
// what happened here since base
function collect(p) {
  var w = get(SATS), b = p.base;
  if (!w || (w.total || 0) < b.total) { set(SATS, pick(b)); return null; }        // storage was emptied or is older: not a loss
  var d = w.bal - b.bal, t = (w.total || 0) - b.total, bb = w.bb || 0;
  if (!d && !t && !bb && w.day === b.day) return null;
  p.op = { id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + crypto.getRandomValues(new Uint32Array(2)).join('-'), d: d, t: t, bb: bb, day: w.day };
  p.base = pick(w); if (!set(PURSE, p)) return null;
  delete w.bb; set(SATS, w); return p.op;
}
function agree(p, r) {                 // r = state of the server; what was earned meanwhile stays on top
  var w = get(SATS) || pick(p.base);
  w.bal = Math.max(0, w.bal + r.bal - p.base.bal); w.total = Math.max(0, (w.total || 0) + r.total - p.base.total); if (r.day > w.day) w.day = r.day;
  p.base = pick(r); p.op = null; p.at = Date.now(); set(PURSE, p); set(SATS, w);
}
function sync(force) {
  if (busy) return busy;
  if (!get(PURSE)) return Promise.resolve();
  busy = alone(function () {
    var p = get(PURSE); if (!p) return;
    var op = p.op || collect(p); if (!op && !force) return;
    var code = p.code;
    return post('sync', { code: code, op: op }).then(function (r) { var q = get(PURSE); if (q && q.code === code) agree(q, r); state = 'ok'; tell(); },
      function (e) { state = e.status === 404 ? 'gone' : 'offline'; tell(); });
  });
  busy = Promise.resolve(busy).then(function () { busy = null; }, function () { busy = null; });
  return busy;
}
var api = window.HamstrPurse = {
  get code() { var p = get(PURSE); return p ? p.code : ''; },
  get at() { var p = get(PURSE); return p ? p.at : 0; },
  get state() { return state; },
  sync: function () { return sync(true); },
  create: function () {
    return alone(function () {
      var w = get(SATS) || { bal: 500, total: 0, day: today() }; if (get(PURSE)) return api.code;
      return post('new', pick(w)).then(function (r) {
        var now = get(SATS) || w; delete now.bb; set(SATS, now);
        // base = what was sent, so sats earned during the request are reported next
        if (!set(PURSE, { code: r.code, base: { bal: r.bal, total: r.total, day: r.day }, op: null, at: Date.now() })) throw new Error('storage');
        state = 'ok'; tell(); return r.code;
      });
    });
  },
  // open a purse on this device; sats that were earned here without a code are added
  open: function (code) {
    return Promise.resolve(get(PURSE) ? sync(true) : 0).then(function () { return alone(function () {
      var had = get(PURSE), w = get(SATS), c = String(code).trim().toUpperCase();
      if (had && had.op) { var e = new Error('unsaved'); e.status = -1; throw e; }
      return post('open', { code: c }).then(function (r) {
        var extra = !had && w ? Math.min(w.bal, w.total || 0) : 0;
        if (!set(PURSE, { code: c, base: pick(r), op: null, at: Date.now() })) throw new Error('storage');
        set(SATS, { bal: r.bal + extra, total: r.total + extra, day: r.day }); state = 'ok'; tell(); return extra;
      });
    }); }).then(function (x) { sync(); return x; });
  },
  forget: function () {
    return sync(true).then(function () { return alone(function () {
      var p = get(PURSE); if (p && p.op) { var e = new Error('unsaved'); e.status = -1; throw e; }
      localStorage.removeItem(PURSE); set(SATS, { bal: 500, total: 0, day: today() }); state = 'ok'; tell();
    }); });
  },
};
sync(true);
setInterval(function () { if (!document.hidden) sync(); }, 6000);
document.addEventListener('visibilitychange', function () { sync(!document.hidden); });
addEventListener('pagehide', function () { sync(); });
addEventListener('online', function () { sync(true); });
})();
