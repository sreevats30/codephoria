import { Hono } from 'hono';
import type { Context } from 'hono';
import type {
  AdminRole,
  AdminUserPublic,
  BroadcastLevel,
  BroadcastState,
  CodephoriaEvent,
  EventDomain,
  EventStatus,
  ShaderPreset,
} from '../shared/types';
import {
  clearSessionCookieHeader,
  createSessionCookieHeader,
  extractSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type AdminTokenPayload,
} from './auth';
import {
  mapBroadcastRow,
  mapEventRow,
  mapHofRow,
  mapRegistrationRow,
  mapTeamRow,
  mapWebhookLogRow,
  mapWebhookRow,
} from './db';
import type { Env } from './env';
import { ensureDatabaseReady } from './seed';

type AppVariables = {
  adminUser?: AdminTokenPayload;
};

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const CTF_EXPECTED_FLAG = 'CPH{r00t_sys_4cc355}';

function getAuthSecret(env: Env): string {
  return env.AUTH_SECRET || `${env.CTF_CHALLENGE_ID || 'CPH-SYS-ROOT-01'}::codephoria-hmac-secret-v2`;
}

function getPresenceStub(env: Env): DurableObjectStub {
  const id = env.PRESENCE.idFromName('global-presence');
  return env.PRESENCE.get(id);
}

function getDatabase(env: Env): D1Database {
  if (env.DB) return env.DB;

  const stub = getPresenceStub(env);

  const execRemoteSql = async <T>(
    mode: 'first' | 'all' | 'run' | 'exec',
    sql: string,
    params: unknown[] = []
  ): Promise<T> => {
    const res = await stub.fetch('https://presence.internal/internal/sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, sql, params }),
    });
    const data = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'SQLite execution error');
    }
    return data;
  };

  const wrapStatement = (sql: string, params: unknown[] = []) => ({
    bind(...bound: unknown[]) {
      return wrapStatement(sql, bound);
    },
    async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
      const data = await execRemoteSql<{ row: Record<string, unknown> | null }>(
        'first',
        sql,
        params
      );
      if (!data.row) return null;
      if (column) return (data.row[column] ?? null) as T | null;
      return data.row as T;
    },
    async all<T = Record<string, unknown>>() {
      const data = await execRemoteSql<{ results: T[] }>('all', sql, params);
      return { results: data.results || [], success: true, meta: {} };
    },
    async run() {
      return execRemoteSql<{ success: boolean; meta: Record<string, unknown> }>(
        'run',
        sql,
        params
      );
    },
    async raw() {
      const data = await execRemoteSql<{ results: Record<string, unknown>[] }>('all', sql, params);
      return (data.results || []).map((r) => Object.values(r));
    },
  });

  return {
    prepare(sql: string) {
      return wrapStatement(sql);
    },
    async exec(sql: string) {
      return execRemoteSql('exec', sql);
    },
    async batch(statements: { all: () => Promise<unknown> }[]) {
      const out = [];
      for (const s of statements) {
        out.push(await s.all());
      }
      return out;
    },
  } as unknown as D1Database;
}

async function getLiveCount(env: Env): Promise<number> {
  try {
    const stub = getPresenceStub(env);
    const res = await stub.fetch('https://presence.internal/internal/stats');
    const json = (await res.json()) as { connectedCount?: number };
    return json.connectedCount ?? 1;
  } catch {
    return 1;
  }
}

async function pushBroadcastToDO(env: Env, broadcast: BroadcastState | null): Promise<number> {
  try {
    const stub = getPresenceStub(env);
    const res = await stub.fetch('https://presence.internal/internal/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcast }),
    });
    const json = (await res.json()) as { recipients?: number };
    return json.recipients ?? 0;
  } catch {
    return 0;
  }
}

