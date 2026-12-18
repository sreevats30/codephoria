import type {
  AdminUserPublic,
  BroadcastLevel,
  BroadcastState,
  CodephoriaEvent,
  EventDomain,
  EventRegistration,
  EventStatus,
  HallOfFameEntry,
  ShaderPreset,
  TeamMember,
  WebhookConfig,
  WebhookLogEntry,
} from '../../shared/types';
import { FALLBACK_EVENTS, FALLBACK_HOF, FALLBACK_TEAM } from './fallbackData';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Expected JSON response (${res.status})`);
  }
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  handshake: () =>
    requestJson<{
      protocol: string;
      connectedNodes: number;
      broadcast: BroadcastState | null;
      serverTime: string;
      hintRoute: string;
    }>('/api/telemetry/handshake'),

  getEvents: async () => {
    try {
      return await requestJson<{ events: CodephoriaEvent[] }>('/api/events');
    } catch {
      return { events: FALLBACK_EVENTS };
    }
  },

  getEvent: async (slug: string) => {
    try {
      return await requestJson<{ event: CodephoriaEvent }>(`/api/events/${slug}`);
    } catch {
      const match = FALLBACK_EVENTS.find((e) => e.slug === slug);
      if (!match) throw new Error('Event not found');
      return { event: match };
    }
  },

  trackEventClick: (slug: string) =>
    requestJson<{ ok: boolean; click_count: number }>(`/api/events/${slug}/track`, {
      method: 'POST',
    }),

  registerForEvent: (
    slug: string,
    payload: {
      name: string;
      handle: string;
      email: string;
      track: string;
      github_url?: string;
    }
  ) =>
    requestJson<{
      registration: EventRegistration;
      alreadyRegistered: boolean;
      eventTitle: string;
      serialId: string;
    }>(`/api/events/${slug}/register`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTeam: async () => {
    try {
      return await requestJson<{ members: TeamMember[] }>('/api/team');
    } catch {
      return { members: FALLBACK_TEAM };
    }
  },

  getHallOfFame: async () => {
    try {
      return await requestJson<{ entries: HallOfFameEntry[] }>('/api/hall-of-fame');
    } catch {
      return { entries: FALLBACK_HOF };
    }
  },

  verifyChallenge: (payload: { flag: string; handle?: string; tagline?: string }) =>
    requestJson<{
      unlocked: boolean;
      clearance: string;
      signature: string;
      message: string;
    }>('/api/challenge/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  authMe: () => requestJson<{ authenticated: boolean; user: AdminUserPublic | null }>('/api/auth/me'),

  authLogin: (username: string, password: string) =>
    requestJson<{ authenticated: boolean; user: AdminUserPublic }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  authLogout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  adminOverview: () =>
    requestJson<{
      connectedNodes: number;
      totalClicks: number;
      totalRegistered: number;
      hofCount: number;
      events: CodephoriaEvent[];
      registrations: (EventRegistration & { event_title?: string; event_serial?: string })[];
      broadcast: BroadcastState | null;
      webhooks: WebhookConfig[];
      webhookLogs: WebhookLogEntry[];
    }>('/api/admin/overview'),

  adminCreateEvent: (payload: {
    title: string;
    slug?: string;
    subtitle: string;
    description: string;
    domain: EventDomain;
    status: EventStatus;
    starts_at?: string;
    ends_at?: string;
    location: string;
    format: string;
    capacity: number;
    accent_hex: string;
    shader_preset: ShaderPreset;
    glitch_intensity: number;
    featured?: boolean;
    notify_webhooks?: boolean;
  }) =>
    requestJson<{ event: CodephoriaEvent }>('/api/admin/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminDeleteEvent: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/events/${id}`, { method: 'DELETE' }),

  adminUpdateEvent: (id: string, payload: Partial<CodephoriaEvent>) =>
    requestJson<{ event: CodephoriaEvent }>(`/api/admin/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminSetBroadcast: (payload: {
    active: boolean;
    level?: BroadcastLevel;
    title?: string;
    message?: string;
    cta_label?: string;
    cta_href?: string;
  }) =>
    requestJson<{ broadcast: BroadcastState | null; recipients: number }>('/api/admin/broadcast', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminAddWebhook: (payload: { name: string; provider: 'discord' | 'slack' | 'custom'; url: string }) =>
    requestJson<{ ok: boolean; id: string }>('/api/admin/webhooks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminDeleteWebhook: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/webhooks/${id}`, { method: 'DELETE' }),

  adminTestWebhook: (payload?: {
    title?: string;
    subtitle?: string;
    domain?: EventDomain;
    status?: EventStatus;
    accent_hex?: string;
  }) =>
    requestJson<{ ok: boolean; webhookLogs: WebhookLogEntry[] }>('/api/admin/webhooks/test', {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),
};
