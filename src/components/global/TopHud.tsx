import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Volume2, VolumeX, Terminal, Menu, X } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { audioEngine } from '../../lib/audio';
import { COMMUNITY_LINKS, SocialGlyph } from '../ui/SocialIcons';

const NAV_ITEMS = [
  { path: '/', label: 'Home' },
  { path: '/events', label: 'Events' },
  { path: '/team', label: 'Team' },
];

export function TopHud() {
  const { pathname } = useLocation();
  const { audioEnabled, toggleAudio, setTerminalOpen } = useSystem();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled
          ? 'border-b border-violet-400/20 bg-[#07040F]/85 backdrop-blur-md'
          : 'border-b border-transparent'
      }`}
    >
      <div className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        {/* Brand */}
        <Link
          to="/"
          onMouseEnter={() => audioEngine.playHoverTick()}
          onClick={() => audioEngine.playClick()}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-violet-400/30 bg-black shadow-sm">
            <img
              src="/codephoria-logo.jpg"
              alt="Codephoria"
              className="h-9 w-9 object-contain"
            />
          </span>
          <span className="hidden font-display leading-none sm:flex sm:flex-col">
            <span className="text-lg font-bold tracking-tight text-white">
              Codephoria
            </span>
            <span className="mt-0.5 text-xs font-semibold tracking-[0.2em] text-cyan-400">
              Bengaluru
            </span>
          </span>
        </Link>

        {/* Centered floating pill (desktop) */}
        <nav
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-violet-400/25 bg-[#0E081C]/80 p-1.5 shadow-sm backdrop-blur md:flex"
          aria-label="Primary"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onMouseEnter={() => audioEngine.playHoverTick()}
              onClick={() => audioEngine.playClick()}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                isActive(item.path)
                  ? 'bg-violet-500/25 font-semibold text-white'
                  : 'font-medium text-[var(--text-secondary)] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            {COMMUNITY_LINKS.map((s) => (
              <a
                key={s.id}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                title={s.name}
                onMouseEnter={() => audioEngine.playHoverTick()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/25 bg-[#0E081C]/70 text-[var(--text-secondary)] transition-colors hover:border-cyan-400/60 hover:text-cyan-300"
              >
                <SocialGlyph id={s.id} className="h-4 w-4" />
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={() => toggleAudio()}
            onMouseEnter={() => audioEngine.playHoverTick()}
            aria-label={audioEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className={`hidden h-9 w-9 items-center justify-center rounded-full border transition-colors sm:inline-flex ${
              audioEnabled
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                : 'border-violet-400/25 bg-[#0E081C]/70 text-[var(--text-muted)] hover:border-violet-400/50 hover:text-white'
            }`}
          >
            {audioEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setTerminalOpen((prev) => !prev);
            }}
            onMouseEnter={() => audioEngine.playHoverTick()}
            aria-label="Open command shell"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-violet-400/25 bg-[#0E081C]/70 px-3 font-mono text-xs text-[var(--text-secondary)] transition-colors hover:border-cyan-400/50 hover:text-white sm:inline-flex"
          >
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            <span>⌘K</span>
          </button>

          <a
            href="https://whatsapp.com/channel/0029Vb9ODHn7dmeh3qA8BN0j"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => audioEngine.playClick()}
            className="mecha-btn mecha-btn--solid mecha-btn--sm"
          >
            Join
          </a>

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-violet-400/25 bg-[#0E081C] text-white md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="mx-6 mb-4 md:hidden">
          <nav className="flex flex-col gap-1 rounded-2xl border border-violet-400/25 bg-[#0E081C]/95 p-2 shadow-lg backdrop-blur">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`rounded-xl px-4 py-2.5 text-sm transition-colors ${
                  isActive(item.path)
                    ? 'bg-violet-500/25 font-semibold text-white'
                    : 'font-medium text-[var(--text-secondary)] hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
