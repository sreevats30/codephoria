import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Clock, Copy, Calendar, ExternalLink } from 'lucide-react';
import type { CodephoriaEvent, EventRegistration } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { CountdownTicker } from '../components/ui/CountdownTicker';
import { QrMatrix } from '../components/ui/QrMatrix';
import MechaPanel from '../components/ui/MechaPanel';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [event, setEvent] = useState<CodephoriaEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [track, setTrack] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [regError, setRegError] = useState('');
  const [issuedPass, setIssuedPass] = useState<EventRegistration | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getEvent(slug)
      .then((res) => {
        setEvent(res.event);
        setTrack(res.event.tracks[0]?.code || 'MAIN');
        api.trackEventClick(slug).catch(() => {});
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load event'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !event) return;
    setRegError('');
    setSubmitting(true);
    audioEngine.playClick();

    try {
      const res = await api.registerForEvent(slug, {
        name,
        handle,
        email,
        track,
        github_url: githubUrl,
      });
      setIssuedPass(res.registration);
      audioEngine.playCipherLock();
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const copyPass = () => {
    if (!issuedPass) return;
    navigator.clipboard.writeText(issuedPass.pass_code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-16 font-mono text-xs text-[var(--text-muted)]">
        Loading event details...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <p className="text-sm text-rose-400">{error || 'Event not found'}</p>
        <Link
          to="/events"
          className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Events
        </Link>
      </div>
    );
  }

  const targetIso =
    Date.parse(event.starts_at) > Date.now() ? event.starts_at : event.ends_at;
  const formattedDate = new Date(event.starts_at).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="mx-auto max-w-6xl px-6 pt-8 pb-24 sm:pt-12">
      <Link
        to="/events"
        onClick={() => audioEngine.playClick()}
        className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--text-secondary)] transition hover:text-cyan-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All Events
      </Link>

      {/* Hero Banner */}
      <MechaPanel
        className="mt-6"
        label={event.serial_id}
        index={event.domain}
        bodyClassName="relative p-6 sm:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-fuchsia-500/20 blur-3xl"
        />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mecha-chip bg-cyan-500/15 text-cyan-300">
              {event.status === 'LIVE' ? 'Registration Open' : event.status}
            </span>
          </div>

          <h1 className="mt-4 max-w-3xl font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {event.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            {event.subtitle}
          </p>

          <div className="mt-8 grid gap-4 border-t border-violet-400/20 pt-6 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                <Calendar className="h-3.5 w-3.5 text-fuchsia-300" /> Date &amp; Time Left
              </div>
              <div className="mt-1 text-sm font-medium text-white">{formattedDate}</div>
              <div className="mt-1">
                <CountdownTicker targetIso={targetIso} status={event.status} compact />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                <MapPin className="h-3.5 w-3.5 text-cyan-300" /> Location
              </div>
              <div className="mt-1 text-sm font-medium text-white">{event.location}</div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5 text-violet-300" /> Format
              </div>
              <div className="mt-1 text-sm font-medium text-white">{event.format}</div>
            </div>
          </div>
        </div>
      </MechaPanel>

      {/* Body Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <MechaPanel ticks label="Briefing" bodyClassName="p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-white">Overview</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">
              {event.description}
            </p>

            {/* Tracks */}
            <div className="mt-8 border-t border-violet-400/20 pt-6">
              <h3 className="font-display text-lg font-bold text-white">
                Tracks &amp; Domains
              </h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {event.tracks.map((t) => (
                  <div
                    key={t.code}
                    className="rounded-lg border border-violet-400/20 bg-[#07040F]/80 p-4"
                  >
                    <div className="font-mono text-xs font-semibold text-cyan-300">{t.code}</div>
                    <div className="mt-1 font-display text-sm font-bold text-white">
                      {t.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {t.summary}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Schedule */}
            <div className="mt-8 border-t border-violet-400/20 pt-6">
              <h3 className="font-display text-lg font-bold text-white">Schedule</h3>
              <div className="mt-4 space-y-3">
                {event.schedule.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-1 rounded-lg border border-violet-400/15 bg-[#07040F]/70 px-4 py-3 sm:flex-row sm:items-start sm:gap-4"
                  >
                    <span className="shrink-0 font-mono text-xs font-semibold text-fuchsia-300">
                      {item.time}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white">{item.label}</div>
                      <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{item.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Prerequisites */}
            <div className="mt-8 border-t border-violet-400/20 pt-6">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Prerequisites
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {event.prerequisites.map((req) => (
                  <span
                    key={req}
                    className="mecha-chip border border-violet-400/25 bg-violet-500/10 text-[var(--text-secondary)]"
                  >
                    {req}
                  </span>
                ))}
              </div>
            </div>
          </MechaPanel>
        </div>

        {/* Right Registration Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24">
            <MechaPanel ticks label="Registration" bodyClassName="p-6 sm:p-7">
              {event.registration_url ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      Register via KonfHub
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      Official registration and team ticketing for {event.title} are hosted on
                      KonfHub.
                    </p>
                  </div>

                  <div className="rounded-lg border border-violet-400/20 bg-[#07040F] p-4 text-xs">
                    <div className="flex items-center justify-between py-1">
                      <span className="text-[var(--text-muted)]">Format</span>
                      <span className="font-medium text-white">{event.format}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-violet-400/15 py-1.5">
                      <span className="text-[var(--text-muted)]">Location</span>
                      <span className="font-medium text-white">{event.location}</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-violet-400/15 pt-1.5">
                      <span className="text-[var(--text-muted)]">Portal</span>
                      <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                        konfhub.com <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                  </div>

                  <a
                    href={event.registration_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => audioEngine.playClick()}
                    className="group mecha-btn mecha-btn--solid w-full"
                  >
                    Register on KonfHub
                    <span className="mecha-btn-arrow">→</span>
                  </a>

                  {event.prerequisites.length > 0 && (
                    <div className="border-t border-violet-400/20 pt-4">
                      <div className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                        Good to know
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                        {event.prerequisites.map((req) => (
                          <li key={req}>• {req}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : issuedPass ? (
                <div className="rounded-lg border border-cyan-400/35 bg-cyan-950/20 p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Registration Confirmed</span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">PASS ID</div>
                      <div className="mt-0.5 font-mono text-lg font-semibold text-white">
                        {issuedPass.pass_code}
                      </div>
                      <div className="mt-2 text-xs text-[var(--text-secondary)]">
                        {issuedPass.name} (@{issuedPass.handle})
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-cyan-300">
                        Track: {issuedPass.track}
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/15 bg-black/50 p-1.5">
                      <QrMatrix
                        value={`${window.location.origin}/events/${event.slug}?pass=${issuedPass.pass_code}`}
                        size={76}
                        accentColor="#22D3EE"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={copyPass}
                    className="mecha-btn mecha-btn--ghost mt-4 w-full"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? 'Copied Pass ID' : 'Copy Pass ID'}
                  </button>
                </div>
              ) : event.status === 'ARCHIVED' ? (
                <div className="p-4 text-center text-xs text-[var(--text-muted)]">
                  Registration is closed for this archived event.
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">Register</h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Receive an instant pass code and QR ticket upon submission.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      Full Name
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-lg border border-violet-400/25 bg-[#07040F] px-3 py-2 text-sm text-white placeholder:text-[var(--text-muted)] focus:border-cyan-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                        Handle / Team
                      </label>
                      <input
                        required
                        value={handle}
                        onChange={(e) => setHandle(e.target.value)}
                        placeholder="0x_builder"
                        className="w-full rounded-lg border border-violet-400/25 bg-[#07040F] px-3 py-2 font-mono text-xs text-white placeholder:text-[var(--text-muted)] focus:border-cyan-400/60 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                        Track
                      </label>
                      <select
                        value={track}
                        onChange={(e) => setTrack(e.target.value)}
                        className="w-full rounded-lg border border-violet-400/25 bg-[#07040F] px-3 py-2 text-xs text-white focus:border-cyan-400/60 focus:outline-none"
                      >
                        {event.tracks.map((t) => (
                          <option key={t.code} value={t.code}>
                            {t.code} — {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      Email Address
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.dev"
                      className="w-full rounded-lg border border-violet-400/25 bg-[#07040F] px-3 py-2 text-sm text-white placeholder:text-[var(--text-muted)] focus:border-cyan-400/60 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      GitHub Profile (optional)
                    </label>
                    <input
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/username"
                      className="w-full rounded-lg border border-violet-400/25 bg-[#07040F] px-3 py-2 font-mono text-xs text-white placeholder:text-[var(--text-muted)] focus:border-cyan-400/60 focus:outline-none"
                    />
                  </div>

                  {regError && (
                    <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {regError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mecha-btn mecha-btn--solid w-full"
                  >
                    {submitting ? 'Issuing Pass...' : 'Confirm Registration →'}
                  </button>
                </form>
              )}
            </MechaPanel>
          </div>
        </div>
      </div>
    </div>
  );
}
