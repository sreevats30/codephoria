import { Link } from 'react-router-dom';
import { Radio, X, ArrowUpRight } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';

export function LiveBroadcastBanner() {
  const { broadcast, dismissedBroadcastId, dismissBroadcast } = useSystem();

  if (!broadcast || !broadcast.active || broadcast.id === dismissedBroadcastId) {
    return null;
  }

  const isTakeover = broadcast.level === 'TAKEOVER';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`relative z-30 border-b px-4 py-2 text-xs backdrop-blur-md transition-all ${
        isTakeover
          ? 'border-fuchsia-400/30 bg-fuchsia-950/40'
          : 'border-violet-400/20 bg-violet-950/30'
      }`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-medium text-violet-200">
            <Radio className="h-3 w-3 animate-pulse text-cyan-300" />
            LIVE UPDATE
          </span>
          <p className="text-xs text-[var(--text-primary)]">
            <span className="font-semibold">{broadcast.title}:</span>{' '}
            <span className="text-[var(--text-secondary)]">{broadcast.message}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {broadcast.cta_href && (
            <Link
              to={broadcast.cta_href}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white hover:border-white/30"
            >
              {broadcast.cta_label || 'View'}
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}
          <button
            type="button"
            onClick={dismissBroadcast}
            aria-label="Dismiss announcement"
            className="rounded p-1 text-[var(--text-muted)] hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
