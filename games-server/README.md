# Hamstr Games Raum-Server

Cloudflare Worker + Durable Object für den Online-Modus von HODL BOOM (Freundes-Link).
Ein Raum pro Code; der Server leitet nur Nachrichten weiter, das Spiel rechnet der Browser des Gastgebers.

- Lokal: `npm install` und `npm run dev` (ws://localhost:8787, das Spiel auf localhost nutzt das automatisch)
- Veröffentlichen: `npx wrangler login`, dann `npm run deploy`
- Live: https://hamstr-games.hamstr-games-server.workers.dev

Vercel baut nur `web/`, dieser Ordner wird dort nicht deployed.
