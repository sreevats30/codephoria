import React, { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  Radio,
  Plus,
  Send,
  Trash2,
  LogOut,
  Users,
  MousePointerClick,
  Activity,
  Webhook,
} from 'lucide-react';
import type {
  AdminUserPublic,
  BroadcastLevel,
  BroadcastState,
  CodephoriaEvent,
  EventDomain,
  EventRegistration,
  EventStatus,
  ShaderPreset,
  WebhookConfig,
  WebhookLogEntry,
} from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { HolographicPassCard } from '../components/events/HolographicPassCard';
import { ShaderBackdropCanvas } from '../components/webgl/ShaderBackdropCanvas';

const ACCENT_SWATCHES = ['#8B5CF6', '#A855F7', '#D946EF', '#22D3EE', '#38BDF8', '#10B981'];

export function AdminPage() {
  const [user, setUser] = useState<AdminUserPublic | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Overview state
  const [connectedNodes, setConnectedNodes] = useState(1);
  const [totalClicks, setTotalClicks] = useState(0);
  const [totalRegistered, setTotalRegistered] = useState(0);
  const [hofCount, setHofCount] = useState(0);
  const [events, setEvents] = useState<CodephoriaEvent[]>([]);
  const [registrations, setRegistrations] = useState<
    (EventRegistration & { event_title?: string; event_serial?: string })[]
  >([]);
  const [activeBroadcast, setActiveBroadcast] = useState<BroadcastState | null>(null);
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<WebhookLogEntry[]>([]);

  // Broadcast controls
  const [bLevel, setBLevel] = useState<BroadcastLevel>('ELEVATED');
  const [bTitle, setBTitle] = useState('LIVE MISSION DISPATCH');
  const [bMessage, setBMessage] = useState('New Codephoria drop slots just opened in the registry.');
  const [bCtaLabel, setBCtaLabel] = useState('VIEW DROPS');
  const [bCtaHref, setBCtaHref] = useState('/events');
  const [bStatusMsg, setBStatusMsg] = useState('');

  // Event Forge + Live Preview state
  const [fTitle, setFTitle] = useState('Zero-Latency WebGPU Workshop');
  const [fSubtitle, setFSubtitle] = useState(
    'Compute shaders, SDF instancing, and real-time GPU telemetry.'
  );
  const [fDescription, setFDescription] = useState(
    'Hands-on graphics architecture session hosted live by the Codephoria creative systems crew.'
  );
  const [fDomain, setFDomain] = useState<EventDomain>('Hackathon');
  const [fStatus, setFStatus] = useState<EventStatus>('UPCOMING');
  const [fLocation, setFLocation] = useState('Studio Lab 02 // Hybrid');
  const [fFormat, setFFormat] = useState('4-Hr Live Lab');
  const [fCapacity, setFCapacity] = useState(80);
  const [fAccent, setFAccent] = useState('#8B5CF6');
  const [fShader, setFShader] = useState<ShaderPreset>('fluid');
  const [fGlitch, setFGlitch] = useState(0.3);
  const [fNotifyWebhooks, setFNotifyWebhooks] = useState(true);
  const [forgeStatus, setForgeStatus] = useState('');

  // Webhook add form
  const [whName, setWhName] = useState('');
  const [whProvider, setWhProvider] = useState<'discord' | 'slack' | 'custom'>('discord');
  const [whUrl, setWhUrl] = useState('');

  const [tab, setTab] = useState<'forge' | 'telemetry' | 'webhooks'>('forge');

  const loadOverview = useCallback(async () => {
    try {
      const data = await api.adminOverview();
      setConnectedNodes(data.connectedNodes);
      setTotalClicks(data.totalClicks);
      setTotalRegistered(data.totalRegistered);
      setHofCount(data.hofCount);
      setEvents(data.events);
      setRegistrations(data.registrations);
      setActiveBroadcast(data.broadcast);
      setWebhooks(data.webhooks);
      setWebhookLogs(data.webhookLogs);
    } catch {
      // ignore if session expired
    }
  }, []);

  useEffect(() => {
    api
      .authMe()
      .then((res) => {
        if (res.authenticated && res.user) {
          setUser(res.user);
          loadOverview();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    audioEngine.playClick();
    try {
      const res = await api.authLogin(username, password);
      setUser(res.user);
      audioEngine.playCipherLock();
      loadOverview();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const handleLogout = async () => {
    audioEngine.playClick();
    await api.authLogout();
    setUser(null);
  };

  const canWrite = user?.role === 'COMMANDER' || user?.role === 'OPERATOR';

  const handleBroadcast = async (engage: boolean) => {
    if (!canWrite) return;
    audioEngine.playClick();
    setBStatusMsg('');
    try {
      const res = await api.adminSetBroadcast({
        active: engage,
        level: bLevel,
        title: bTitle,
        message: bMessage,
        cta_label: bCtaLabel,
        cta_href: bCtaHref,
      });
      setActiveBroadcast(res.broadcast);
      setBStatusMsg(
        engage
          ? `LIVE BROADCAST PUSHED TO ${res.recipients} ACTIVE WEBSOCKET NODES`
          : `BROADCAST CLEARED ACROSS ${res.recipients} NODES`
      );
    } catch (err) {
      setBStatusMsg(err instanceof Error ? err.message : 'Failed to update broadcast');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    audioEngine.playClick();
    setForgeStatus('');
    try {
      const res = await api.adminCreateEvent({
        title: fTitle,
        subtitle: fSubtitle,
        description: fDescription,
        domain: fDomain,
        status: fStatus,
        location: fLocation,
        format: fFormat,
        capacity: fCapacity,
        accent_hex: fAccent,
        shader_preset: fShader,
        glitch_intensity: fGlitch,
        notify_webhooks: fNotifyWebhooks,
      });
      audioEngine.playCipherLock();
      setForgeStatus(`DEPLOYED ${res.event.serial_id} -> /events/${res.event.slug}`);
      loadOverview();
    } catch (err) {
      setForgeStatus(err instanceof Error ? err.message : 'Failed to deploy event');
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (user?.role !== 'COMMANDER') return;
    audioEngine.playClick();
    await api.adminDeleteEvent(id);
    loadOverview();
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    audioEngine.playClick();
    await api.adminAddWebhook({ name: whName, provider: whProvider, url: whUrl });
    setWhName('');
    setWhUrl('');
    loadOverview();
  };

  const handleTestWebhook = async () => {
    if (!canWrite) return;
    audioEngine.playClick();
    const res = await api.adminTestWebhook({
      title: fTitle,
      subtitle: fSubtitle,
      domain: fDomain,
      status: fStatus,
      accent_hex: fAccent,
    });
    setWebhookLogs(res.webhookLogs);
  };

  if (checkingAuth) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 font-mono text-xs text-[var(--text-muted)]">
        VERIFYING SESSION CLEARANCE...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
        <div className="hud-panel w-full rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
            <Shield className="h-4 w-4" />
            <span>Organizer Access</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-white">
            Sign in
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Enter your organizer credentials to manage events and announcements.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Username
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white focus:border-violet-400/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-sm text-white focus:border-violet-400/50 focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {authError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-white py-2.5 text-xs font-semibold text-[#06050B] transition hover:bg-zinc-200"
            >
              Sign in
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Live preview event object for side-by-side Event Forge
  const previewEvent: CodephoriaEvent = {
    id: 'preview',
    serial_id: 'CPH-NEW',
    slug: 'preview-drop',
    title: fTitle || 'Untitled Engineering Drop',
    subtitle: fSubtitle || 'Live interactive session.',
    description: fDescription,
    domain: fDomain,
    status: fStatus,
    starts_at: new Date(Date.now() + 3 * 86400_000).toISOString(),
    ends_at: new Date(Date.now() + 4 * 86400_000).toISOString(),
    location: fLocation,
    format: fFormat,
    capacity: fCapacity,
    registered_count: Math.round(fCapacity * 0.35),
    click_count: 0,
    accent_hex: fAccent,
    shader_preset: fShader,
    glitch_intensity: fGlitch,
    schedule: [],
    tracks: [],
    prerequisites: [],
    featured: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="font-mono text-xs text-violet-300">
            Organizer Console
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[var(--text-primary)] sm:text-3xl">
            Operations &amp; Live Broadcasts
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-xs">
            <span className="text-[var(--text-muted)]">ROLE:</span>{' '}
            <span className="text-[var(--accent-telemetry)]">{user.role}</span>
            <span className="ml-2 text-[var(--text-secondary)]">({user.username})</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 font-mono text-xs text-[var(--text-secondary)] hover:border-white/25 hover:text-[var(--text-primary)]"
          >
            <LogOut className="h-3.5 w-3.5" /> LOGOUT
          </button>
        </div>
      </div>

      {/* Telemetry KPI Strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'LIVE WS NODES', value: connectedNodes, icon: Activity, color: 'text-cyan-300' },
          { label: 'TOTAL PASSES CLAIMED', value: totalRegistered, icon: Users, color: 'text-violet-300' },
          { label: 'EVENT CLICK HEAT', value: totalClicks, icon: MousePointerClick, color: 'text-fuchsia-300' },
          { label: 'ROOT HOF SOLVERS', value: hofCount, icon: Shield, color: 'text-amber-300' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="hud-panel rounded-xl p-4">
              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>{kpi.label}</span>
                <Icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              <div className="mt-2 font-display text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live WebSocket Broadcast Control */}
      <div className="hud-panel relative mt-6 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent-telemetry)]">
            <Radio className="h-4 w-4" />
            <span>SITE-WIDE WEBSOCKET DEFCON BROADCAST (ZERO-REFRESH PUSH)</span>
          </div>
          <span
            className={`rounded px-2 py-0.5 font-mono text-[10px] ${
              activeBroadcast?.active
                ? 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40'
                : 'bg-white/5 text-[var(--text-muted)]'
            }`}
          >
            {activeBroadcast?.active ? `ACTIVE: ${activeBroadcast.level}` : 'STATUS: NOMINAL'}
          </span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-12">
          <div className="md:col-span-2">
            <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
              DEFCON LEVEL
            </label>
            <select
              disabled={!canWrite}
              value={bLevel}
              onChange={(e) => setBLevel(e.target.value as BroadcastLevel)}
              className="w-full rounded-lg border border-white/12 bg-[#0C0916] px-2.5 py-2 font-mono text-xs text-[var(--text-primary)]"
            >
              <option value="NOMINAL">NOMINAL</option>
              <option value="ELEVATED">ELEVATED</option>
              <option value="TAKEOVER">TAKEOVER</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
              ALERT HEADER
            </label>
            <input
              disabled={!canWrite}
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
          <div className="md:col-span-4">
            <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
              MESSAGE
            </label>
            <input
              disabled={!canWrite}
              value={bMessage}
              onChange={(e) => setBMessage(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
          <div className="md:col-span-1">
            <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
              CTA
            </label>
            <input
              disabled={!canWrite}
              value={bCtaLabel}
              onChange={(e) => setBCtaLabel(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-2 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
              CTA LINK
            </label>
            <input
              disabled={!canWrite}
              value={bCtaHref}
              onChange={(e) => setBCtaHref(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => handleBroadcast(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-codephoria-gradient px-4 py-2 font-mono text-xs font-semibold text-white disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            ENGAGE LIVE BROADCAST
          </button>
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => handleBroadcast(false)}
            className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 font-mono text-xs text-[var(--text-secondary)] hover:text-white disabled:opacity-40"
          >
            STAND DOWN
          </button>
          {bStatusMsg && (
            <span className="font-mono text-[11px] text-cyan-300">{bStatusMsg}</span>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3 font-mono text-xs">
        {[
          { id: 'forge', label: 'EVENT FORGE & SHADER PREVIEW' },
          { id: 'telemetry', label: `REGISTRATIONS & HEAT (${registrations.length})` },
          { id: 'webhooks', label: `WEBHOOKS & DELIVERY LOG (${webhookLogs.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setTab(item.id as typeof tab);
            }}
            className={`rounded-md px-3 py-1.5 transition ${
              tab === item.id
                ? 'bg-violet-500/20 text-white border border-violet-400/40'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] border border-transparent'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EVENT FORGE + LIVE PREVIEW */}
      {tab === 'forge' && (
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <form onSubmit={handleCreateEvent} className="hud-panel space-y-4 rounded-2xl p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Deploy New Event Drop
              </h2>
              {!canWrite && (
                <span className="font-mono text-[10px] text-amber-300">READ-ONLY OBSERVER</span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  TITLE
                </label>
                <input
                  disabled={!canWrite}
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  DOMAIN
                </label>
                <select
                  disabled={!canWrite}
                  value={fDomain}
                  onChange={(e) => setFDomain(e.target.value as EventDomain)}
                  className="w-full rounded-lg border border-white/12 bg-[#0C0916] px-3 py-2 font-mono text-xs text-white"
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="CTF">CTF</option>
                  <option value="Tech Talk">Tech Talk</option>
                  <option value="Project Mentorship">Project Mentorship</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                SUBTITLE
              </label>
              <input
                disabled={!canWrite}
                value={fSubtitle}
                onChange={(e) => setFSubtitle(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                BRIEFING DESCRIPTION
              </label>
              <textarea
                rows={3}
                disabled={!canWrite}
                value={fDescription}
                onChange={(e) => setFDescription(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  STATUS
                </label>
                <select
                  disabled={!canWrite}
                  value={fStatus}
                  onChange={(e) => setFStatus(e.target.value as EventStatus)}
                  className="w-full rounded-lg border border-white/12 bg-[#0C0916] px-2.5 py-2 font-mono text-xs text-white"
                >
                  <option value="LIVE">LIVE</option>
                  <option value="UPCOMING">UPCOMING</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  CAPACITY
                </label>
                <input
                  type="number"
                  min={10}
                  max={1000}
                  disabled={!canWrite}
                  value={fCapacity}
                  onChange={(e) => setFCapacity(Number(e.target.value))}
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 font-mono text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  SHADER PRESET
                </label>
                <select
                  disabled={!canWrite}
                  value={fShader}
                  onChange={(e) => setFShader(e.target.value as ShaderPreset)}
                  className="w-full rounded-lg border border-white/12 bg-[#0C0916] px-2.5 py-2 font-mono text-xs text-white"
                >
                  <option value="fluid">Fluid</option>
                  <option value="wireframe">Wireframe</option>
                  <option value="crt">CRT Radar</option>
                  <option value="particle_grid">Particle Grid</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  GLITCH ({fGlitch.toFixed(2)})
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  disabled={!canWrite}
                  value={fGlitch}
                  onChange={(e) => setFGlitch(Number(e.target.value))}
                  className="mt-2 w-full accent-violet-500"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  LOCATION
                </label>
                <input
                  disabled={!canWrite}
                  value={fLocation}
                  onChange={(e) => setFLocation(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  FORMAT
                </label>
                <input
                  disabled={!canWrite}
                  value={fFormat}
                  onChange={(e) => setFFormat(e.target.value)}
                  className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] text-[var(--text-muted)]">
                  ACCENT PALETTE
                </label>
                <div className="flex items-center gap-2 pt-1">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setFAccent(hex)}
                      aria-label={`Select accent ${hex}`}
                      className={`h-6 w-6 rounded-full border transition ${
                        fAccent === hex ? 'scale-110 border-white' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="text"
                    value={fAccent}
                    onChange={(e) => setFAccent(e.target.value)}
                    className="w-20 rounded border border-white/12 bg-black/40 px-2 py-1 font-mono text-[11px] text-white"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2 font-mono text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={fNotifyWebhooks}
                onChange={(e) => setFNotifyWebhooks(e.target.checked)}
                className="accent-violet-500"
              />
              Fire configured Discord/Slack webhooks on publish
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={!canWrite}
                className="inline-flex items-center gap-1.5 rounded-lg bg-codephoria-gradient px-5 py-2.5 font-mono text-xs font-semibold text-white disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" /> Publish Event
              </button>
              {forgeStatus && (
                <span className="font-mono text-xs text-emerald-300">{forgeStatus}</span>
              )}
            </div>
          </form>

          {/* Right Live Side-by-Side Preview */}
          <div className="space-y-4 lg:col-span-5">
            <div className="font-mono text-xs text-[var(--accent-telemetry)]">
              LIVE SIDE-BY-SIDE PASS & SHADER PREVIEW
            </div>
            <div className="relative h-36 overflow-hidden rounded-xl border border-[var(--border-subtle)]">
              <ShaderBackdropCanvas
                preset={fShader}
                accentHex={fAccent}
                glitchIntensity={fGlitch}
              />
              <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between font-mono text-[10px] text-white/80">
                <span>BACKDROP: {fShader.toUpperCase()}</span>
                <span>GLITCH: {Math.round(fGlitch * 100)}%</span>
              </div>
            </div>
            <HolographicPassCard event={previewEvent} interactiveLink={false} />
          </div>
        </div>
      )}

      {/* TAB 2: REGISTRATIONS & CLICK HEAT */}
      {tab === 'telemetry' && (
        <div className="mt-6 space-y-6">
          <div className="hud-panel overflow-hidden rounded-xl">
            <div className="border-b border-white/10 px-4 py-3 font-mono text-xs text-[var(--accent-telemetry)]">
              EVENT CLICK HEAT & CONVERSION TELEMETRY
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] text-[var(--text-muted)]">
                    <th className="px-4 py-2.5">SERIAL</th>
                    <th className="px-4 py-2.5">EVENT</th>
                    <th className="px-4 py-2.5">STATUS</th>
                    <th className="px-4 py-2.5">CLICKS</th>
                    <th className="px-4 py-2.5">REGISTRATIONS</th>
                    <th className="px-4 py-2.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((evt) => (
                    <tr key={evt.id} className="border-b border-white/5">
                      <td className="px-4 py-2.5 text-white">{evt.serial_id}</td>
                      <td className="px-4 py-2.5 font-sans text-xs text-[var(--text-primary)]">
                        {evt.title}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">{evt.status}</td>
                      <td className="px-4 py-2.5 tabular-nums text-cyan-300">{evt.click_count}</td>
                      <td className="px-4 py-2.5 tabular-nums text-violet-300">
                        {evt.registered_count}/{evt.capacity}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {user.role === 'COMMANDER' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(evt.id)}
                            aria-label={`Delete ${evt.title}`}
                            className="rounded p-1 text-rose-400/75 hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="hud-panel overflow-hidden rounded-xl">
            <div className="border-b border-white/10 px-4 py-3 font-mono text-xs text-[var(--accent-telemetry)]">
              RECENT PASS REGISTRATIONS
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] text-[var(--text-muted)]">
                    <th className="px-4 py-2.5">PASS_CODE</th>
                    <th className="px-4 py-2.5">HANDLE</th>
                    <th className="px-4 py-2.5">EVENT</th>
                    <th className="px-4 py-2.5">TRACK</th>
                    <th className="px-4 py-2.5">EMAIL</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-[var(--text-muted)]">
                        No live registrations submitted yet. Register on any event page to test!
                      </td>
                    </tr>
                  ) : (
                    registrations.map((reg) => (
                      <tr key={reg.id} className="border-b border-white/5">
                        <td className="px-4 py-2.5 text-emerald-300">{reg.pass_code}</td>
                        <td className="px-4 py-2.5 text-white">@{reg.handle}</td>
                        <td className="px-4 py-2.5 font-sans text-xs text-[var(--text-secondary)]">
                          {reg.event_serial} · {reg.event_title}
                        </td>
                        <td className="px-4 py-2.5 text-cyan-300">{reg.track}</td>
                        <td className="px-4 py-2.5 text-[var(--text-muted)]">{reg.email}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WEBHOOKS & LOGS */}
      {tab === 'webhooks' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="hud-panel space-y-4 rounded-xl p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent-telemetry)]">
                <Webhook className="h-4 w-4" /> CONFIGURED ENDPOINTS
              </div>
              <button
                type="button"
                disabled={!canWrite}
                onClick={handleTestWebhook}
                className="rounded border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-40"
              >
                TEST FIRE SIGNAL
              </button>
            </div>

            <div className="space-y-2">
              {webhooks.map((wh) => (
                <div
                  key={wh.id}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-black/35 px-3 py-2.5 font-mono text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-white">
                      {wh.name}{' '}
                      <span className="text-[10px] text-violet-300">[{wh.provider}]</span>
                    </div>
                    <div className="truncate text-[10px] text-[var(--text-muted)]">{wh.url}</div>
                  </div>
                  {canWrite && (
                    <button
                      type="button"
                      onClick={async () => {
                        await api.adminDeleteWebhook(wh.id);
                        loadOverview();
                      }}
                      className="ml-2 text-rose-400/75 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {canWrite && (
              <form onSubmit={handleAddWebhook} className="space-y-2.5 border-t border-white/10 pt-4">
                <div className="font-mono text-[10px] text-[var(--text-muted)]">ADD WEBHOOK</div>
                <input
                  required
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="Discord #announcements"
                  className="w-full rounded border border-white/12 bg-black/40 px-3 py-1.5 font-mono text-xs text-white"
                />
                <div className="flex gap-2">
                  <select
                    value={whProvider}
                    onChange={(e) => setWhProvider(e.target.value as 'discord' | 'slack' | 'custom')}
                    className="rounded border border-white/12 bg-[#0C0916] px-2.5 py-1.5 font-mono text-xs text-white"
                  >
                    <option value="discord">discord</option>
                    <option value="slack">slack</option>
                    <option value="custom">custom</option>
                  </select>
                  <input
                    required
                    value={whUrl}
                    onChange={(e) => setWhUrl(e.target.value)}
                    placeholder="https://discord.com/api/webhooks/..."
                    className="flex-1 rounded border border-white/12 bg-black/40 px-3 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded border border-white/15 bg-white/5 py-1.5 font-mono text-xs text-white hover:bg-white/10"
                >
                  REGISTER WEBHOOK
                </button>
              </form>
            )}
          </div>

          <div className="hud-panel rounded-xl p-5 lg:col-span-7">
            <div className="mb-3 font-mono text-xs text-[var(--accent-telemetry)]">
              OUTBOUND DELIVERY PAYLOAD LOGS
            </div>
            <div className="space-y-2.5">
              {webhookLogs.length === 0 ? (
                <div className="rounded border border-white/8 bg-black/30 p-6 text-center font-mono text-xs text-[var(--text-muted)]">
                  No webhook deliveries logged yet. Click &quot;TEST FIRE SIGNAL&quot; to dispatch a
                  formatted payload.
                </div>
              ) : (
                webhookLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-white/10 bg-black/35 p-3 font-mono text-[11px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-white">
                        {log.event_title} <span className="text-violet-300">[{log.provider}]</span>
                      </span>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        HTTP {log.status_code}
                      </span>
                    </div>
                    <pre className="mt-2 overflow-x-auto text-[10px] text-[var(--text-muted)]">
                      {log.payload_preview}
                    </pre>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
