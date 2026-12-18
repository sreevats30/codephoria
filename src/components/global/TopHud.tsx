import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Volume2, VolumeX, Menu, X } from 'lucide-react';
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
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        scrolled
          ? 'border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-xl'
          : 'border-b border-white/[0.05] bg-[#09090B]/60 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-20 w-full max-w-[1600px] items-center justify-between px-6 sm:h-24 sm:px-10 lg:px-14">
        <Link
          to="/"
          onMouseEnter={() => audioEngine.playHoverTick()}
          onClick={() => audioEngine.playClick()}
          className="flex items-center gap-3.5"
        >
          <img
            src="/codephoria-logo.jpg"
            alt="Codephoria"
            className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/15 sm:h-12 sm:w-12"
          />
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
              Codephoria
            </span>
            <span className="hidden text-xs text-zinc-400 sm:inline">
              Bengaluru
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex lg:gap-10" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onMouseEnter={() => audioEngine.playHoverTick()}
              onClick={() => audioEngine.playClick()}
              className={`text-[15px] transition-colors duration-150 ${
                isActive(item.path)
                  ? 'font-medium text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            {COMMUNITY_LINKS.map((s) => (
              <a
                key={s.id}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                title={`${s.name} (${s.handle})`}
                onMouseEnter={() => audioEngine.playHoverTick()}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
              >
                <SocialGlyph id={s.id} className="h-[18px] w-[18px]" />
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => toggleAudio()}
            aria-label={audioEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="hidden h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-zinc-400 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white sm:inline-flex"
          >
            {audioEnabled ? (
              <Volume2 className="h-[18px] w-[18px] text-cyan-400" />
            ) : (
              <VolumeX className="h-[18px] w-[18px]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setTerminalOpen((prev) => !prev);
            }}
            aria-label="Open command shell"
            className="hidden h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 font-mono text-xs text-zinc-300 transition hover:border-white/20 hover:text-white sm:inline-flex"
          >
            <span>⌘K</span>
          </button>

          <a
            href="https://whatsapp.com/channel/0029Vb9ODHn7dmeh3qA8BN0j"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => audioEngine.playClick()}
            className="inline-flex h-10 items-center rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 text-sm font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110"
          >
            Join community
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-zinc-300 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#09090B]/95 px-6 py-4 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-3">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`text-sm ${
                  isActive(item.path) ? 'font-medium text-white' : 'text-zinc-400'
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
