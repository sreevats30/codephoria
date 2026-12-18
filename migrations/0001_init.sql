-- Codephoria Edge Database Schema (Cloudflare D1)

CREATE TABLE IF NOT EXISTS events (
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
);

CREATE TABLE IF NOT EXISTS event_registrations (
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
);

CREATE TABLE IF NOT EXISTS team_members (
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
);

CREATE TABLE IF NOT EXISTS broadcasts (
  id TEXT PRIMARY KEY,
  level TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  cta_label TEXT,
  cta_href TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS hall_of_fame (
  id TEXT PRIMARY KEY,
  handle TEXT UNIQUE NOT NULL,
  tagline TEXT NOT NULL,
  solved_at TEXT NOT NULL,
  node_signature TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhooks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  url TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  last_status INTEGER,
  last_triggered_at TEXT
);

CREATE TABLE IF NOT EXISTS webhook_logs (
  id TEXT PRIMARY KEY,
  webhook_id TEXT,
  event_title TEXT NOT NULL,
  provider TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  payload_preview TEXT NOT NULL,
  created_at TEXT NOT NULL
);
