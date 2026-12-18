import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, MapPin, Clock, Copy, Calendar, ExternalLink } from 'lucide-react';
import type { CodephoriaEvent, EventRegistration } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { CountdownTicker } from '../components/ui/CountdownTicker';
import { QrMatrix } from '../components/ui/QrMatrix';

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
      <div className="mx-auto max-w-7xl px-6 py-16 text-sm text-zinc-500">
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
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white"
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
    <div className="mx-auto max-w-7xl px-6 pt-10 pb-24">
      <Link
        to="/events"
        onClick={() => audioEngine.playClick()}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> All events
      </Link>

      {/* Header Card */}
      <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#111016] p-8 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 font-medium text-cyan-300">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            {event.status === 'LIVE' ? 'Registration open' : event.status}
          </span>
          <span className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-zinc-300">
            {event.domain}
          </span>
        </div>

        <h1 className="mt-5 max-w-3xl font-display text-3xl font-medium tracking-tight text-white sm:text-5xl">
          {event.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          {event.subtitle}
        </p>

        <div className="mt-8 grid gap-6 border-t border-white/[0.08] pt-6 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Calendar className="h-3.5 w-3.5" /> Date &amp; Time Left
            </div>
            <div className="mt-1.5 text-sm font-medium text-white">{formattedDate}</div>
            <div className="mt-1">
              <CountdownTicker targetIso={targetIso} status={event.status} compact />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <MapPin className="h-3.5 w-3.5" /> Location
            </div>
            <div className="mt-1.5 text-sm font-medium text-white">{event.location}</div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Clock className="h-3.5 w-3.5" /> Format
            </div>
            <div className="mt-1.5 text-sm font-medium text-white">{event.format}</div>
          </div>
        </div>
      </div>

      {/* Body Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111016] p-8">
            <h2 className="font-display text-xl font-medium text-white">Overview</h2>
            <p className="mt-3 text-sm leading-7 text-zinc-400">
              {event.description}
            </p>

            {/* Tracks */}
            <div className="mt-8 border-t border-white/[0.08] pt-6">
              <h3 className="font-display text-base font-medium text-white">
                Tracks &amp; Domains
              </h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {event.tracks.map((t) => (
                  <div
                    key={t.code}
                    className="rounded-xl border border-white/[0.08] bg-[#0B0A0F] p-4"
                  >
                    <div className="font-mono text-xs text-cyan-400">{t.code}</div>
                    <div className="mt-1 text-sm font-medium text-white">{t.name}</div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">{t.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Schedule */}
            <div className="mt-8 border-t border-white/[0.08] pt-6">
              <h3 className="font-display text-base font-medium text-white">Schedule</h3>
              <div className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0A0F]">
                {event.schedule.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-start sm:gap-5"
                  >
                    <span className="w-28 shrink-0 font-mono text-xs text-zinc-400">
                      {item.time}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-white">{item.label}</div>
                      <div className="mt-0.5 text-xs text-zinc-400">{item.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Prerequisites */}
            <div className="mt-8 border-t border-white/[0.08] pt-6">
              <h3 className="font-display text-sm font-medium text-white">Prerequisites</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {event.prerequisites.map((req) => (
                  <span
                    key={req}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs text-zinc-400"
                  >
                    {req}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Registration Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-white/[0.08] bg-[#111016] p-6 sm:p-7">
            {event.registration_url ? (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-medium text-white">
                    Register via KonfHub
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    Official registration and team ticketing for {event.title} are hosted on
                    KonfHub.
                  </p>
                </div>

                <dl className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0A0F] px-4 text-xs">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-zinc-500">Format</dt>
                    <dd className="font-medium text-zinc-200">{event.format}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-zinc-500">Location</dt>
                    <dd className="font-medium text-zinc-200">{event.location}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-zinc-500">Portal</dt>
                    <dd className="inline-flex items-center gap-1 font-mono text-cyan-400">
                      konfhub.com <ExternalLink className="h-3 w-3" />
                    </dd>
                  </div>
                </dl>

                <a
                  href={event.registration_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => audioEngine.playClick()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 py-3 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110"
                >
                  <span>Register on KonfHub</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>

                {event.prerequisites.length > 0 && (
                  <div className="border-t border-white/[0.08] pt-4">
                    <div className="text-xs font-medium text-zinc-400">Good to know</div>
                    <ul className="mt-2 space-y-1 text-xs text-zinc-400">
                      {event.prerequisites.map((req) => (
                        <li key={req}>• {req}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : issuedPass ? (
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/20 p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Registration Confirmed</span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-mono text-[10px] text-zinc-500">PASS ID</div>
                    <div className="mt-0.5 font-mono text-lg font-medium text-white">
                      {issuedPass.pass_code}
                    </div>
                    <div className="mt-2 text-xs text-zinc-300">
                      {issuedPass.name} (@{issuedPass.handle})
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-cyan-400">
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
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] py-2 text-xs font-medium text-white transition hover:bg-white/[0.1]"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied Pass ID' : 'Copy Pass ID'}
                </button>
              </div>
            ) : event.status === 'ARCHIVED' ? (
              <div className="p-4 text-center text-xs text-zinc-500">
                Registration is closed for this archived event.
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="font-display text-lg font-medium text-white">Register</h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Receive an instant pass code and QR ticket upon submission.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Full Name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      Handle / Team
                    </label>
                    <input
                      required
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="0x_builder"
                      className="w-full rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      Track
                    </label>
                    <select
                      value={track}
                      onChange={(e) => setTrack(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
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
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.dev"
                    className="w-full rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    GitHub Profile (optional)
                  </label>
                  <input
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="w-full rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white/30 focus:outline-none"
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
                  className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2.5 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-50"
                >
                  {submitting ? 'Issuing Pass...' : 'Confirm Registration'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
