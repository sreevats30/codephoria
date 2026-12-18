export type EventDomain = 'Hackathon' | 'CTF' | 'Tech Talk' | 'Project Mentorship';
export type EventStatus = 'LIVE' | 'UPCOMING' | 'ARCHIVED';
export type ShaderPreset = 'wireframe' | 'crt' | 'particle_grid' | 'fluid';
export type TeamDomain = 'SECURITY' | 'SYSTEMS' | 'WEBGL' | 'AI/ML' | 'INFRA';
export type BroadcastLevel = 'NOMINAL' | 'ELEVATED' | 'TAKEOVER';
export type AdminRole = 'COMMANDER' | 'OPERATOR' | 'OBSERVER';
export type VisualTheme = 'default' | 'cryo' | 'root';

export interface EventScheduleItem {
  time: string;
  label: string;
  detail: string;
}

export interface EventTrackItem {
  code: string;
  name: string;
  summary: string;
}

export interface CodephoriaEvent {
  id: string;
  serial_id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  domain: EventDomain;
  status: EventStatus;
  starts_at: string;
  ends_at: string;
  location: string;
  format: string;
  capacity: number;
  registered_count: number;
  click_count: number;
  accent_hex: string;
  shader_preset: ShaderPreset;
  glitch_intensity: number;
  schedule: EventScheduleItem[];
  tracks: EventTrackItem[];
  prerequisites: string[];
  registration_url?: string | null;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  pass_code: string;
  name: string;
  handle: string;
  email: string;
  track: string;
  github_url: string;
  created_at: string;
}

export interface TeamProject {
  name: string;
  summary: string;
  tag: string;
}

export interface TeamMember {
  id: string;
  handle: string;
  name: string;
  role: string;
  primary_domain: TeamDomain;
  domains: TeamDomain[];
  stack: string[];
  bio: string;
  commits_90d: number;
  projects: TeamProject[];
  avatar_seed: string;
  is_core: boolean;
  order_index: number;
}

export interface BroadcastState {
  id: string;
  level: BroadcastLevel;
  title: string;
  message: string;
  cta_label?: string | null;
  cta_href?: string | null;
  active: boolean;
  created_by: string;
  created_at: string;
}

export interface HallOfFameEntry {
  id: string;
  handle: string;
  tagline: string;
  solved_at: string;
  node_signature: string;
}

export interface AdminUserPublic {
  id: string;
  username: string;
  display_name: string;
  role: AdminRole;
}

export interface WebhookConfig {
  id: string;
  name: string;
  provider: 'discord' | 'slack' | 'custom';
  url: string;
  enabled: boolean;
  last_status: number | null;
  last_triggered_at: string | null;
}

export interface WebhookLogEntry {
  id: string;
  webhook_id: string | null;
  event_title: string;
  provider: string;
  status_code: number;
  payload_preview: string;
  created_at: string;
}

export interface LivePeerCursor {
  nodeId: string;
  x: number;
  y: number;
  route: string;
  accent: string;
  updatedAt: number;
}

export type WsIncomingMessage =
  | {
      type: 'welcome';
      nodeId: string;
      connectedCount: number;
      peers: LivePeerCursor[];
      broadcast: BroadcastState | null;
    }
  | {
      type: 'presence_update';
      connectedCount: number;
      peers: LivePeerCursor[];
    }
  | {
      type: 'cursor_move';
      peer: LivePeerCursor;
    }
  | {
      type: 'peer_left';
      nodeId: string;
      connectedCount: number;
    }
  | {
      type: 'broadcast';
      broadcast: BroadcastState | null;
    };
