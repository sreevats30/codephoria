import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Clock, MapPin } from 'lucide-react';
import type { CodephoriaEvent } from '../../../shared/types';
import { audioEngine } from '../../lib/audio';
import { CountdownTicker } from '../ui/CountdownTicker';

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

  const statusStyles =
    event.status === 'LIVE'
      ? 'border-cyan-400/25 bg-cyan-500/10 text-cyan-300'
      : event.status === 'UPCOMING'
      ? 'border-violet-400/25 bg-violet-500/10 text-violet-300'
      : 'border-white/10 bg-white/[0.04] text-zinc-500';

  const content = (
    <div className="group flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111016] p-6 transition hover:border-white/[0.18]">
      <div>
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${statusStyles}`}>
              {event.status === 'LIVE' && (
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              )}
              {event.status === 'LIVE'
                ? 'Open'
                : event.status === 'UPCOMING'
                ? 'Upcoming'
                : 'Archived'}
            </span>
            <span className="text-zinc-500">{event.domain}</span>
          </div>
          <CountdownTicker targetIso={targetIso} status={event.status} compact />
        </div>

        <h3 className="mt-4 font-display text-xl font-medium tracking-tight text-white">
          {event.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400">
          {event.subtitle}
        </p>

        <div className="mt-5 space-y-2 border-t border-white/[0.06] pt-4 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-zinc-500" />
            <span>{formatEventDate(event.starts_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-zinc-500" />
            <span className="truncate">{event.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-zinc-500" />
            <span>{event.format}</span>
          </div>
        </div>
      </div>

      {interactiveLink && (
        <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-4 text-xs font-medium text-zinc-300 transition group-hover:text-white">
          <span>{event.registration_url ? 'Register via KonfHub' : 'View event'}</span>
          <ArrowUpRight className="h-4 w-4 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
        </div>
      )}
    </div>
  );

  if (!interactiveLink) return content;

  return (
    <Link
      to={`/events/${event.slug}`}
      onClick={() => audioEngine.playClick()}
      className="block h-full focus:outline-none"
    >
      {content}
    </Link>
  );
}
