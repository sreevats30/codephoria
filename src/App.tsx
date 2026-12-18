import { useEffect, useRef } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { SystemProvider, useSystem } from './context/SystemContext';
import { TopHud } from './components/global/TopHud';
import { LiveBroadcastBanner } from './components/global/LiveBroadcastBanner';
import { QuakeTerminal } from './components/global/QuakeTerminal';
import ScrollProgress from './components/ui/ScrollProgress';
import { COMMUNITY_LINKS, SocialGlyph } from './components/ui/SocialIcons';
import { HomePage } from './pages/HomePage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { TeamPage } from './pages/TeamPage';
import { AdminPage } from './pages/AdminPage';

function GlobalHotkeys() {
  const navigate = useNavigate();
  const { terminalOpen, toggleAudio } = useSystem();
  const chordRef = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (terminalOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const k = e.key.toLowerCase();
      const now = performance.now();

      if (chordRef.current && chordRef.current.key === 'g' && now - chordRef.current.at < 900) {
        chordRef.current = null;
        if (k === 'h') navigate('/');
        else if (k === 'e') navigate('/events');
        else if (k === 't') navigate('/team');
        return;
      }

      if (k === 'g') {
        chordRef.current = { key: 'g', at: now };
        return;
      }

      if (k === 'm') {
        toggleAudio();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, terminalOpen, toggleAudio]);

  return null;
}

function Footer() {
  const { connectedCount, wsConnected, setTerminalOpen } = useSystem();

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-violet-400/15 bg-[#05030B] text-[var(--text-secondary)]">
      {/* Subtle vertical depth + top glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#07040F] to-[#0D061A]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-fuchsia-500/10 to-transparent"
      />

      {/* Oversized Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center font-display text-[14vw] font-bold leading-none tracking-tight text-violet-400/[0.045]"
      >
        CODEPHORIA
      </span>

      <div className="relative z-10 mx-auto max-w-6xl px-6 py-16">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-[1.6fr_1fr_1.3fr_1.4fr]">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-violet-400/25 bg-black shadow-sm">
                <img
                  src="/codephoria-logo.jpg"
                  alt="Codephoria"
                  className="h-10 w-10 object-contain"
                />
              </span>
              <div className="font-display leading-none">
                <p className="text-lg font-bold tracking-tight text-white">
                  Codephoria
                </p>
                <p className="mt-0.5 text-xs font-semibold tracking-[0.2em] text-cyan-400">
                  Bengaluru
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-xs text-sm leading-6 text-[var(--text-secondary)]">
              Where Bengaluru builders meet — student-led tech talks, hackathons,
              CTFs, and open campus meetups.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-base font-semibold text-white">Explore</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link to="/" className="text-[var(--text-secondary)] transition-colors hover:text-cyan-300">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/events" className="text-[var(--text-secondary)] transition-colors hover:text-cyan-300">
                  Events
                </Link>
              </li>
              <li>
                <Link to="/team" className="text-[var(--text-secondary)] transition-colors hover:text-cyan-300">
                  Team
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setTerminalOpen(true)}
                  className="font-mono text-xs text-[var(--text-muted)] transition-colors hover:text-cyan-300"
                >
                  Shell [⌘K]
                </button>
              </li>
            </ul>
          </div>

          {/* Events */}
          <div>
            <h3 className="text-base font-semibold text-white">Events</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link
                  to="/events/sudo-showdown"
                  className="text-[var(--text-secondary)] transition-colors hover:text-cyan-300"
                >
                  Sudo Showdown 2026
                </Link>
              </li>
              <li>
                <a
                  href="https://konfhub.com/sudo-showdown"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--text-secondary)] transition-colors hover:text-fuchsia-300"
                >
                  Register via KonfHub ↗
                </a>
              </li>
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h3 className="text-base font-semibold text-white">Connect</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>Bengaluru, India</span>
              </li>
              <li className="flex items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    wsConnected ? 'bg-cyan-400' : 'bg-zinc-600'
                  }`}
                />
                <span>{connectedCount} online</span>
              </li>
            </ul>

            <div className="mt-6 flex gap-3">
              {COMMUNITY_LINKS.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  aria-label={s.name}
                  title={s.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-violet-400/25 text-[var(--text-secondary)] transition-colors hover:border-cyan-400 hover:bg-cyan-400/10 hover:text-white"
                >
                  <SocialGlyph id={s.id} className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <SystemProvider>
        <GlobalHotkeys />
        <ScrollProgress />
        <div className="relative flex min-h-screen flex-col bg-[var(--bg-void)] text-[var(--text-primary)]">
          {/* Cosmic ambient glow */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 45% at 50% -10%, rgba(139, 92, 246, 0.22), transparent 70%), radial-gradient(circle at 85% 20%, rgba(236, 72, 153, 0.11), transparent 42%), radial-gradient(circle at 12% 30%, rgba(34, 211, 238, 0.09), transparent 38%)',
              }}
            />
          </div>

          <TopHud />
          <LiveBroadcastBanner />
          <QuakeTerminal />

          <main className="flex-1 pt-20">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:slug" element={<EventDetailPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>

          <Footer />
        </div>
      </SystemProvider>
    </BrowserRouter>
  );
}

export default App;
