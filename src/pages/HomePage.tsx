import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Mic2, Zap, Shield, Users } from 'lucide-react';
import type { CodephoriaEvent } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import Reveal from '../components/ui/Reveal';
import { CountdownTicker } from '../components/ui/CountdownTicker';
import { COMMUNITY_LINKS, SocialGlyph } from '../components/ui/SocialIcons';

const FORMATS = [
  {
    icon: Mic2,
    color: 'text-cyan-400',
    title: 'Tech talks.',
    body: 'Candid sessions from student builders and practitioners on systems, AI, and creative web engineering.',
  },
  {
    icon: Zap,
    color: 'text-violet-400',
    title: 'Hackathons.',
    body: 'Focused weekend sprints where small teams prototype fast and demo working software.',
  },
  {
    icon: Shield,
    color: 'text-fuchsia-400',
    title: 'CTFs.',
    body: 'Hands-on security challenges across reverse engineering, web exploitation, OSINT, and cryptography.',
  },
  {
    icon: Users,
    color: 'text-indigo-400',
    title: 'Project mentorship.',
    body: 'Peer code reviews, open-source builds, and cross-campus collaboration across Bengaluru.',
  },
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function HomePage() {
  const [events, setEvents] = useState<CodephoriaEvent[]>([]);

  useEffect(() => {
    api
      .getEvents()
      .then((res) => setEvents(res.events))
      .catch(() => {});
  }, []);

  const flagship = events[0] || null;

  return (
    <main className="flex-1">
      {/* Editorial Split Hero */}
      <section className="mx-auto max-w-7xl px-6 pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-6">
            {flagship && (
              <Link
                to={`/events/${flagship.slug}`}
                onClick={() => audioEngine.playClick()}
                className="group inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] py-1 pr-1.5 pl-3.5 text-xs transition hover:border-white/20"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                <span className="font-medium text-white">{flagship.title}</span>
                <span className="text-zinc-500">·</span>
                <span className="text-zinc-400">{formatDate(flagship.starts_at)}</span>
                <span className="flex size-5 items-center justify-center overflow-hidden rounded-full bg-white/[0.06] text-zinc-300">
                  <span className="flex w-10 -translate-x-1/4 transition-transform duration-300 group-hover:translate-x-1/4">
                    <ArrowRight className="mx-auto size-3 shrink-0" />
                  </span>
                </span>
              </Link>
            )}

            <h1 className="mt-7 text-balance font-display text-4xl font-medium leading-[1.06] tracking-[-0.035em] text-white sm:text-5xl lg:text-[58px]">
              Where Bengaluru{' '}
              <span className="text-zinc-400">builders meet to ship.</span>
            </h1>

            <p className="mt-6 max-w-lg text-pretty text-base leading-relaxed text-zinc-400 sm:text-lg">
              Tech talks • Hackathons • CTFs • Meetups. Codephoria is a student-run
              developer community across Bengaluru campuses.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/events"
                onClick={() => audioEngine.playClick()}
                className="rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110"
              >
                Explore events
              </Link>
              <a
                href="https://whatsapp.com/channel/0029Vb9ODHn7dmeh3qA8BN0j"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => audioEngine.playClick()}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                <SocialGlyph id="whatsapp" className="h-4 w-4 text-emerald-400" />
                <span>Join WhatsApp</span>
              </a>
            </div>
          </Reveal>

          {/* Unboxed Borderless Logo Stage */}
          <Reveal delay={0.1} className="relative flex items-center justify-center lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 58% 38%, rgba(236, 72, 153, 0.22), transparent 50%), radial-gradient(circle at 38% 62%, rgba(34, 211, 238, 0.18), transparent 48%), radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.22), transparent 65%)',
                filter: 'blur(32px)',
              }}
            />
            <img
              src="/codephoria-logo.jpg"
              alt="Codephoria"
              className="relative z-10 h-72 w-72 select-none object-contain mix-blend-lighten sm:h-96 sm:w-96 lg:h-[430px] lg:w-[430px]"
              style={{
                maskImage: 'radial-gradient(circle at center, black 56%, transparent 86%)',
                WebkitMaskImage: 'radial-gradient(circle at center, black 56%, transparent 86%)',
              }}
              draggable={false}
            />
          </Reveal>
        </div>
      </section>

      {/* Borderless Editorial 4-Column Formats (Tailark features/six style) */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:py-24">
        <div className="grid grid-cols-[auto_1fr] items-center gap-4">
          <span className="text-sm text-zinc-400">What we run</span>
          <span className="h-px w-full bg-white/[0.08]" />
        </div>

        <Reveal className="mt-10">
          <h2 className="max-w-3xl text-balance font-display text-3xl font-medium tracking-[-0.025em] text-zinc-500 sm:text-4xl">
            <span className="text-white">Built around real shipping.</span>{' '}
            Four formats where students learn by building, breaking, and sharing.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-8 border-t border-white/[0.08] pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {FORMATS.map((item) => {
            const Icon = item.icon;
            return (
              <p key={item.title} className="text-pretty text-sm leading-relaxed text-zinc-400">
                <span className="font-medium text-white">
                  <Icon className={`mr-1.5 inline size-4 -translate-y-0.5 ${item.color}`} />
                  {item.title}
                </span>{' '}
                {item.body}
              </p>
            );
          })}
        </div>
      </section>

      {/* Upcoming Event Bento */}
      {events.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 py-12 md:py-16">
          <div className="grid grid-cols-[auto_1fr] items-center gap-4">
            <span className="text-sm text-zinc-400">Upcoming</span>
            <span className="h-px w-full bg-white/[0.08]" />
          </div>

          <div className="mt-10 space-y-6">
            {events.map((evt) => {
              const targetIso =
                Date.parse(evt.starts_at) > Date.now() ? evt.starts_at : evt.ends_at;
              return (
                <Reveal key={evt.id}>
                  <div className="grid overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111016] lg:grid-cols-12">
                    <div className="flex flex-col justify-between p-8 sm:p-10 lg:col-span-7">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 font-medium text-cyan-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                            {evt.status === 'LIVE' ? 'Registration open' : evt.status}
                          </span>
                          <span className="text-zinc-500">{formatDate(evt.starts_at)}</span>
                        </div>

                        <h3 className="mt-5 font-display text-2xl font-medium tracking-tight text-white sm:text-3xl">
                          {evt.title}
                        </h3>
                        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
                          {evt.subtitle}
                        </p>

                        {evt.tracks.length > 0 && (
                          <div className="mt-7 grid gap-x-6 gap-y-2.5 border-t border-white/[0.06] pt-6 sm:grid-cols-2">
                            {evt.tracks.map((t) => (
                              <div key={t.code} className="flex items-baseline gap-2.5 text-xs">
                                <span className="font-mono text-zinc-500">{t.code}</span>
                                <span className="font-medium text-zinc-200">{t.name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-8 flex flex-wrap items-center gap-3">
                        {evt.registration_url && (
                          <a
                            href={evt.registration_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => audioEngine.playClick()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110"
                          >
                            <span>Register on KonfHub</span>
                            <ArrowUpRight className="h-4 w-4" />
                          </a>
                        )}
                        <Link
                          to={`/events/${evt.slug}`}
                          onClick={() => audioEngine.playClick()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.07]"
                        >
                          <span>Event details</span>
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between border-t border-white/[0.08] bg-[#0B0A0F] p-8 sm:p-10 lg:col-span-5 lg:border-t-0 lg:border-l">
                      <div className="text-xs font-medium text-zinc-400">Event snapshot</div>
                      <dl className="mt-6 divide-y divide-white/[0.06] text-sm">
                        <div className="flex items-center justify-between py-3.5">
                          <dt className="text-zinc-500">Time left</dt>
                          <dd>
                            <CountdownTicker targetIso={targetIso} status={evt.status} compact />
                          </dd>
                        </div>
                        <div className="flex items-center justify-between py-3.5">
                          <dt className="text-zinc-500">Category</dt>
                          <dd className="font-medium text-zinc-200">{evt.domain}</dd>
                        </div>
                        <div className="flex items-center justify-between py-3.5">
                          <dt className="text-zinc-500">Format</dt>
                          <dd className="font-medium text-zinc-200">{evt.format}</dd>
                        </div>
                        <div className="flex items-center justify-between py-3.5">
                          <dt className="text-zinc-500">Location</dt>
                          <dd className="font-medium text-zinc-200">{evt.location}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* Community Channels Strip */}
      <section className="mx-auto max-w-7xl px-6 pt-12 pb-24">
        <div className="grid grid-cols-[auto_1fr] items-center gap-4">
          <span className="text-sm text-zinc-400">Connect</span>
          <span className="h-px w-full bg-white/[0.08]" />
        </div>

        <div className="mt-10 grid divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111016] md:grid-cols-3 md:divide-x md:divide-y-0">
          {COMMUNITY_LINKS.map((channel) => (
            <a
              key={channel.id}
              href={channel.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => audioEngine.playClick()}
              className="group flex items-center justify-between gap-4 p-7 transition hover:bg-white/[0.02]"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10"
                  style={{ backgroundColor: `${channel.accent}18`, color: channel.accent }}
                >
                  <SocialGlyph id={channel.id} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white">{channel.name}</div>
                  <div className="truncate text-xs text-zinc-500">{channel.handle}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
