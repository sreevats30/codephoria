import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function normalizeParam(val) {
  if (val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  return val;
}

function createLocalD1Shim(sqlitePath, DatabaseSync) {
  fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
  const db = new DatabaseSync(sqlitePath);
  db.exec('PRAGMA journal_mode = WAL;');

  const wrapStatement = (sql, params = []) => ({
    bind(...bound) {
      return wrapStatement(sql, bound.map(normalizeParam));
    },
    async first(column) {
      const stmt = db.prepare(sql);
      const row = stmt.get(...params);
      if (!row) return null;
      if (column) return row[column] ?? null;
      return { ...row };
    },
    async all() {
      const stmt = db.prepare(sql);
      const rows = stmt.all(...params).map((r) => ({ ...r }));
      return { results: rows, success: true };
    },
    async run() {
      const stmt = db.prepare(sql);
      const info = stmt.run(...params);
      return { success: true, meta: { changes: Number(info.changes ?? 0) } };
    },
  });

  return {
    prepare(sql) {
      return wrapStatement(sql);
    },
    async exec(sql) {
      db.exec(sql);
      return { count: 0, duration: 0 };
    },
    async batch(statements) {
      const out = [];
      for (const s of statements) {
        out.push(await s.all());
      }
      return out;
    },
  };
}

function encodeWsTextFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  if (len < 126) {
    const frame = Buffer.allocUnsafe(2 + len);
    frame[0] = 0x81;
    frame[1] = len;
    payload.copy(frame, 2);
    return frame;
  }
  if (len < 65536) {
    const frame = Buffer.allocUnsafe(4 + len);
    frame[0] = 0x81;
    frame[1] = 126;
    frame.writeUInt16BE(len, 2);
    payload.copy(frame, 4);
    return frame;
  }
  const frame = Buffer.allocUnsafe(10 + len);
  frame[0] = 0x81;
  frame[1] = 127;
  frame.writeBigUInt64BE(BigInt(len), 2);
  payload.copy(frame, 10);
  return frame;
}

function encodeWsPongFrame(payload) {
  const len = Math.min(125, payload.length);
  const frame = Buffer.allocUnsafe(2 + len);
  frame[0] = 0x8a;
  frame[1] = len;
  payload.copy(frame, 2, 0, len);
  return frame;
}