async function dispatchWebhooksForEvent(
  env: Env,
  event: Pick<CodephoriaEvent, 'serial_id' | 'slug' | 'title' | 'subtitle' | 'domain' | 'status' | 'accent_hex'>
): Promise<void> {
  const db = getDatabase(env);
  const rows = await db.prepare('SELECT * FROM webhooks WHERE enabled = 1').all();
  const hooks = (rows.results || []).map((r) => mapWebhookRow(r as Record<string, unknown>));

  for (const hook of hooks) {
    const payload =
      hook.provider === 'discord'
        ? {
            username: 'Codephoria Operations',
            embeds: [
              {
                title: `[${event.serial_id}] ${event.title}`,
                description: event.subtitle,
                color: parseInt(event.accent_hex.replace('#', ''), 16) || 0x8b5cf6,
                fields: [
                  { name: 'Domain', value: event.domain, inline: true },
                  { name: 'Status', value: event.status, inline: true },
                  { name: 'Route', value: `/events/${event.slug}`, inline: true },
                ],
                timestamp: new Date().toISOString(),
              },
            ],
          }
        : {
            text: `*${event.serial_id}* — ${event.title} (${event.domain} · ${event.status}) — /events/${event.slug}`,
            event,
          };

    const preview = JSON.stringify(payload).slice(0, 500);
    let statusCode = 204;
    const isSandbox =
      hook.url.includes('sandbox-preview-channel') || hook.url.startsWith('sandbox://');

    if (!isSandbox) {
      try {
        const res = await fetch(hook.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        statusCode = res.status;
      } catch {
        statusCode = 502;
      }
    }

    const now = new Date().toISOString();
    await db.prepare(
      'UPDATE webhooks SET last_status = ?, last_triggered_at = ? WHERE id = ?'
    )
      .bind(statusCode, now, hook.id)
      .run();

    await db.prepare(
      `INSERT INTO webhook_logs (id, webhook_id, event_title, provider, status_code, payload_preview, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        `whl-${crypto.randomUUID().slice(0, 8)}`,
        hook.id,
        event.title,
        hook.provider,
        statusCode,
        preview,
        now
      )
      .run();
  }
}

async function getSessionUser(c: Context<{ Bindings: Env; Variables: AppVariables }>) {
  const token = extractSessionCookie(c.req.header('cookie'));
  return verifySessionToken(token, getAuthSecret(c.env));
}

function isAllowedRole(role: AdminRole, allowed: AdminRole[]): boolean {
  return allowed.includes(role);
}

app.use('/api/*', async (c, next) => {
  await ensureDatabaseReady(getDatabase(c.env));
  c.header('X-Codephoria-Directive', 'Check console + meta[name=cph-key-fragment] + /api/challenge/hint');
  c.header('X-Codephoria-Cipher-Part1', 'Q1BIe3IwMHQ=');
  c.header('Cache-Control', 'no-store');
  await next();
});

app.get('/ws/live', async (c) => {
  await ensureDatabaseReady(getDatabase(c.env));
  const stub = getPresenceStub(c.env);
  return stub.fetch(c.req.raw);
});

app.get('/api/health', async (c) => {
  const connected = await getLiveCount(c.env);
  return c.json({
    ok: true,
    runtime: c.env.ENVIRONMENT || 'local',
    challengeId: c.env.CTF_CHALLENGE_ID || 'CPH-SYS-ROOT-01',
    connectedNodes: connected,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/telemetry/handshake', async (c) => {
  const connected = await getLiveCount(c.env);
  const broadcastRow = await getDatabase(c.env).prepare(
    'SELECT * FROM broadcasts WHERE active = 1 ORDER BY created_at DESC LIMIT 1'
  ).first();

  return c.json({
    protocol: 'CPH-v2.4',
    connectedNodes: connected,
    broadcast: broadcastRow ? mapBroadcastRow(broadcastRow as Record<string, unknown>) : null,
    serverTime: new Date().toISOString(),
    hintRoute: '/api/challenge/hint',
  });
});

app.get('/api/events', async (c) => {
  const { results } = await getDatabase(c.env).prepare(
    `SELECT * FROM events
     ORDER BY
       CASE status WHEN 'LIVE' THEN 0 WHEN 'UPCOMING' THEN 1 ELSE 2 END,
       starts_at ASC`
  ).all();
  return c.json({
    events: (results || []).map((r) => mapEventRow(r as Record<string, unknown>)),
  });
});

app.get('/api/events/:slug', async (c) => {
  const slug = c.req.param('slug');
  const row = await getDatabase(c.env).prepare('SELECT * FROM events WHERE slug = ?').bind(slug).first();
  if (!row) {
    return c.json({ error: 'Event not found' }, 404);
  }
  return c.json({ event: mapEventRow(row as Record<string, unknown>) });
});

app.post('/api/events/:slug/track', async (c) => {
  const slug = c.req.param('slug');
  const updated = await getDatabase(c.env).prepare(
    'UPDATE events SET click_count = click_count + 1 WHERE slug = ? RETURNING click_count'
  )
    .bind(slug)
    .first<{ click_count: number }>();
  if (!updated) {
    return c.json({ error: 'Event not found' }, 404);
  }
  return c.json({ ok: true, click_count: updated.click_count });
});

app.post('/api/events/:slug/register', async (c) => {
  const slug = c.req.param('slug');
  const eventRow = await getDatabase(c.env).prepare('SELECT * FROM events WHERE slug = ?').bind(slug).first();
  if (!eventRow) {
    return c.json({ error: 'Event not found' }, 404);
  }
  const event = mapEventRow(eventRow as Record<string, unknown>);
  if (event.status === 'ARCHIVED') {
    return c.json({ error: 'This event has already been archived.' }, 400);
  }
  if (event.registered_count >= event.capacity) {
    return c.json({ error: 'Capacity full for this event.' }, 409);
  }

  let body: {
    name?: string;
    handle?: string;
    email?: string;
    track?: string;
    github_url?: string;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const name = (body.name || '').trim();
  const handle = (body.handle || '').trim().replace(/^@/, '');
  const email = (body.email || '').trim().toLowerCase();
  const track = (body.track || event.tracks[0]?.code || 'MAIN').trim();
  const githubUrl = (body.github_url || '').trim();

  if (name.length < 2 || handle.length < 2 || !email.includes('@')) {
    return c.json({ error: 'Valid name, handle, and email are required.' }, 400);
  }

  const existing = await getDatabase(c.env).prepare(
    'SELECT * FROM event_registrations WHERE event_id = ? AND email = ?'
  )
    .bind(event.id, email)
    .first();

  if (existing) {
    return c.json({
      registration: mapRegistrationRow(existing as Record<string, unknown>),
      alreadyRegistered: true,
      eventTitle: event.title,
      serialId: event.serial_id,
    });
  }

  const passCode = `CPH-${crypto.randomUUID().slice(0, 4).toUpperCase()}-${Math.floor(
    100 + Math.random() * 900
  )}`;
  const regId = `reg-${crypto.randomUUID().slice(0, 10)}`;
  const now = new Date().toISOString();

  await getDatabase(c.env).prepare(
    `INSERT INTO event_registrations (id, event_id, pass_code, name, handle, email, track, github_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(regId, event.id, passCode, name, handle, email, track, githubUrl, now)
    .run();

  await getDatabase(c.env).prepare(
    'UPDATE events SET registered_count = registered_count + 1, updated_at = ? WHERE id = ?'
  )
    .bind(now, event.id)
    .run();

  return c.json(
    {
      registration: {
        id: regId,
        event_id: event.id,
        pass_code: passCode,
        name,
        handle,
        email,
        track,
        github_url: githubUrl,
        created_at: now,
      },
      alreadyRegistered: false,
      eventTitle: event.title,
      serialId: event.serial_id,
    },
    201
  );
});

app.get('/api/team', async (c) => {
  const { results } = await getDatabase(c.env).prepare(
    'SELECT * FROM team_members ORDER BY order_index ASC'
  ).all();
  return c.json({
    members: (results || []).map((r) => mapTeamRow(r as Record<string, unknown>)),
  });
});

app.get('/api/broadcast/active', async (c) => {
  const row = await getDatabase(c.env).prepare(
    'SELECT * FROM broadcasts WHERE active = 1 ORDER BY created_at DESC LIMIT 1'
  ).first();
  return c.json({
    broadcast: row ? mapBroadcastRow(row as Record<string, unknown>) : null,
  });
});

app.get('/api/hall-of-fame', async (c) => {
  const { results } = await getDatabase(c.env).prepare(
    'SELECT * FROM hall_of_fame ORDER BY solved_at DESC LIMIT 25'
  ).all();
  return c.json({
    entries: (results || []).map((r) => mapHofRow(r as Record<string, unknown>)),
  });
});

app.get('/api/challenge/hint', (c) => {
  return c.json({
    challenge: 'ROOT_ACCESS_HANDSHAKE',
    fragments: [
      '01 // HTTP Header X-Codephoria-Cipher-Part1 (Base64)',
      '02 // DevTools Console SYS_TRACE_02 (Base64)',
      '03 // DOM meta[name="cph-key-fragment"] (underscore-delimited ASCII hex)',
    ],
    command: 'Run `sudo unlock <assembled_flag>` inside the interactive shell (Cmd/Ctrl+K or ~)',
  });
});

app.post('/api/challenge/verify', async (c) => {
  let body: { flag?: string; handle?: string; tagline?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const submitted = (body.flag || '').trim();
  if (submitted !== CTF_EXPECTED_FLAG) {
    return c.json({ unlocked: false, error: 'ACCESS DENIED: Invalid cipher signature.' }, 403);
  }

  const signature = `ROOT-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

  if (body.handle && body.handle.trim().length >= 2) {
    const cleanHandle = body.handle.trim().slice(0, 28);
    const cleanTagline = (body.tagline || 'unlocked root access').trim().slice(0, 80);
    const now = new Date().toISOString();
    await getDatabase(c.env).prepare(
      `INSERT INTO hall_of_fame (id, handle, tagline, solved_at, node_signature)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(handle) DO UPDATE SET tagline = excluded.tagline, solved_at = excluded.solved_at`
    )
      .bind(`hof-${crypto.randomUUID().slice(0, 8)}`, cleanHandle, cleanTagline, now, signature)
      .run();
  }

  return c.json({
    unlocked: true,
    clearance: 'ROOT',
    signature,
    message: 'ROOT ACCESS GRANTED. Theme unlocked and Hall of Fame synced.',
  });
});

app.post('/api/auth/login', async (c) => {
  let body: { username?: string; password?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const username = (body.username || '').trim().toLowerCase();
  const password = body.password || '';
  if (!username || !password) {
    return c.json({ error: 'Username and password required' }, 400);
  }

  const row = await getDatabase(c.env).prepare('SELECT * FROM admin_users WHERE username = ?')
    .bind(username)
    .first<Record<string, unknown>>();

  if (!row || !(await verifyPassword(password, String(row.password_hash)))) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  const user: AdminUserPublic = {
    id: String(row.id),
    username: String(row.username),
    display_name: String(row.display_name),
    role: String(row.role) as AdminRole,
  };

  const token = await signSessionToken(user, getAuthSecret(c.env));
  const isHttps = c.req.url.startsWith('https://');
  c.header('Set-Cookie', createSessionCookieHeader(token, isHttps));

  return c.json({ authenticated: true, user });
});

app.post('/api/auth/logout', (c) => {
  const isHttps = c.req.url.startsWith('https://');
  c.header('Set-Cookie', clearSessionCookieHeader(isHttps));
  return c.json({ ok: true });
});

app.get('/api/auth/me', async (c) => {
  const payload = await getSessionUser(c);
  if (!payload) {
    return c.json({ authenticated: false, user: null });
  }
  return c.json({
    authenticated: true,
    user: {
      id: payload.sub,
      username: payload.username,
      display_name: payload.display_name,
      role: payload.role,
    },
  });
});

app.use('/api/admin/*', async (c, next) => {
  const user = await getSessionUser(c);
  if (!user) {
    return c.json({ error: 'Authentication required' }, 401);
  }
  c.set('adminUser', user);
  await next();
});

app.get('/api/admin/overview', async (c) => {
  const connectedNodes = await getLiveCount(c.env);
  const eventsRes = await getDatabase(c.env).prepare(
    'SELECT * FROM events ORDER BY created_at DESC'
  ).all();
  const regsRes = await getDatabase(c.env).prepare(
    `SELECT r.*, e.title as event_title, e.serial_id as event_serial
     FROM event_registrations r
     LEFT JOIN events e ON r.event_id = e.id
     ORDER BY r.created_at DESC
     LIMIT 30`
  ).all();
  const broadcastRow = await getDatabase(c.env).prepare(
    'SELECT * FROM broadcasts WHERE active = 1 ORDER BY created_at DESC LIMIT 1'
  ).first();
  const webhooksRes = await getDatabase(c.env).prepare('SELECT * FROM webhooks').all();
  const logsRes = await getDatabase(c.env).prepare(
    'SELECT * FROM webhook_logs ORDER BY created_at DESC LIMIT 15'
  ).all();
  const hofCount = await getDatabase(c.env).prepare('SELECT COUNT(*) as cnt FROM hall_of_fame').first<{
    cnt: number;
  }>();

  const events = (eventsRes.results || []).map((r) => mapEventRow(r as Record<string, unknown>));
  const totalClicks = events.reduce((acc, e) => acc + e.click_count, 0);
  const totalRegistered = events.reduce((acc, e) => acc + e.registered_count, 0);

  return c.json({
    connectedNodes,
    totalClicks,
    totalRegistered,
    hofCount: hofCount?.cnt ?? 0,
    events,
    registrations: regsRes.results || [],
    broadcast: broadcastRow ? mapBroadcastRow(broadcastRow as Record<string, unknown>) : null,
    webhooks: (webhooksRes.results || []).map((r) => mapWebhookRow(r as Record<string, unknown>)),
    webhookLogs: (logsRes.results || []).map((r) => mapWebhookLogRow(r as Record<string, unknown>)),
  });
});

app.post('/api/admin/events', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER', 'OPERATOR'])) {
    return c.json({ error: 'Insufficient role clearance' }, 403);
  }

  let body: {
    title?: string;
    slug?: string;
    subtitle?: string;
    description?: string;
    domain?: EventDomain;
    status?: EventStatus;
    starts_at?: string;
    ends_at?: string;
    location?: string;
    format?: string;
    capacity?: number;
    accent_hex?: string;
    shader_preset?: ShaderPreset;
    glitch_intensity?: number;
    featured?: boolean;
    notify_webhooks?: boolean;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  const title = (body.title || '').trim();
  if (title.length < 3) {
    return c.json({ error: 'Event title must be at least 3 characters' }, 400);
  }

  const slug = (
    body.slug ||
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  ).slice(0, 64);

  const countRow = await getDatabase(c.env).prepare('SELECT COUNT(*) as cnt FROM events').first<{
    cnt: number;
  }>();
  const nextNum = String((countRow?.cnt ?? 0) + 1).padStart(3, '0');
  const serialId = `CPH-${nextNum}`;
  const id = `evt-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  const startsAt = body.starts_at || new Date(Date.now() + 7 * 86400_000).toISOString();
  const endsAt = body.ends_at || new Date(Date.parse(startsAt) + 6 * 3600_000).toISOString();

  const newEvent: CodephoriaEvent = {
    id,
    serial_id: serialId,
    slug,
    title,
    subtitle: (body.subtitle || 'Live interactive engineering session.').trim(),
    description: (
      body.description ||
      'Hands-on build session organized by the Codephoria collective.'
    ).trim(),
    domain: body.domain || 'Hackathon',
    status: body.status || 'UPCOMING',
    starts_at: startsAt,
    ends_at: endsAt,
    location: (body.location || 'Bengaluru · Hybrid').trim(),
    format: (body.format || 'Live Workshop').trim(),
    capacity: Math.max(10, Number(body.capacity) || 80),
    registered_count: 0,
    click_count: 0,
    accent_hex: body.accent_hex || '#8B5CF6',
    shader_preset: body.shader_preset || 'wireframe',
    glitch_intensity: Math.max(0, Math.min(1, Number(body.glitch_intensity ?? 0.3))),
    schedule: [
      { time: 'T+00:00', label: 'Briefing & Setup', detail: 'Architecture walkthrough and tooling check.' },
      { time: 'T+01:30', label: 'Build Sprint', detail: 'Hands-on implementation and mentor pairing.' },
      { time: 'T+04:30', label: 'Live Demo & Debrief', detail: 'Shipped artifacts review.' },
    ],
    tracks: [
      { code: 'TRK-01', name: 'Core Track', summary: 'Primary engineering challenge and deliverable.' },
    ],
    prerequisites: ['Laptop with Git + runtime installed'],
    registration_url: null,
    featured: Boolean(body.featured),
    created_at: now,
    updated_at: now,
  };

  try {
    await getDatabase(c.env).prepare(
      `INSERT INTO events (
        id, serial_id, slug, title, subtitle, description, domain, status,
        starts_at, ends_at, location, format, capacity, registered_count,
        click_count, accent_hex, shader_preset, glitch_intensity,
        schedule_json, tracks_json, prerequisites_json, featured, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        newEvent.id,
        newEvent.serial_id,
        newEvent.slug,
        newEvent.title,
        newEvent.subtitle,
        newEvent.description,
        newEvent.domain,
        newEvent.status,
        newEvent.starts_at,
        newEvent.ends_at,
        newEvent.location,
        newEvent.format,
        newEvent.capacity,
        0,
        0,
        newEvent.accent_hex,
        newEvent.shader_preset,
        newEvent.glitch_intensity,
        JSON.stringify(newEvent.schedule),
        JSON.stringify(newEvent.tracks),
        JSON.stringify(newEvent.prerequisites),
        newEvent.featured ? 1 : 0,
        now,
        now
      )
      .run();
  } catch {
    return c.json({ error: 'Slug already exists. Pick a unique slug.' }, 409);
  }

  if (body.notify_webhooks) {
    await dispatchWebhooksForEvent(c.env, newEvent);
  }

  return c.json({ event: newEvent }, 201);
});

app.patch('/api/admin/events/:id', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER', 'OPERATOR'])) {
    return c.json({ error: 'Insufficient role clearance' }, 403);
  }
  const id = c.req.param('id');
  const existing = await getDatabase(c.env).prepare('SELECT * FROM events WHERE id = ?').bind(id).first();
  if (!existing) {
    return c.json({ error: 'Event not found' }, 404);
  }

  const body = (await c.req.json()) as Partial<CodephoriaEvent>;
  const now = new Date().toISOString();

  await getDatabase(c.env).prepare(
    `UPDATE events SET
      title = COALESCE(?, title),
      subtitle = COALESCE(?, subtitle),
      description = COALESCE(?, description),
      domain = COALESCE(?, domain),
      status = COALESCE(?, status),
      capacity = COALESCE(?, capacity),
      accent_hex = COALESCE(?, accent_hex),
      shader_preset = COALESCE(?, shader_preset),
      glitch_intensity = COALESCE(?, glitch_intensity),
      updated_at = ?
     WHERE id = ?`
  )
    .bind(
      body.title ?? null,
      body.subtitle ?? null,
      body.description ?? null,
      body.domain ?? null,
      body.status ?? null,
      body.capacity ?? null,
      body.accent_hex ?? null,
      body.shader_preset ?? null,
      body.glitch_intensity ?? null,
      now,
      id
    )
    .run();

  const updated = await getDatabase(c.env).prepare('SELECT * FROM events WHERE id = ?').bind(id).first();
  return c.json({ event: mapEventRow(updated as Record<string, unknown>) });
});

app.delete('/api/admin/events/:id', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER'])) {
    return c.json({ error: 'COMMANDER clearance required to delete events' }, 403);
  }
  const id = c.req.param('id');
  await getDatabase(c.env).prepare('DELETE FROM events WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

app.post('/api/admin/broadcast', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER', 'OPERATOR'])) {
    return c.json({ error: 'Insufficient role clearance' }, 403);
  }

  const body = (await c.req.json()) as {
    active?: boolean;
    level?: BroadcastLevel;
    title?: string;
    message?: string;
    cta_label?: string;
    cta_href?: string;
  };

  await getDatabase(c.env).prepare('UPDATE broadcasts SET active = 0 WHERE active = 1').run();

  if (body.active === false) {
    const recipients = await pushBroadcastToDO(c.env, null);
    return c.json({ broadcast: null, recipients });
  }

  const broadcast: BroadcastState = {
    id: `brd-${crypto.randomUUID().slice(0, 8)}`,
    level: body.level || 'ELEVATED',
    title: (body.title || 'Announcement').trim(),
    message: (body.message || 'Live update across Codephoria.').trim(),
    cta_label: body.cta_label?.trim() || null,
    cta_href: body.cta_href?.trim() || null,
    active: true,
    created_by: user.username,
    created_at: new Date().toISOString(),
  };

  await getDatabase(c.env).prepare(
    `INSERT INTO broadcasts (id, level, title, message, cta_label, cta_href, active, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
  )
    .bind(
      broadcast.id,
      broadcast.level,
      broadcast.title,
      broadcast.message,
      broadcast.cta_label,
      broadcast.cta_href,
      broadcast.created_by,
      broadcast.created_at
    )
    .run();

  const recipients = await pushBroadcastToDO(c.env, broadcast);
  return c.json({ broadcast, recipients });
});

app.post('/api/admin/webhooks', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER', 'OPERATOR'])) {
    return c.json({ error: 'Insufficient role clearance' }, 403);
  }
  const body = (await c.req.json()) as {
    name?: string;
    provider?: 'discord' | 'slack' | 'custom';
    url?: string;
  };
  if (!body.name || !body.url) {
    return c.json({ error: 'Webhook name and URL required' }, 400);
  }
  const id = `wh-${crypto.randomUUID().slice(0, 8)}`;
  await getDatabase(c.env).prepare(
    `INSERT INTO webhooks (id, name, provider, url, enabled) VALUES (?, ?, ?, ?, 1)`
  )
    .bind(id, body.name.trim(), body.provider || 'discord', body.url.trim())
    .run();
  return c.json({ ok: true, id }, 201);
});

app.delete('/api/admin/webhooks/:id', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER', 'OPERATOR'])) {
    return c.json({ error: 'Insufficient role clearance' }, 403);
  }
  await getDatabase(c.env).prepare('DELETE FROM webhooks WHERE id = ?').bind(c.req.param('id')).run();
  return c.json({ ok: true });
});

app.post('/api/admin/webhooks/test', async (c) => {
  const user = c.get('adminUser');
  if (!user || !isAllowedRole(user.role, ['COMMANDER', 'OPERATOR'])) {
    return c.json({ error: 'Insufficient role clearance' }, 403);
  }
  const body = (await c.req.json()) as {
    title?: string;
    subtitle?: string;
    domain?: EventDomain;
    status?: EventStatus;
    accent_hex?: string;
  };
  await dispatchWebhooksForEvent(c.env, {
    serial_id: 'CPH-TEST',
    slug: 'test-signal',
    title: body.title || 'Test Webhook Signal',
    subtitle: body.subtitle || 'Verifying outbound webhook payload formatting.',
    domain: body.domain || 'Hackathon',
    status: body.status || 'LIVE',
    accent_hex: body.accent_hex || '#8B5CF6',
  });
  const logsRes = await getDatabase(c.env).prepare(
    'SELECT * FROM webhook_logs ORDER BY created_at DESC LIMIT 15'
  ).all();
  return c.json({
    ok: true,
    webhookLogs: (logsRes.results || []).map((r) => mapWebhookLogRow(r as Record<string, unknown>)),
  });
});

app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.notFound();
});

export default app;
