import { useEffect, useState } from 'react';
import { LayoutGrid, Share2, X } from 'lucide-react';
import type { TeamMember } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { ShaderPortraitCanvas } from '../components/team/ShaderPortraitCanvas';
import { TeamNodeGraph } from '../components/team/TeamNodeGraph';

type TeamViewMode = 'grid' | 'graph';

export function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<TeamViewMode>('grid');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  useEffect(() => {
    api
      .getTeam()
      .then((res) => setMembers(res.members))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 pt-12 pb-24">
      {/* Tailark team/one style horizontal rule */}
      <div className="grid grid-cols-[auto_1fr] items-center gap-4">
        <span className="text-sm text-zinc-400">Team</span>
        <span className="h-px w-full bg-white/[0.08]" />
      </div>

      {/* Editorial 2-column intro */}
      <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="font-display text-4xl font-medium tracking-tight text-white sm:text-5xl">
            People behind Codephoria
          </h1>
          <p className="mt-3 text-base text-zinc-400">
            Student engineers, security researchers, and builders organizing events and running
            Codephoria in Bengaluru.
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
            Roster
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setViewMode('graph');
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
              viewMode === 'graph' ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Share2 className="h-3.5 w-3.5" />
            Network
          </button>
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border border-white/[0.08] bg-[#111016]" />
          ))}
        </div>
      ) : viewMode === 'graph' ? (
        <div className="mt-12 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <TeamNodeGraph
              members={members}
              selectedId={selectedMember?.id || null}
              onSelectMember={(m) => setSelectedMember(m)}
            />
          </div>
          <div className="lg:col-span-4">
            {selectedMember ? (
              <DossierPanel member={selectedMember} onClose={() => setSelectedMember(null)} />
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#111016] p-6 text-center text-xs text-zinc-500">
                Select any member node to view their stack and projects.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => {
            const isHovered = hoveredId === member.id;
            return (
              <div
                key={member.id}
                role="button"
                tabIndex={0}
                onMouseEnter={() => {
                  setHoveredId(member.id);
                  audioEngine.playHoverTick();
                }}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  audioEngine.playClick();
                  setSelectedMember(member);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedMember(member);
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#111016] p-6 transition hover:border-white/[0.18] focus:outline-none"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <ShaderPortraitCanvas
                      seed={member.avatar_seed}
                      name={member.name}
                      domain={member.primary_domain}
                      hovered={isHovered}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-lg font-medium text-white">
                        {member.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-400">{member.role}</p>
                      <span className="mt-1 inline-block font-mono text-[11px] text-zinc-500">
                        @{member.handle}
                      </span>
                    </div>
                  </div>

                  <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {member.bio}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-4">
                  {member.stack.slice(0, 4).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] text-zinc-400"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Member Modal */}
      {viewMode === 'grid' && selectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedMember(null)}
        >
          <div className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <DossierPanel member={selectedMember} onClose={() => setSelectedMember(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

function DossierPanel({
  member,
  onClose,
}: {
  member: TeamMember;
  onClose: () => void;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[#111016] p-6 shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <ShaderPortraitCanvas
            seed={member.avatar_seed}
            name={member.name}
            domain={member.primary_domain}
            hovered
            size="lg"
          />
          <div>
            <h2 className="font-display text-xl font-medium text-white">{member.name}</h2>
            <p className="text-xs text-zinc-400">{member.role}</p>
            <div className="mt-0.5 font-mono text-[11px] text-zinc-500">@{member.handle}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="rounded-lg border border-white/10 p-1.5 text-zinc-400 transition hover:border-white/20 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-zinc-400">{member.bio}</p>

      <div className="mt-5">
        <div className="text-xs font-medium text-zinc-500">Core Stack</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {member.stack.map((s) => (
            <span
              key={s}
              className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-zinc-200"
            >
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="text-xs font-medium text-zinc-500">Projects</div>
        <div className="mt-2 space-y-2">
          {member.projects.map((p) => (
            <div
              key={p.name}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0B0A0F] px-3.5 py-2.5"
            >
              <div>
                <div className="font-mono text-xs font-medium text-white">{p.name}</div>
                <div className="mt-0.5 text-xs text-zinc-400">{p.summary}</div>
              </div>
              <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                {p.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
