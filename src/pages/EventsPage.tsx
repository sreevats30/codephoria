import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Table as TableIcon, Search } from 'lucide-react';
import type { CodephoriaEvent, EventDomain, EventStatus } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { CountdownTicker } from '../components/ui/CountdownTicker';
import { HolographicPassCard } from '../components/events/HolographicPassCard';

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
    <div className="mx-auto max-w-7xl px-6 pt-12 pb-24">
      <div className="grid grid-cols-[auto_1fr] items-center gap-4">
        <span className="text-sm text-zinc-400">Events</span>
        <span className="h-px w-full bg-white/[0.08]" />
      </div>

      <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-4xl font-medium tracking-tight text-white sm:text-5xl">
            Events &amp; sessions
          </h1>
          <p className="mt-3 max-w-xl text-base text-zinc-400">
            Hackathons, CTFs, technical talks, and campus meetups hosted by Codephoria.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#111016] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setViewMode('grid');
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
              viewMode === 'grid' ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-white'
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
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
              viewMode === 'table' ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <TableIcon className="h-3.5 w-3.5" />
            Table
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'LIVE', 'UPCOMING', 'ARCHIVED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setStatusFilter(st);
              }}
              className={`rounded-md border px-3 py-1 text-xs font-medium transition ${
                statusFilter === st
                  ? 'border-violet-400/40 bg-violet-500/15 text-white'
                  : 'border-white/[0.08] bg-[#111016] text-zinc-400 hover:text-white'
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

          <span className="mx-1.5 h-4 w-px bg-white/10" />

          {(['ALL', 'Hackathon', 'CTF', 'Tech Talk', 'Project Mentorship'] as const).map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setDomainFilter(dom);
              }}
              className={`rounded-md border px-3 py-1 text-xs font-medium transition ${
                domainFilter === dom
                  ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300'
                  : 'border-white/[0.08] bg-[#111016] text-zinc-400 hover:text-white'
              }`}
            >
              {dom === 'ALL' ? 'All Types' : dom}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events..."
            className="w-full rounded-lg border border-white/[0.08] bg-[#111016] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl border border-white/[0.08] bg-[#111016]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#111016] p-12 text-center text-sm text-zinc-500">
          No events match the active filters.
        </div>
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
        <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111016]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-500">
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Time Left</th>
                  <th className="px-5 py-3.5 text-right" />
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
                      className={`cursor-pointer border-b border-white/[0.05] transition ${
                        active ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <td className="px-5 py-4">
                        <span className="rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                          {evt.status === 'LIVE'
                            ? 'Open'
                            : evt.status === 'UPCOMING'
                            ? 'Upcoming'
                            : 'Archived'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-white">{evt.title}</td>
                      <td className="px-5 py-4 text-zinc-400">{evt.domain}</td>
                      <td className="px-5 py-4">
                        <CountdownTicker targetIso={targetIso} status={evt.status} compact />
                      </td>
                      <td className="px-5 py-4 text-right font-medium text-zinc-300">
                        View →
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
