// Hamstr Games room server (Cloudflare Worker + Durable Object).
//
// One Durable Object per room code. It only relays messages:
//   - the first player in an empty room is the host (seat 0) and runs the game;
//   - guest messages go to the host, wrapped as {"from":seat,"m":...};
//   - host messages go to every guest, or to one guest when they start with {"to":seat,...}.
// Uses the hibernation API, so an idle lobby costs nothing.
import { DurableObject } from 'cloudflare:workers';
import { walletApi } from './wallet.js';
export { Wallet } from './wallet.js';
import { dailyApi } from './daily.js';
export { Daily } from './daily.js';
import { statsApi } from './stats.js';
export { Stats } from './stats.js';

const MAX_SEATS = 4;
const CODE_RE = /^[A-Z0-9]{4,8}$/;
const ALLOWED_ORIGIN = /^(https:\/\/(www\.)?hamstr\.online|https:\/\/hamstr-[a-z0-9-]+\.vercel\.app|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/' || url.pathname === '/health') return new Response('hamstr games ok');
    const w = url.pathname.match(/^\/wallet\/(new|open|sync|gift)$/);
    if (w) {
      const from = req.headers.get('Origin') || '';
      if (!ALLOWED_ORIGIN.test(from)) return new Response('forbidden', { status: 403 });
      return walletApi(req, env, w[1], from);
    }
    const d = url.pathname.match(/^\/daily\/(list|run|name|watch)$/);
    if (d) {
      const from = req.headers.get('Origin') || '';
      if (!ALLOWED_ORIGIN.test(from)) return new Response('forbidden', { status: 403 });
      return dailyApi(req, env, d[1], from);
    }
    const st = url.pathname.match(/^\/stats\/(hit|login|data)$/);
    if (st) return statsApi(req, env, st[1]);
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9]+)$/);
    if (!m) return new Response('not found', { status: 404 });
    const code = m[1].toUpperCase();
    if (!CODE_RE.test(code)) return new Response('bad room code', { status: 400 });
    const origin = req.headers.get('Origin') || '';
    if (!ALLOWED_ORIGIN.test(origin)) return new Response('forbidden', { status: 403 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req);
  },
};

export class Room extends DurableObject {
  seats() {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && !a.closing) out.push([a, ws]);
    }
    return out;
  }

  async fetch() {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const taken = this.seats();
    const used = new Set(taken.map(([a]) => a.id));
    let id = 0; while (used.has(id)) id++;
    if (id >= MAX_SEATS) {
      server.serializeAttachment({ id: -1, closing: true });
      server.send(JSON.stringify({ t: 'full' }));
      server.close(4001, 'full');
      return new Response(null, { status: 101, webSocket: client });
    }
    const host = taken.length === 0;
    server.serializeAttachment({ id, host });
    server.send(JSON.stringify({ t: 'welcome', id, host }));
    if (!host) this.toHost(JSON.stringify({ t: 'join', id }));
    return new Response(null, { status: 101, webSocket: client });
  }

  toHost(msg) {
    for (const [a, ws] of this.seats()) if (a.host) { try { ws.send(msg); } catch (e) {} }
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 32768) return;
    const a = ws.deserializeAttachment();
    if (!a || a.closing) return;
    // The games never send HTML characters or \u escapes. Dropping them here also protects browsers with an old copy of a game.
    if (/[<>]|\\u/i.test(msg)) return;
    let m; try { m = JSON.parse(msg); } catch (e) { return; }
    if (!m || typeof m !== 'object' || Array.isArray(m)) return;
    // parsed and written again, so a guest cannot smuggle in a second "from" and pass as somebody else
    if (!a.host) { this.toHost(JSON.stringify({ from: a.id, m })); return; }
    const to = msg.startsWith('{"to":') ? m.to : null;
    for (const [b, peer] of this.seats()) {
      if (b.host || (to !== null && b.id !== to)) continue;
      try { peer.send(msg); } catch (e) {}
    }
  }

  async webSocketClose(ws) { this.gone(ws); }
  async webSocketError(ws) { this.gone(ws); }

  gone(ws) {
    const a = ws.deserializeAttachment();
    if (!a || a.closing) return;
    ws.serializeAttachment({ ...a, closing: true });
    try { ws.close(1000, 'bye'); } catch (e) {}
    if (a.host) {
      // host left: the game lived in their browser, so the room ends for everyone
      for (const [, peer] of this.seats()) {
        try { peer.send('{"t":"hostleft"}'); peer.close(4000, 'host left'); } catch (e) {}
      }
    } else {
      this.toHost(JSON.stringify({ t: 'leave', id: a.id }));
    }
  }
}
