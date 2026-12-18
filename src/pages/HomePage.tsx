import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mic2, Zap, Shield, Users, Calendar, MapPin, Clock } from 'lucide-react';
import type { CodephoriaEvent } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import MechaPanel from '../components/ui/MechaPanel';
import Reveal from '../components/ui/Reveal';
import { CountdownTicker } from '../components/ui/CountdownTicker';
import { COMMUNITY_LINKS, SocialGlyph } from '../components/ui/SocialIcons';

const PILLARS = [
  {
    icon: Mic2,
    eyebrow: '01 · Tech Talks',
    title: 'Candid Engineering Talks',
    body: 'Sessions from student builders and engineers on real systems, AI tooling, compilers, and lessons from shipping.',
  },
  {
    icon: Zap,
    eyebrow: '02 · Hackathons',
    title: 'Weekend Build Sprints',
    body: 'Collaborative hackathons where small teams prototype fast and demo working software — code first, zero fluff.',
  },
  {
    icon: Shield,
    eyebrow: '03 · CTFs & Security',
    title: 'Capture The Flag Labs',
    body: 'Hands-on security competitions and clinics across reverse engineering, web exploitation, OSINT, and cryptography.',
  },
  {
    icon: Users,
    eyebrow: '04 · Meetups',
    title: 'Bengaluru Campus Meetups',
    body: 'Casual developer hangouts to share side projects, find teammates, and connect with builders across colleges.',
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

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative -mt-20 overflow-hidden pt-20">
        <div
          aria-hidden="true"
          className="absolute -left-24 top-10 z-0 h-96 w-96 rounded-full bg-fuchsia-500/15 blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-6 pt-10 pb-20 sm:pt-16 sm:pb-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal>
              <span className="inline-flex items-center rounded-full border border-violet-400/30 bg-[#0E081C]/90 px-3.5 py-1 font-mono text-xs font-medium tracking-wide text-cyan-300 backdrop-blur">
                Bengaluru · Student Tech Community
              </span>
              <h1 className="mt-5 text-balance font-display text-5xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
                Where Bengaluru{' '}
                <span className="text-codephoria-gradient">builders meet</span>
              </h1>
              <p className="mt-4 font-mono text-xs font-medium tracking-wider text-fuchsia-300 uppercase sm:text-sm">
                Tech talks • Hackathons • CTFs • Meetups
              </p>
              <p className="mt-5 max-w-xl text-pretty text-lg leading-8 text-[var(--text-secondary)]">
                Codephoria is a student-run engineering community in Bengaluru. We host
                hands-on hackathons, Capture The Flag competitions, technical talks,
                and open campus meetups for builders who learn by shipping.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/events"
                  onClick={() => audioEngine.playClick()}
                  className="group mecha-btn mecha-btn--solid"
                >
                  Explore Events
                  <span className="mecha-btn-arrow">→</span>
                </Link>
                <Link
                  to="/team"
                  onClick={() => audioEngine.playClick()}
                  className="mecha-btn mecha-btn--ghost"
                >
                  Meet the Team
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <MechaPanel label="Codephoria" index="BLR // 01">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 60% 35%, rgba(236, 72, 153, 0.22), transparent 55%), radial-gradient(circle at 35% 65%, rgba(34, 211, 238, 0.18), transparent 55%)',
                    }}
                  />
                  <img
                    src="/codephoria-logo.jpg"
                    alt="Codephoria Isometric Emblem"
                    className="h-full w-full object-contain p-4 mix-blend-lighten"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#07040F]/80 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-[#07040F]/85 px-3 py-1 backdrop-blur">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                    <span className="font-mono text-xs text-white">Bengaluru Community</span>
                  </div>
                </div>
              </MechaPanel>
            </Reveal>
          </div>
        </div>
      </section>

      {/* What We Do */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
            What we do
          </span>
          <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Built for student builders
          </h2>
          <p className="mt-3 text-pretty text-[var(--text-secondary)]">
            Four core formats that shape how our community learns, ships, and
            competes across Bengaluru.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar, i) => {
            const Icon = pillar.icon;
            return (
              <Reveal key={pillar.eyebrow} delay={i * 0.08} className="h-full">
                <MechaPanel
                  ticks
                  className="group h-full transition-transform duration-300 hover:-translate-y-1"
                  bodyClassName="p-7"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/15 text-cyan-300 transition-colors group-hover:bg-gradient-to-br group-hover:from-violet-600 group-hover:to-fuchsia-500 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="mt-6 block font-mono text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
                    {pillar.eyebrow}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold text-white">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                    {pillar.body}
                  </p>
                </MechaPanel>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
                Events
              </span>
              <h2 className="mt-3 text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Upcoming at Codephoria
              </h2>
            </div>
            <Link
              to="/events"
              onClick={() => audioEngine.playClick()}
              className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300 transition-colors hover:text-white"
            >
              All Events →
            </Link>
          </Reveal>

          <div className="mt-10 grid gap-6">
            {events.map((evt) => {
              const targetIso =
                Date.parse(evt.starts_at) > Date.now() ? evt.starts_at : evt.ends_at;
              return (
                <Reveal key={evt.id}>
                  <MechaPanel
                    ticks
                    label={evt.serial_id}
                    index={evt.domain}
                    bodyClassName="p-7 sm:p-9"
                  >
                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                      <div className="max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="mecha-chip bg-cyan-500/15 text-cyan-300">
                            {evt.status === 'LIVE' ? 'Registration Open' : evt.status}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)]">
                            <Calendar className="h-3.5 w-3.5 text-fuchsia-300" />
                            {formatDate(evt.starts_at)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)]">
                            <Clock className="h-3.5 w-3.5 text-violet-300" />
                            {evt.format}
                          </span>
                        </div>
                        <h3 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                          {evt.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {evt.subtitle}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-cyan-300" />
                            {evt.location}
                          </span>
                          <span className="inline-flex items-center gap-2 font-mono text-white">
                            <span className="text-[var(--text-muted)]">TIME LEFT:</span>
                            <CountdownTicker targetIso={targetIso} status={evt.status} compact />
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-3">
                        {evt.registration_url && (
                          <a
                            href={evt.registration_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => audioEngine.playClick()}
                            className="group mecha-btn mecha-btn--solid"
                          >
                            Register on KonfHub
                            <span className="mecha-btn-arrow">→</span>
                          </a>
                        )}
                        <Link
                          to={`/events/${evt.slug}`}
                          onClick={() => audioEngine.playClick()}
                          className="mecha-btn mecha-btn--ghost"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </MechaPanel>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <Reveal>
          <MechaPanel bodyClassName="relative px-8 py-16 text-center sm:px-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl"
            />
            <div className="relative">
              <h2 className="text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Ready to build with us?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty text-[var(--text-secondary)]">
                Join our WhatsApp Channel or follow Codephoria for upcoming
                hackathons, CTFs, tech talks, and campus meetups.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <a
                  href="https://whatsapp.com/channel/0029Vb9ODHn7dmeh3qA8BN0j"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => audioEngine.playClick()}
                  className="group mecha-btn mecha-btn--solid"
                >
                  Join WhatsApp Channel
                  <span className="mecha-btn-arrow">→</span>
                </a>
                <Link
                  to="/events"
                  onClick={() => audioEngine.playClick()}
                  className="mecha-btn mecha-btn--ghost"
                >
                  Explore Events
                </Link>
              </div>

              <div className="mt-8 flex justify-center gap-3">
                {COMMUNITY_LINKS.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    title={`${s.name} (${s.handle})`}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-violet-400/25 text-[var(--text-secondary)] transition-colors hover:border-cyan-400 hover:bg-cyan-400/10 hover:text-white"
                  >
                    <SocialGlyph id={s.id} className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </MechaPanel>
        </Reveal>
      </section>
    </main>
  );
}
