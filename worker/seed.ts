import { hashPassword } from './auth';

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    serial_id TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    description TEXT NOT NULL,
    domain TEXT NOT NULL,
    status TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    location TEXT NOT NULL,
    format TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    registered_count INTEGER NOT NULL DEFAULT 0,
    click_count INTEGER NOT NULL DEFAULT 0,
    accent_hex TEXT NOT NULL,
    shader_preset TEXT NOT NULL,
    glitch_intensity REAL NOT NULL DEFAULT 0.35,
    schedule_json TEXT NOT NULL,
    tracks_json TEXT NOT NULL,
    prerequisites_json TEXT NOT NULL,
    registration_url TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS event_registrations (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL,
    pass_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    handle TEXT NOT NULL,
    email TEXT NOT NULL,
    track TEXT NOT NULL,
    github_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    UNIQUE(event_id, email)
  )`,
  `CREATE TABLE IF NOT EXISTS team_members (
    id TEXT PRIMARY KEY,
    handle TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    primary_domain TEXT NOT NULL,
    domains_json TEXT NOT NULL,
    stack_json TEXT NOT NULL,
    bio TEXT NOT NULL,
    commits_90d INTEGER NOT NULL DEFAULT 0,
    projects_json TEXT NOT NULL,
    avatar_seed TEXT NOT NULL,
    is_core INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS broadcasts (
    id TEXT PRIMARY KEY,
    level TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    cta_label TEXT,
    cta_href TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS hall_of_fame (
    id TEXT PRIMARY KEY,
    handle TEXT UNIQUE NOT NULL,
    tagline TEXT NOT NULL,
    solved_at TEXT NOT NULL,
    node_signature TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS webhooks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    url TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    last_status INTEGER,
    last_triggered_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS webhook_logs (
    id TEXT PRIMARY KEY,
    webhook_id TEXT,
    event_title TEXT NOT NULL,
    provider TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    payload_preview TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
];

let initialized = false;
let initPromise: Promise<void> | null = null;

export async function ensureDatabaseReady(db: D1Database): Promise<void> {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    for (const stmt of SCHEMA_STATEMENTS) {
      await db.prepare(stmt).run();
    }

  // Safely add registration_url column on pre-existing local SQLite databases
  try {
    await db.prepare('ALTER TABLE events ADD COLUMN registration_url TEXT').run();
  } catch {
    // Column already exists
  }

  // Keep only real, active events (no placeholder mock events)
  await db
    .prepare(
      `DELETE FROM events WHERE id IN (
        'evt-blr-meetup',
        'evt-shader-foundry',
        'evt-zero-day-arena',
        'evt-edge-compiler',
        'evt-quantized-forge',
        'evt-vortex-protocol'
      )`
    )
    .run();

  const showdownRow = await db
    .prepare("SELECT registration_url, domain FROM events WHERE id = 'evt-sudo-showdown'")
    .first<{ registration_url?: string | null; domain?: string | null }>();
  const eventCount = await db.prepare('SELECT COUNT(*) as cnt FROM events').first<{ cnt: number }>();

  if (
    (eventCount?.cnt ?? 0) === 0 ||
    !showdownRow ||
    !showdownRow.registration_url ||
    showdownRow.domain !== 'CTF'
  ) {
    await db.prepare("DELETE FROM events WHERE id = 'evt-sudo-showdown'").run();
    await seedEvents(db);
  }

  const teamCount = await db.prepare('SELECT COUNT(*) as cnt FROM team_members').first<{ cnt: number }>();
  if ((teamCount?.cnt ?? 0) === 0) {
    await seedTeam(db);
  }

  const hofCount = await db.prepare('SELECT COUNT(*) as cnt FROM hall_of_fame').first<{ cnt: number }>();
  if ((hofCount?.cnt ?? 0) === 0) {
    await seedHallOfFame(db);
  }

  const adminCount = await db.prepare('SELECT COUNT(*) as cnt FROM admin_users').first<{ cnt: number }>();
  if ((adminCount?.cnt ?? 0) === 0) {
    await seedAdminUsers(db);
  }

  const webhookCount = await db.prepare('SELECT COUNT(*) as cnt FROM webhooks').first<{ cnt: number }>();
  if ((webhookCount?.cnt ?? 0) === 0) {
    await db
      .prepare(
        `INSERT INTO webhooks (id, name, provider, url, enabled, last_status, last_triggered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        'wh-discord-core',
        'Community Announcements Relay',
        'discord',
        'https://discord.com/api/webhooks/sandbox-preview-channel',
        1,
        204,
        '2026-12-18T08:30:00.000Z'
      )
      .run();
  }

  initialized = true;
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

async function seedEvents(db: D1Database): Promise<void> {
  const now = new Date().toISOString();
  const events = [
    {
      id: 'evt-sudo-showdown',
      serial_id: 'CPH-001',
      slug: 'sudo-showdown',
      title: 'Sudo Showdown 2026',
      subtitle:
        'An online Capture The Flag competition across Reverse Engineering, Web Exploitation, OSINT, and Cryptography.',
      description:
        'Sudo Showdown is an online Capture The Flag competition hosted by Codephoria and presented with Mitigata for student developers and security enthusiasts across Bengaluru and beyond. Challenges reward real hands-on debugging, binary inspection, and lateral thinking over automated shortcuts. Teams start in The Sprint (3.5 hrs), with the top 15 advancing to the 1.5-hour final round.',
      domain: 'CTF',
      status: 'LIVE',
      starts_at: '2026-12-23T12:30:00.000Z',
      ends_at: '2026-12-23T17:30:00.000Z',
      location: 'Online · Open to All Campuses',
      format: '5 Hrs · 2 Rounds · Online CTF',
      capacity: 500,
      registered_count: 342,
      click_count: 894,
      accent_hex: '#A855F7',
      shader_preset: 'crt',
      glitch_intensity: 0.24,
      schedule: [
        {
          time: 'T+00:00',
          label: 'Opening Briefing & ./ctf --init',
          detail: 'Keynote kick-off, platform ruleset, and challenge infrastructure unlock.',
        },
        {
          time: 'T+00:15 · 3.5h',
          label: 'Round 1 — The Sprint',
          detail: 'Every registered team competes across all four domains to climb the live leaderboard.',
        },
        {
          time: 'T+03:30 · 1.5h',
          label: 'Round 2 — The Showdown (Top 15)',
          detail: 'Top 15 teams from The Sprint advance to high-stakes multi-stage final challenges.',
        },
        {
          time: 'T+05:00',
          label: 'Finals Debrief & Writeups',
          detail: 'Official challenge walkthroughs, top team recognition, and hiring pipeline opt-in.',
        },
      ],
      tracks: [
        {
          code: '0x01',
          name: 'Reverse Engineering',
          summary: 'Pull apart compiled programs to uncover the logic and secrets hidden inside.',
        },
        {
          code: '0x02',
          name: 'Web Exploitation',
          summary: 'Find and exploit vulnerabilities in deliberately weak web applications.',
        },
        {
          code: '0x03',
          name: 'OSINT',
          summary: 'Hunt down answers from public sources: images, profiles, metadata, and records.',
        },
        {
          code: '0x04',
          name: 'Cryptography',
          summary: 'Break flawed ciphers, encodings, and keys to recover hidden messages.',
        },
      ],
      prerequisites: [
        'Laptop with Linux / WSL / macOS CLI tools',
        'Python, curl, Ghidra or GDB recommended',
        'Register via KonfHub',
      ],
      registration_url: 'https://konfhub.com/sudo-showdown',
      featured: 1,
    },
  ];

  for (const evt of events) {
    await db
      .prepare(
        `INSERT INTO events (
          id, serial_id, slug, title, subtitle, description, domain, status,
          starts_at, ends_at, location, format, capacity, registered_count,
          click_count, accent_hex, shader_preset, glitch_intensity,
          schedule_json, tracks_json, prerequisites_json, registration_url, featured, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        evt.id,
        evt.serial_id,
        evt.slug,
        evt.title,
        evt.subtitle,
        evt.description,
        evt.domain,
        evt.status,
        evt.starts_at,
        evt.ends_at,
        evt.location,
        evt.format,
        evt.capacity,
        evt.registered_count,
        evt.click_count,
        evt.accent_hex,
        evt.shader_preset,
        evt.glitch_intensity,
        JSON.stringify(evt.schedule),
        JSON.stringify(evt.tracks),
        JSON.stringify(evt.prerequisites),
        evt.registration_url,
        evt.featured,
        now,
        now
      )
      .run();
  }
}

async function seedTeam(db: D1Database): Promise<void> {
  const members = [
    {
      id: 'mem-kestrel',
      handle: 'kestrel',
      name: 'Aarav Mehta',
      role: 'Community Lead · Systems & Compilers',
      primary_domain: 'SYSTEMS',
      domains: ['SYSTEMS', 'INFRA'],
      stack: ['Rust', 'C++20', 'LLVM', 'WebAssembly', 'Linux'],
      bio: 'Organizes systems workshops and builds deterministic sandboxes. Loves low-level tooling and weekend build sprints.',
      commits_90d: 412,
      projects: [
        { name: 'Vortex-Wasm', summary: 'Zero-copy linear memory Wasm runtime', tag: 'RUST' },
        { name: 'EdgeKV', summary: 'Raft-backed SQLite state router', tag: 'SYSTEMS' },
      ],
      avatar_seed: 'kestrel-01',
      is_core: 1,
      order_index: 1,
    },
    {
      id: 'mem-nyx',
      handle: 'nyx_0x',
      name: 'Diya Nair',
      role: 'Security Lead · CTFs & AppSec',
      primary_domain: 'SECURITY',
      domains: ['SECURITY', 'SYSTEMS'],
      stack: ['Ghidra', 'eBPF', 'GDB', 'Python', 'Rust'],
      bio: 'Designs CTF challenges, runs binary exploitation clinics, and mentors student security teams across Bengaluru.',
      commits_90d: 368,
      projects: [
        { name: 'Showdown-Engine', summary: 'Challenge infrastructure for Sudo Showdown', tag: 'CTF' },
        { name: 'AuditKit', summary: 'Automated ELF & seccomp policy profiler', tag: 'SEC' },
      ],
      avatar_seed: 'nyx-02',
      is_core: 1,
      order_index: 2,
    },
    {
      id: 'mem-sora',
      handle: 'sora_glsl',
      name: 'Rohan Kulkarni',
      role: 'Creative Technologist · WebGL & Shaders',
      primary_domain: 'WEBGL',
      domains: ['WEBGL', 'AI/ML'],
      stack: ['GLSL', 'Three.js', 'WebGPU', 'TypeScript', 'GSAP'],
      bio: 'Hosts creative coding workshops and builds real-time shaders, interactive visuals, and web experiences.',
      commits_90d: 334,
      projects: [
        { name: 'ChromaField', summary: 'Fluid curl-noise particle engine in WebGPU', tag: 'WGSL' },
        { name: 'IsoForge', summary: 'Procedural isometric geometry compiler', tag: 'THREE' },
      ],
      avatar_seed: 'sora-03',
      is_core: 1,
      order_index: 3,
    },
    {
      id: 'mem-vega',
      handle: 'vega_ml',
      name: 'Ananya Verma',
      role: 'AI Lead · Applied ML & Tooling',
      primary_domain: 'AI/ML',
      domains: ['AI/ML', 'SYSTEMS'],
      stack: ['PyTorch', 'Triton', 'WebGPU', 'CUDA', 'Python'],
      bio: 'Leads applied AI paper-reading meetups, quantization clinics, and hackathon tracks on fast local inference.',
      commits_90d: 295,
      projects: [
        { name: 'TinySpec', summary: 'Browser-native draft-verify token engine', tag: 'ML' },
        { name: 'Pack4', summary: 'Compact quantization profiler for local models', tag: 'TRITON' },
      ],
      avatar_seed: 'vega-04',
      is_core: 1,
      order_index: 4,
    },
    {
      id: 'mem-cipher',
      handle: 'cipher_ops',
      name: 'Kabir Sen',
      role: 'Events & Infra · Real-Time & Crypto',
      primary_domain: 'INFRA',
      domains: ['INFRA', 'SECURITY'],
      stack: ['TypeScript', 'Hono', 'SQLite', 'WebCrypto', 'Docker'],
      bio: 'Keeps Codephoria hackathons, meetup check-ins, and CTF infrastructure running smoothly.',
      commits_90d: 319,
      projects: [
        { name: 'MeshHub', summary: 'Low-latency WebSocket presence broker', tag: 'INFRA' },
        { name: 'GateSign', summary: 'Zero-dependency WebCrypto HMAC guard', tag: 'CRYPTO' },
      ],
      avatar_seed: 'cipher-05',
      is_core: 1,
      order_index: 5,
    },
    {
      id: 'mem-lumen',
      handle: 'lumen_ui',
      name: 'Meera Iyer',
      role: 'Design & Community · Product & Meetups',
      primary_domain: 'WEBGL',
      domains: ['WEBGL', 'INFRA'],
      stack: ['React', 'Tailwind CSS', 'WebAudio', 'SVG', 'TypeScript'],
      bio: 'Shapes Codephoria visual identity, campus collaborations, and interactive design systems for community drops.',
      commits_90d: 274,
      projects: [
        { name: 'SynthTick', summary: 'Zero-asset Web Audio UI feedback library', tag: 'AUDIO' },
        { name: 'GridKit', summary: 'Precision design primitives for developer tools', tag: 'DESIGN' },
      ],
      avatar_seed: 'lumen-06',
      is_core: 1,
      order_index: 6,
    },
  ];

  for (const m of members) {
    await db
      .prepare(
        `INSERT INTO team_members (
          id, handle, name, role, primary_domain, domains_json, stack_json,
          bio, commits_90d, projects_json, avatar_seed, is_core, order_index
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        m.id,
        m.handle,
        m.name,
        m.role,
        m.primary_domain,
        JSON.stringify(m.domains),
        JSON.stringify(m.stack),
        m.bio,
        m.commits_90d,
        JSON.stringify(m.projects),
        m.avatar_seed,
        m.is_core,
        m.order_index
      )
      .run();
  }
}

async function seedHallOfFame(db: D1Database): Promise<void> {
  const entries = [
    {
      id: 'hof-1',
      handle: '0x_vortex',
      tagline: 'traced header fragments in 42s',
      solved_at: '2026-12-16T19:12:00.000Z',
      node_signature: 'ROOT-A91F',
    },
    {
      id: 'hof-2',
      handle: 'bitshift_ari',
      tagline: 'decoded the edge handshake cleanly',
      solved_at: '2026-12-17T21:44:00.000Z',
      node_signature: 'ROOT-3C8E',
    },
  ];
  for (const entry of entries) {
    await db
      .prepare(
        `INSERT INTO hall_of_fame (id, handle, tagline, solved_at, node_signature)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(entry.id, entry.handle, entry.tagline, entry.solved_at, entry.node_signature)
      .run();
  }
}

async function seedAdminUsers(db: D1Database): Promise<void> {
  const now = new Date().toISOString();
  const cmdHash = await hashPassword('codephoria-cmd-2026');
  const obsHash = await hashPassword('codephoria-obs-2026');

  await db
    .prepare(
      `INSERT INTO admin_users (id, username, display_name, role, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind('adm-1', 'commander', 'Core Commander', 'COMMANDER', cmdHash, now)
    .run();

  await db
    .prepare(
      `INSERT INTO admin_users (id, username, display_name, role, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind('adm-2', 'observer', 'Telemetry Observer', 'OBSERVER', obsHash, now)
    .run();
}
