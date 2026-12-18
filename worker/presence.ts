import { DurableObject } from 'cloudflare:workers';
import type { BroadcastState, LivePeerCursor, WsIncomingMessage } from '../shared/types';
import type { Env } from './env';

const PEER_ACCENTS = ['#A855F7', '#22D3EE', '#D946EF', '#818CF8', '#38BDF8'];

interface SocketAttachment {
  nodeId: string;
  x: number;
  y: number;
  route: string;
  accent: string;
  updatedAt: number;
}

export class CodephoriaPresenceDO extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
  }

  private collectPeers(exclude?: WebSocket): LivePeerCursor[] {
    const peers: LivePeerCursor[] = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      const meta = ws.deserializeAttachment() as SocketAttachment | null;
      if (meta) {
        peers.push({
          nodeId: meta.nodeId,
          x: meta.x,
          y: meta.y,
          route: meta.route,
          accent: meta.accent,
          updatedAt: meta.updatedAt,
        });
      }
    }
    return peers;
  }

  private broadcastMessage(payload: WsIncomingMessage, exclude?: WebSocket): void {
    const raw = JSON.stringify(payload);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      try {
        ws.send(raw);
      } catch {
        // Ignore stale sockets closing concurrently
      }
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/internal/sql' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          mode: 'first' | 'all' | 'run' | 'exec';
          sql: string;
          params?: unknown[];
        };

        if (body.mode === 'exec') {
          this.ctx.storage.sql.exec(body.sql);
          return Response.json({ count: 0, duration: 0 });
        }

        const bound = (body.params || []).map((v) =>
          v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v
        ) as SqlStorageValue[];

        const cursor = this.ctx.storage.sql.exec(body.sql, ...bound);

        if (body.mode === 'first') {
          const rows = cursor.toArray();
          return Response.json({ row: rows[0] ?? null });
        }
        if (body.mode === 'all') {
          return Response.json({ results: cursor.toArray() });
        }
        return Response.json({
          success: true,
          meta: { changes: cursor.rowsWritten ?? 0 },
        });
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : 'SQLite execution error' },
          { status: 400 }
        );
      }
    }

    if (url.pathname === '/internal/stats') {
      return Response.json({
        connectedCount: this.ctx.getWebSockets().length,
      });
    }

    if (url.pathname === '/internal/broadcast' && request.method === 'POST') {
      const body = (await request.json()) as { broadcast: BroadcastState | null };
      await this.ctx.storage.put('active_broadcast', body.broadcast);
      this.broadcastMessage({
        type: 'broadcast',
        broadcast: body.broadcast,
      });
      return Response.json({
        ok: true,
        recipients: this.ctx.getWebSockets().length,
      });
    }

    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const nodeId = `NODE-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
    const accent = PEER_ACCENTS[Math.floor(Math.random() * PEER_ACCENTS.length)];
    const attachment: SocketAttachment = {
      nodeId,
      x: -1,
      y: -1,
      route: url.searchParams.get('route') || '/',
      accent,
      updatedAt: Date.now(),
    };

    server.serializeAttachment(attachment);
    this.ctx.acceptWebSocket(server);

    const activeBroadcast =
      (await this.ctx.storage.get<BroadcastState | null>('active_broadcast')) ?? null;
    const allSockets = this.ctx.getWebSockets();
    const existingPeers = this.collectPeers(server);

    const welcomePayload: WsIncomingMessage = {
      type: 'welcome',
      nodeId,
      connectedCount: allSockets.length,
      peers: existingPeers,
      broadcast: activeBroadcast,
    };
    server.send(JSON.stringify(welcomePayload));

    this.broadcastMessage(
      {
        type: 'presence_update',
        connectedCount: allSockets.length,
        peers: this.collectPeers(),
      },
      server
    );

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let parsed: { type?: string; x?: number; y?: number; route?: string };
    try {
      parsed = JSON.parse(message);
    } catch {
      return;
    }

    const current = ws.deserializeAttachment() as SocketAttachment | null;
    if (!current) return;

    if (parsed.type === 'ping') {
      return;
    }

    if (parsed.type === 'cursor') {
      const next: SocketAttachment = {
        ...current,
        x: typeof parsed.x === 'number' ? Math.max(0, Math.min(1, parsed.x)) : current.x,
        y: typeof parsed.y === 'number' ? Math.max(0, Math.min(1, parsed.y)) : current.y,
        route: typeof parsed.route === 'string' ? parsed.route.slice(0, 80) : current.route,
        updatedAt: Date.now(),
      };
      ws.serializeAttachment(next);
      this.broadcastMessage({ type: 'cursor_move', peer: next }, ws);
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const meta = ws.deserializeAttachment() as SocketAttachment | null;
    try {
      ws.close();
    } catch {
      // already closed
    }
    const remaining = this.ctx.getWebSockets().filter((item) => item !== ws).length;
    if (meta) {
      this.broadcastMessage(
        {
          type: 'peer_left',
          nodeId: meta.nodeId,
          connectedCount: remaining,
        },
        ws
      );
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws);
  }
}
