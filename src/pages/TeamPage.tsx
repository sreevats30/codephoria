import { useEffect, useState } from 'react';
import { LayoutGrid, Share2, GitCommitHorizontal, X } from 'lucide-react';
import type { TeamMember } from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';
import { ShaderPortraitCanvas } from '../components/team/ShaderPortraitCanvas';
import { TeamNodeGraph } from '../components/team/TeamNodeGraph';
import MechaPanel from '../components/ui/MechaPanel';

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
    <div className="mx-auto max-w-6xl px-6 pt-8 pb-24 sm:pt-14">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-violet-400/20 pb-8">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Our people
          </span>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Team
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
            Student engineers, security researchers, and creative developers organizing labs,
            writing challenges, and running Codephoria in Bengaluru.
          </p>
        </div>

        {/* Roster <-> Network Mecha Tabs */}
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
            Roster
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setViewMode('graph');
            }}
            className={`mecha-tab inline-flex items-center gap-1.5 ${
              viewMode === 'graph' ? 'mecha-tab--active' : ''
            }`}
          >
            <Share2 className="h-3.5 w-3.5" />
            Network
          </button>
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-xl border border-violet-400/15 bg-white/[0.02]" />
          ))}
        </div>
      ) : viewMode === 'graph' ? (
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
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
              <MechaPanel ticks bodyClassName="flex min-h-[260px] flex-col items-center justify-center p-6 text-center">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Select any team member node to inspect their stack and shipped projects.
                </p>
              </MechaPanel>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                className="group cursor-pointer focus:outline-none"
              >
                <MechaPanel
                  ticks
                  label={`@${member.handle}`}
                  index={member.primary_domain}
                  className="h-full transition-transform duration-300 hover:-translate-y-1"
                  bodyClassName="flex h-full flex-col justify-between p-6"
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
                        <h3 className="font-display text-lg font-bold text-white">
                          {member.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {member.role}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {member.bio}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-violet-400/15 pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {member.stack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="mecha-chip bg-violet-500/10 text-[var(--text-secondary)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <GitCommitHorizontal className="h-3.5 w-3.5 text-cyan-300" />
                        <span className="tabular-nums text-white">{member.commits_90d}</span>
                        <span>commits</span>
                      </span>
                      <span className="text-cyan-300">Profile →</span>
                    </div>
                  </div>
                </MechaPanel>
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
    <MechaPanel ticks label={`@${member.handle}`} index={member.primary_domain} bodyClassName="p-6">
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
            <h2 className="font-display text-xl font-bold text-white">{member.name}</h2>
            <p className="text-xs text-[var(--text-secondary)]">{member.role}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profile"
          className="rounded-lg border border-violet-400/25 p-1.5 text-[var(--text-muted)] transition hover:border-cyan-400/50 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-[var(--text-secondary)]">{member.bio}</p>

      <div className="mt-5">
        <div className="font-mono text-[11px] uppercase text-[var(--text-muted)]">Core Stack</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {member.stack.map((s) => (
            <span key={s} className="mecha-chip bg-violet-500/15 text-white">
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="font-mono text-[11px] uppercase text-[var(--text-muted)]">Selected Work</div>
        <div className="mt-2 space-y-2">
          {member.projects.map((p) => (
            <div
              key={p.name}
              className="flex items-center justify-between gap-3 rounded-lg border border-violet-400/15 bg-[#07040F]/80 px-3.5 py-2.5"
            >
              <div>
                <div className="font-mono text-xs font-medium text-white">{p.name}</div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{p.summary}</div>
              </div>
              <span className="mecha-chip bg-cyan-500/15 text-cyan-200">{p.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </MechaPanel>
  );
}
