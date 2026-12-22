# Hamstr Games Raum-Server

Cloudflare Worker + Durable Object für den Online-Modus von HODL BOOM (Freundes-Link).
Ein Raum pro Code; der Server leitet nur Nachrichten weiter, das Spiel rechnet der Browser des Gastgebers.

- Lokal: `npm install` und `npm run dev` (ws://localhost:8787, das Spiel auf localhost nutzt das automatisch)
- Veröffentlichen: `npx wrangler login`, dann `npm run deploy`
- Live: https://hamstr-games.hamstr-games-server.workers.dev

Vercel baut nur `web/`, dieser Ordner wird dort nicht deployed.

## Sats-Börse (`src/wallet.js`)

Spielgeld ohne echten Wert, ohne Konto: Wer den geheimen Code kennt, öffnet die Börse.
Pro Code gibt es ein Durable Object `Wallet` mit Kontostand, verdienter Summe und letztem Tag.
Der Code selbst wird nicht gespeichert, nur sein Hash als Name des Objekts.

- `POST /wallet/new`, `/wallet/open`, `/wallet/sync` (Beschreibung oben in der Datei)
- Der Abgleich im Browser steckt in `web/public/games/purse.js`
- Grenzen: 50'000 verdiente Sats pro Tag und Börse, Tagesbonus einmal pro Börse
- Der Server prüft nicht, ob Sats wirklich erspielt wurden. Für Ranglisten oder echte Werte reicht das nicht.

## Besucherzahlen (`src/stats.js`)

Anonyme Zählung für hamstr.online, bet.hamstr.online, price.hamstr.online und die Spiele, zu sehen auf hamstr.online/admin.
Gezählt wird über `web/public/hs.js`. Gespeichert werden nur Tagessummen, höchstens 400 Tage.

- Passwort setzen oder ändern: `npx wrangler secret put ADMIN_KEY` (mindestens 12 Zeichen). Ein neues Passwort loggt alle Geräte aus.
- Bremse: höchstens 45'000 Schreibvorgänge pro Tag, damit die Spiele nie unter der Zählung leiden.
- Lokal testen: `npx wrangler dev --port 8787 --var ADMIN_KEY:irgendwas-langes --var STATS_DEV:1` und im Browser `localStorage['hs-dev']='1'`.
- Neue Hamstr-Seite dazunehmen: Adresse in `HOSTS` (stats.js) und in `hs.js` ergänzen, dort `<script src="https://www.hamstr.online/hs.js" defer></script>` einbauen.
