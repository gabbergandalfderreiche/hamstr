// German / English for the Hamstr games pages. Same rule as the main site: saved choice (cookie NEXT_LOCALE),
// then the browser language, then English. The German text stands in the page, the English one in data-en.
(function () {
'use strict';
function pick() {
  var m = document.cookie.match(/(?:^|; )NEXT_LOCALE=(de|en)(?:;|$)/); if (m) return m[1];
  var l = (navigator.languages || [navigator.language || '']).map(function (x) { return x.toLowerCase().split('-')[0]; }).filter(function (x) { return x === 'de' || x === 'en'; });
  return l[0] || 'en';
}
var COMMON = {
  'Hamstr Games Übersicht': 'Hamstr Games overview', 'Deine Sats (Spielgeld, gilt für alle Hamstr Games)': 'Your sats (play money, for all Hamstr Games)', 'Deine Sats (Spielgeld)': 'Your sats (play money)',
  'Ton an/aus': 'Sound on/off', 'Ton (M)': 'Sound (M)', 'Hell/Dunkel umschalten': 'Switch light/dark', 'Hell/Dunkel': 'Light/dark', 'Vollbild': 'Full screen', 'Vollbild (F)': 'Full screen (F)',
  'Alle Spiele': 'All games', '← Alle Spiele': '← All games', 'Zurück zur Spiele-Übersicht': 'Back to all games', 'Hamster wählen und anziehen': 'Choose and dress your hamster', '👕 Dein Look': '👕 Your look',
  'Spielfeld': 'Playing field', 'Spieler': 'Players', 'Bot-Level': 'Bot level', 'Einsatz': 'Stake', "Los geht's!": "Let's go!", '🔗 Mit Freunden spielen': '🔗 Play with friends', 'Mit Freunden spielen': 'Play with friends',
  'Link teilen': 'Share link', 'Verlassen': 'Leave', 'Menü': 'Menu', 'Leertaste': 'Space', 'Weiter': 'Continue',
  '. Sats im Spiel sind Spielgeld ohne echten Wert.': '. In-game sats are play money without real value.'
};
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
  // the games: texts are fixed when the page loads, so switching the language loads it again
  page: function (dict) {
    var row = document.querySelector('.exits');
    if (row) {
      var st = document.createElement('style');
      st.textContent = '.exits{align-items:center;right:14px;flex-wrap:wrap}.card .exits{justify-self:stretch}.exits .lang{margin-left:auto;display:flex;border:2px solid var(--line,#ecd6bd);background:var(--card,#fffdf9);border-radius:999px;padding:2px}.exits .lang button{border:0;background:none;color:inherit;font:800 12px Inter,system-ui,sans-serif;border-radius:999px;padding:5px 8px;cursor:pointer}.exits .lang button[aria-pressed="true"]{background:#f7931a;color:#2a1406}@media (max-width:480px){.exits{gap:4px}.exits .exit{padding:6px 8px;font-size:12px}.exits .lang button[aria-pressed="true"]{display:none}.exits .lang button{padding:5px 9px}}';
      document.head.appendChild(st);
      row.insertAdjacentHTML('beforeend', '<div class="lang" role="group" aria-label="Sprache / Language"><button type="button" data-lang="de" lang="de" title="Deutsch">DE</button><button type="button" data-lang="en" lang="en" title="English">EN</button></div>');
    }
    addEventListener('hamstr-lang', function () { location.reload(); });
    HL.apply();
    if (HL.lang !== 'en') return;
    var get = function (t) { t = t.replace(/\s+/g, ' ').trim(); return dict[t] || COMMON[t]; };
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue; var e = get(n.nodeValue); if (e) n.nodeValue = n.nodeValue.match(/^\s*/)[0] + e + n.nodeValue.match(/\s*$/)[0]; }
    document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(function (x) { ['title', 'aria-label', 'placeholder'].forEach(function (k) { var v = x.getAttribute(k), e = v && get(v); if (e) x.setAttribute(k, e); }); });
  },
  set: function (l) { document.cookie = 'NEXT_LOCALE=' + l + '; path=/; max-age=31536000; samesite=lax'; HL.lang = l; HL.apply(); dispatchEvent(new Event('hamstr-lang')); }
};
root.lang = HL.lang;
document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.lang [data-lang]'); if (b && b.dataset.lang !== HL.lang) HL.set(b.dataset.lang); });
addEventListener('pageshow', function (e) { if (e.persisted && pick() !== HL.lang) { HL.lang = pick(); HL.apply(); dispatchEvent(new Event('hamstr-lang')); } });
})();
