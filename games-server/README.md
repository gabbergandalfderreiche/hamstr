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
