import { useEffect, useState } from 'react';

interface CountdownTickerProps {
  targetIso: string;
  status: 'LIVE' | 'UPCOMING' | 'ARCHIVED';
  compact?: boolean;
}

function formatParts(diffMs: number) {
  const safe = Math.max(0, diffMs);
  const days = Math.floor(safe / 86_400_000);
  const hours = Math.floor((safe % 86_400_000) / 3_600_000);
  const mins = Math.floor((safe % 3_600_000) / 60_000);

  const p = (n: number) => String(n).padStart(2, '0');
  return {
    d: p(days),
    h: p(hours),
    m: p(mins),
  };
}

export function CountdownTicker({ targetIso, status, compact = false }: CountdownTickerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (status === 'ARCHIVED') return;
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [status]);

  if (status === 'ARCHIVED') {
    return (
      <span className="font-mono text-xs tracking-wider text-[var(--text-muted)] tabular-nums">
        Ended
      </span>
    );
  }

  const target = Date.parse(targetIso) || Date.now();
  const parts = formatParts(target - now);

  if (compact) {
    return (
      <span className="font-mono text-xs tracking-wider text-[var(--text-primary)] tabular-nums">
        {parts.d}d:{parts.h}h:{parts.m}m
      </span>
    );
  }

  return (
    <div className="flex items-baseline gap-1 font-mono tabular-nums">
      {[
        { val: parts.d, unit: 'D' },
        { val: parts.h, unit: 'H' },
        { val: parts.m, unit: 'M' },
      ].map((slot, idx) => (
        <span key={slot.unit} className="inline-flex items-baseline">
          <span className="text-sm font-semibold text-[var(--text-primary)]">{slot.val}</span>
          <span className="ml-0.5 text-[10px] text-[var(--text-muted)]">{slot.unit}</span>
          {idx < 2 && <span className="mx-1 text-xs text-[var(--text-muted)]">:</span>}
        </span>
      ))}
    </div>
  );
}