export function localApiPlugin() {
  let localEnv = null;
  const wsClients = new Map();
  let activeBroadcast = null;

  const broadcastWs = (obj, excludeSocket = null) => {
    const frame = encodeWsTextFrame(JSON.stringify(obj));
    for (const [sock] of wsClients) {
      if (sock === excludeSocket || sock.destroyed) continue;
      try {
        sock.write(frame);
      } catch {
        wsClients.delete(sock);
      }
    }
  };

  const getEnv = async (root) => {
    if (localEnv) return localEnv;
    const { DatabaseSync } = await import('node:sqlite');
    const dbPath = path.resolve(root, '.local-data/codephoria.sqlite');
    const DB = createLocalD1Shim(dbPath, DatabaseSync);
    const PRESENCE = {
      idFromName: () => ({ toString: () => 'local-presence' }),
      get: () => ({
        async fetch(url, init) {
          const parsed = new URL(typeof url === 'string' ? url : url.url);
          if (parsed.pathname === '/internal/stats') {
            return Response.json({ connectedCount: Math.max(1, wsClients.size) });
          }
          if (parsed.pathname === '/internal/broadcast') {
            const body = init?.body ? JSON.parse(String(init.body)) : {};
            activeBroadcast = body.broadcast ?? null;
            broadcastWs({ type: 'broadcast', broadcast: activeBroadcast });
            return Response.json({ ok: true, recipients: wsClients.size });
          }
          return Response.json({ ok: true });
        },
      }),
    };

    localEnv = {
      DB,
      PRESENCE,
      ENVIRONMENT: 'local',
      CTF_CHALLENGE_ID: 'CPH-SYS-ROOT-01',
    };
    return localEnv;
  };

  const attachUpgradeHandler = (httpServer) => {
    if (!httpServer || httpServer.__cphWsAttached) return;
    httpServer.__cphWsAttached = true;

    httpServer.on('upgrade', (req, socket) => {
      if (!req.url || !req.url.startsWith('/ws/live')) return;
      const key = req.headers['sec-websocket-key'];
      if (!key) {
        socket.destroy();
        return;
      }

      const accept = crypto
        .createHash('sha1')
        .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest('base64');

      socket.write(
        [
          'HTTP/1.1 101 Switching Protocols',
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Accept: ${accept}`,
          '\r\n',
        ].join('\r\n')
      );

      const nodeId = `LOCAL-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
      wsClients.set(socket, { nodeId });

      socket.write(
        encodeWsTextFrame(
          JSON.stringify({
            type: 'welcome',
            nodeId,
            connectedCount: wsClients.size,
            peers: [],
            broadcast: activeBroadcast,
          })
        )
      );

      broadcastWs(
        {
          type: 'presence_update',
          connectedCount: wsClients.size,
          peers: [],
        },
        socket
      );

      let buf = Buffer.alloc(0);
      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 2) {
          const opcode = buf[0] & 0x0f;
          const masked = (buf[1] & 0x80) !== 0;
          let len = buf[1] & 0x7f;
          let offset = 2;
          if (len === 126) {
            if (buf.length < 4) return;
            len = buf.readUInt16BE(2);
            offset = 4;
          } else if (len === 127) {
            if (buf.length < 10) return;
            len = Number(buf.readBigUInt64BE(2));
            offset = 10;
          }
          const maskLen = masked ? 4 : 0;
          if (buf.length < offset + maskLen + len) return;

          const maskKey = masked ? buf.subarray(offset, offset + 4) : null;
          const payload = Buffer.from(buf.subarray(offset + maskLen, offset + maskLen + len));
          buf = buf.subarray(offset + maskLen + len);

          if (maskKey) {
            for (let i = 0; i < payload.length; i++) {
              payload[i] ^= maskKey[i % 4];
            }
          }

          if (opcode === 0x8) {
            socket.end();
            return;
          }
          if (opcode === 0x9) {
            socket.write(encodeWsPongFrame(payload));
          }
        }
      });

      const cleanup = () => {
        if (!wsClients.has(socket)) return;
        wsClients.delete(socket);
        broadcastWs({
          type: 'peer_left',
          nodeId,
          connectedCount: wsClients.size,
        });
      };

      socket.on('close', cleanup);
      socket.on('error', cleanup);
    });
  };

  return {
    name: 'codephoria-local-api',
    async configureServer(server) {
      const root = server.config.root;
      const env = await getEnv(root);
      attachUpgradeHandler(server.httpServer);

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }
        try {
          const chunks = [];
          for await (const chunk of req) {
            chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
          }
          const bodyBuf = Buffer.concat(chunks);
          const origin = `http://${req.headers.host || 'localhost:5173'}`;
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (Array.isArray(v)) {
              v.forEach((item) => headers.append(k, item));
            } else if (v !== undefined) {
              headers.set(k, v);
            }
          }
          const hasBody = req.method && !['GET', 'HEAD'].includes(req.method.toUpperCase());
          const webReq = new Request(`${origin}${req.url}`, {
            method: req.method,
            headers,
            body: hasBody && bodyBuf.length > 0 ? bodyBuf : undefined,
          });

          const mod = await server.ssrLoadModule('/worker/app.ts');
          const webRes = await mod.default.fetch(webReq, env);

          res.statusCode = webRes.status;
          const setCookies =
            typeof webRes.headers.getSetCookie === 'function'
              ? webRes.headers.getSetCookie()
              : [];
          webRes.headers.forEach((val, key) => {
            if (key.toLowerCase() !== 'set-cookie') {
              res.setHeader(key, val);
            }
          });
          if (setCookies.length > 0) {
            res.setHeader('Set-Cookie', setCookies);
          }

          const out = Buffer.from(await webRes.arrayBuffer());
          res.end(out);
        } catch (err) {
          console.error('[local-api] error:', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Local API execution error' }));
        }
      });
    },
  };
}
