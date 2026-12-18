import type {
  BroadcastState,
  CodephoriaEvent,
  EventDomain,
  EventRegistration,
  EventScheduleItem,
  EventStatus,
  EventTrackItem,
  HallOfFameEntry,
  ShaderPreset,
  TeamDomain,
  TeamMember,
  TeamProject,
  WebhookConfig,
  WebhookLogEntry,
} from '../shared/types';

export function mapEventRow(row: Record<string, unknown>): CodephoriaEvent {
  return {
    id: String(row.id),
    serial_id: String(row.serial_id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle),
    description: String(row.description),
    domain: String(row.domain) as EventDomain,
    status: String(row.status) as EventStatus,
    starts_at: String(row.starts_at),
    ends_at: String(row.ends_at),
    location: String(row.location),
    format: String(row.format),
    capacity: Number(row.capacity),
    registered_count: Number(row.registered_count),
    click_count: Number(row.click_count),
    accent_hex: String(row.accent_hex),
    shader_preset: String(row.shader_preset) as ShaderPreset,
    glitch_intensity: Number(row.glitch_intensity),
    schedule: JSON.parse(String(row.schedule_json || '[]')) as EventScheduleItem[],
    tracks: JSON.parse(String(row.tracks_json || '[]')) as EventTrackItem[],
    prerequisites: JSON.parse(String(row.prerequisites_json || '[]')) as string[],
    registration_url: row.registration_url ? String(row.registration_url) : null,
    featured: Boolean(row.featured),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function mapTeamRow(row: Record<string, unknown>): TeamMember {
  return {
    id: String(row.id),
    handle: String(row.handle),
    name: String(row.name),
    role: String(row.role),
    primary_domain: String(row.primary_domain) as TeamDomain,
    domains: JSON.parse(String(row.domains_json || '[]')) as TeamDomain[],
    stack: JSON.parse(String(row.stack_json || '[]')) as string[],
    bio: String(row.bio),
    commits_90d: Number(row.commits_90d),
    projects: JSON.parse(String(row.projects_json || '[]')) as TeamProject[],
    avatar_seed: String(row.avatar_seed),
    is_core: Boolean(row.is_core),
    order_index: Number(row.order_index),
  };
}

export function mapBroadcastRow(row: Record<string, unknown>): BroadcastState {
  return {
    id: String(row.id),
    level: String(row.level) as BroadcastState['level'],
    title: String(row.title),
    message: String(row.message),
    cta_label: row.cta_label ? String(row.cta_label) : null,
    cta_href: row.cta_href ? String(row.cta_href) : null,
    active: Boolean(row.active),
    created_by: String(row.created_by),
    created_at: String(row.created_at),
  };
}

export function mapHofRow(row: Record<string, unknown>): HallOfFameEntry {
  return {
    id: String(row.id),
    handle: String(row.handle),
    tagline: String(row.tagline),
    solved_at: String(row.solved_at),
    node_signature: String(row.node_signature),
  };
}

export function mapRegistrationRow(row: Record<string, unknown>): EventRegistration {
  return {
    id: String(row.id),
    event_id: String(row.event_id),
    pass_code: String(row.pass_code),
    name: String(row.name),
    handle: String(row.handle),
    email: String(row.email),
    track: String(row.track),
    github_url: String(row.github_url || ''),
    created_at: String(row.created_at),
  };
}

export function mapWebhookRow(row: Record<string, unknown>): WebhookConfig {
  return {
    id: String(row.id),
    name: String(row.name),
    provider: String(row.provider) as WebhookConfig['provider'],
    url: String(row.url),
    enabled: Boolean(row.enabled),
    last_status: row.last_status !== null && row.last_status !== undefined ? Number(row.last_status) : null,
    last_triggered_at: row.last_triggered_at ? String(row.last_triggered_at) : null,
  };
}

export function mapWebhookLogRow(row: Record<string, unknown>): WebhookLogEntry {
  return {
    id: String(row.id),
    webhook_id: row.webhook_id ? String(row.webhook_id) : null,
    event_title: String(row.event_title),
    provider: String(row.provider),
    status_code: Number(row.status_code),
    payload_preview: String(row.payload_preview),
    created_at: String(row.created_at),
  };
}
