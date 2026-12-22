// German / English for the Hamstr games pages. Same rule as the main site: saved choice (cookie NEXT_LOCALE),
// then the browser language, then English. The German text stands in the page, the English one in data-en.
(function () {
'use strict';
function pick() {
  var m = document.cookie.match(/(?:^|; )NEXT_LOCALE=(de|en)(?:;|$)/); if (m) return m[1];
  var l = (navigator.languages || [navigator.language || '']).map(function (x) { return x.toLowerCase().split('-')[0]; }).filter(function (x) { return x === 'de' || x === 'en'; });
  return l[0] || 'en';
}
var de = new WeakMap(), root = document.documentElement;
var HL = window.HL = {
  lang: pick(),
  t: function (g, e) { return HL.lang === 'en' ? e : g; },
  get loc() { return HL.lang === 'en' ? 'en-US' : 'de-CH'; },
  num: function (n) { return n.toLocaleString(HL.loc); },
  apply: function () {
    root.lang = HL.lang;
    document.querySelectorAll('[data-en]').forEach(function (e) { if (!de.has(e)) de.set(e, e.innerHTML); e.innerHTML = HL.lang === 'en' ? e.dataset.en : de.get(e); });
    document.querySelectorAll('[data-en-label]').forEach(function (e) { if (!e.dataset.deLabel) e.dataset.deLabel = e.getAttribute('aria-label'); var v = HL.lang === 'en' ? e.dataset.enLabel : e.dataset.deLabel; e.setAttribute('aria-label', v); if (e.title) e.title = v; });
    document.querySelectorAll('.lang [data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === HL.lang); });
  },
  set: function (l) { document.cookie = 'NEXT_LOCALE=' + l + '; path=/; max-age=31536000; samesite=lax'; HL.lang = l; HL.apply(); dispatchEvent(new Event('hamstr-lang')); }
};
root.lang = HL.lang;
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.lang [data-lang]'); if (b && b.dataset.lang !== HL.lang) HL.set(b.dataset.lang); });
addEventListener('pageshow', function (e) { if (e.persisted && pick() !== HL.lang) { HL.lang = pick(); HL.apply(); dispatchEvent(new Event('hamstr-lang')); } });
})();
