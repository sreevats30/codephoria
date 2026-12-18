import { useEffect, useRef } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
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
  const { setTerminalOpen } = useSystem();

  return (
    <footer className="border-t border-white/[0.08] bg-[#09090B] py-12">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <img
            src="/codephoria-logo.jpg"
            alt="Codephoria"
            className="h-8 w-8 rounded-lg object-cover ring-1 ring-white/15"
          />
          <div>
            <div className="font-display text-sm font-medium text-white">Codephoria</div>
            <div className="text-xs text-zinc-500">
              Where Bengaluru builders meet · Tech talks • Hackathons • CTFs • Meetups
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-zinc-400">
          <Link to="/" className="transition hover:text-white">
            Home
          </Link>
          <Link to="/events" className="transition hover:text-white">
            Events
          </Link>
          <Link to="/team" className="transition hover:text-white">
            Team
          </Link>
          <button
            type="button"
            onClick={() => setTerminalOpen(true)}
            className="font-mono text-[11px] text-zinc-500 transition hover:text-white"
          >
            Shell [⌘K]
          </button>

          <div className="flex items-center gap-2 border-l border-white/10 pl-5">
            {COMMUNITY_LINKS.map((s) => (
              <a
                key={s.id}
                href={s.href}
                aria-label={s.name}
                title={s.name}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
              >
                <SocialGlyph id={s.id} className="h-4 w-4" />
              </a>
            ))}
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
        <div className="relative flex min-h-screen flex-col bg-[#09090B] text-zinc-100">
          {/* Restrained top ambient Codephoria aura */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 65% 40% at 50% -12%, rgba(139, 92, 246, 0.16), transparent 72%), radial-gradient(circle at 80% 12%, rgba(236, 72, 153, 0.08), transparent 40%), radial-gradient(circle at 18% 20%, rgba(34, 211, 238, 0.06), transparent 36%)',
              }}
            />
          </div>

          <TopHud />
          <LiveBroadcastBanner />
          <QuakeTerminal />

          <main className="flex-1 pt-20 sm:pt-24">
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
