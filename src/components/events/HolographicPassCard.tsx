import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin } from 'lucide-react';
import type { CodephoriaEvent } from '../../../shared/types';
import { audioEngine } from '../../lib/audio';
import { CountdownTicker } from '../ui/CountdownTicker';
import MechaPanel from '../ui/MechaPanel';

interface HolographicPassCardProps {
  event: CodephoriaEvent;
  interactiveLink?: boolean;
}

function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'TBA';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HolographicPassCard({
  event,
  interactiveLink = true,
}: HolographicPassCardProps) {
  const targetIso =
    Date.parse(event.starts_at) > Date.now() ? event.starts_at : event.ends_at;

  const statusChip =
    event.status === 'LIVE'
      ? 'bg-cyan-500/15 text-cyan-300'
      : event.status === 'UPCOMING'
      ? 'bg-fuchsia-500/15 text-fuchsia-300'
      : 'bg-white/10 text-[var(--text-muted)]';

  const card = (
    <MechaPanel
      ticks
      label={event.serial_id}
      index={event.domain}
      className="group h-full transition-transform duration-300 hover:-translate-y-1"
      bodyClassName="flex h-full flex-col justify-between p-6 sm:p-7"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={`mecha-chip ${statusChip}`}>
            {event.status === 'LIVE'
              ? 'Open'
              : event.status === 'UPCOMING'
              ? 'Upcoming'
              : 'Archived'}
          </span>
          <CountdownTicker targetIso={targetIso} status={event.status} compact />
        </div>

        <h3 className="mt-4 font-display text-2xl font-bold tracking-tight text-white">
          {event.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
          {event.subtitle}
        </p>

        <div className="mt-5 space-y-2 border-t border-violet-400/20 pt-4 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-fuchsia-300" />
            <span>{formatEventDate(event.starts_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-cyan-300" />
            <span className="truncate">{event.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-violet-300" />
            <span>{event.format}</span>
          </div>
        </div>
      </div>

      {interactiveLink && (
        <div className="mt-6 flex items-center justify-between border-t border-violet-400/20 pt-4 font-mono text-xs font-semibold uppercase tracking-wider text-cyan-300">
          <span>{event.registration_url ? 'Register via KonfHub' : 'View Event'}</span>
          <span className="mecha-btn-arrow">→</span>
        </div>
      )}
    </MechaPanel>
  );

  if (!interactiveLink) return card;

  return (
    <Link
      to={`/events/${event.slug}`}
      onClick={() => audioEngine.playClick()}
      className="block h-full focus:outline-none"
    >
      {card}
    </Link>
  );
}
