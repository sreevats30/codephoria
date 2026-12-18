import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Table as TableIcon, Search } from 'lucide-react';
import type { CodephoriaEvent, EventDomain, EventStatus } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { CountdownTicker } from '../components/ui/CountdownTicker';
import { HolographicPassCard } from '../components/events/HolographicPassCard';
import MechaPanel from '../components/ui/MechaPanel';

type ViewMode = 'grid' | 'table';

export function EventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<CodephoriaEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [domainFilter, setDomainFilter] = useState<EventDomain | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<EventStatus | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [selectedRow, setSelectedRow] = useState(0);

  useEffect(() => {
    api
      .getEvents()
      .then((res) => setEvents(res.events))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return events.filter((evt) => {
      if (domainFilter !== 'ALL' && evt.domain !== domainFilter) return false;
      if (statusFilter !== 'ALL' && evt.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          evt.title.toLowerCase().includes(q) ||
          evt.serial_id.toLowerCase().includes(q) ||
          evt.domain.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [domainFilter, events, query, statusFilter]);

  useEffect(() => {
    if (viewMode !== 'table' || filtered.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        setSelectedRow((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        setSelectedRow((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[selectedRow]) {
        audioEngine.playClick();
        navigate(`/events/${filtered[selectedRow].slug}`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtered, navigate, selectedRow, viewMode]);

  return (
    <div className="mx-auto max-w-6xl px-6 pt-8 pb-24 sm:pt-14">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-violet-400/20 pb-8">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Schedule &amp; Events
          </span>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Events
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
            Hackathons, Capture The Flag competitions, tech talks, and campus
            sessions hosted by Codephoria.
          </p>
        </div>

        {/* Cards <-> Table Mecha Tabs */}
        <div className="mecha-tabs">
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setViewMode('grid');
            }}
            className={`mecha-tab inline-flex items-center gap-1.5 ${
              viewMode === 'grid' ? 'mecha-tab--active' : ''
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setViewMode('table');
            }}
            className={`mecha-tab inline-flex items-center gap-1.5 ${
              viewMode === 'table' ? 'mecha-tab--active' : ''
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'LIVE', 'UPCOMING', 'ARCHIVED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setStatusFilter(st);
              }}
              className={`mecha-chip border transition ${
                statusFilter === st
                  ? 'border-fuchsia-400/60 bg-fuchsia-500/20 text-white'
                  : 'border-violet-400/20 bg-[#0E081C] text-[var(--text-muted)] hover:text-white'
              }`}
            >
              {st === 'ALL'
                ? 'All'
                : st === 'LIVE'
                ? 'Open'
                : st === 'UPCOMING'
                ? 'Upcoming'
                : 'Archived'}
            </button>
          ))}

          <span className="mx-1 h-4 w-px bg-violet-400/25" />

          {(['ALL', 'Hackathon', 'CTF', 'Tech Talk', 'Project Mentorship'] as const).map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setDomainFilter(dom);
              }}
              className={`mecha-chip border transition ${
                domainFilter === dom
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                  : 'border-violet-400/20 bg-[#0E081C] text-[var(--text-muted)] hover:text-white'
              }`}
            >
              {dom === 'ALL' ? 'All Types' : dom}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events..."
            className="w-full rounded-lg border border-violet-400/25 bg-[#0E081C] py-2 pr-3 pl-8 font-mono text-xs text-white placeholder:text-[var(--text-muted)] focus:border-cyan-400/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl border border-violet-400/15 bg-white/[0.02]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <MechaPanel className="mt-10" bodyClassName="p-12 text-center">
          <p className="font-mono text-xs text-[var(--text-muted)]">
            No events match the active filters.
          </p>
        </MechaPanel>
      ) : viewMode === 'grid' ? (
        <div
          className={`mt-8 grid gap-6 ${
            filtered.length === 1
              ? 'max-w-xl'
              : filtered.length === 2
              ? 'md:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {filtered.map((evt) => (
            <HolographicPassCard key={evt.id} event={evt} />
          ))}
        </div>
      ) : (
        <MechaPanel className="mt-8" label="Events" index={`${filtered.length} total`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-violet-400/20 font-mono text-[11px] uppercase text-[var(--text-muted)]">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Time Left</th>
                  <th className="px-4 py-3 text-right" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((evt, idx) => {
                  const active = idx === selectedRow;
                  const targetIso =
                    Date.parse(evt.starts_at) > Date.now() ? evt.starts_at : evt.ends_at;
                  return (
                    <tr
                      key={evt.id}
                      onClick={() => {
                        audioEngine.playClick();
                        navigate(`/events/${evt.slug}`);
                      }}
                      onMouseEnter={() => setSelectedRow(idx)}
                      className={`cursor-pointer border-b border-violet-400/10 transition ${
                        active ? 'bg-violet-500/15' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-cyan-300">{evt.serial_id}</td>
                      <td className="px-4 py-3.5">
                        <span className="mecha-chip bg-cyan-500/15 text-cyan-300">
                          {evt.status === 'LIVE'
                            ? 'Open'
                            : evt.status === 'UPCOMING'
                            ? 'Upcoming'
                            : 'Archived'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-white">{evt.title}</td>
                      <td className="px-4 py-3.5 text-[var(--text-secondary)]">{evt.domain}</td>
                      <td className="px-4 py-3.5">
                        <CountdownTicker targetIso={targetIso} status={evt.status} compact />
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-semibold text-cyan-300">
                        OPEN →
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </MechaPanel>
      )}
    </div>
  );
}
