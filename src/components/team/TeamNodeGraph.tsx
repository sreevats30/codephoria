import { useEffect, useRef, useState } from 'react';
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import type { TeamDomain, TeamMember } from '../../../shared/types';
import { audioEngine } from '../../lib/audio';

interface GraphNode extends SimulationNodeDatum {
  id: string;
  label: string;
  sublabel: string;
  kind: 'domain' | 'member';
  domain: TeamDomain;
  color: string;
  radius: number;
  member?: TeamMember;
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
}

const DOMAIN_COLORS: Record<TeamDomain, string> = {
  SYSTEMS: '#D946EF',
  SECURITY: '#22D3EE',
  WEBGL: '#A855F7',
  'AI/ML': '#818CF8',
  INFRA: '#38BDF8',
};

const ALL_DOMAINS: TeamDomain[] = ['SYSTEMS', 'SECURITY', 'WEBGL', 'AI/ML', 'INFRA'];

export function TeamNodeGraph({
  members,
  selectedId,
  onSelectMember,
}: {
  members: TeamMember[];
  selectedId: string | null;
  onSelectMember: (member: TeamMember) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragNodeRef = useRef<GraphNode | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const pulseRef = useRef<number>(0);
  const [pulseCount, setPulseCount] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 720;
    const height = 460;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const domainNodes: GraphNode[] = ALL_DOMAINS.map((dom, idx) => ({
      id: `dom-${dom}`,
      label: dom,
      sublabel: 'Domain',
      kind: 'domain',
      domain: dom,
      color: DOMAIN_COLORS[dom],
      radius: 20,
      x: width * 0.25 + ((idx % 3) * width) / 4,
      y: height * 0.35 + (Math.floor(idx / 3) * height) / 3,
    }));

    const memberNodes: GraphNode[] = members.map((m) => ({
      id: m.id,
      label: m.name.split(' ')[0],
      sublabel: `@${m.handle}`,
      kind: 'member',
      domain: m.primary_domain,
      color: DOMAIN_COLORS[m.primary_domain] || '#A855F7',
      radius: 14,
      member: m,
    }));

    const nodes = [...domainNodes, ...memberNodes];
    const links: GraphLink[] = [];
    for (const m of members) {
      for (const dom of m.domains) {
        links.push({ source: m.id, target: `dom-${dom}` });
      }
    }

    const sim = forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        forceLink<GraphNode, GraphLink>(links)
          .id((d) => d.id)
          .distance(108)
          .strength(0.55)
      )
      .force('charge', forceManyBody().strength(-250))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collide', forceCollide<GraphNode>((d) => d.radius + 18));

    let raf = 0;

    const render = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        20,
        width / 2,
        height / 2,
        width * 0.65
      );
      grad.addColorStop(0, 'rgba(139, 92, 246, 0.08)');
      grad.addColorStop(1, 'rgba(6, 5, 11, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const pulseT = (performance.now() * 0.001 + pulseRef.current) % 1;

      for (const link of links) {
        const s = link.source as GraphNode;
        const t = link.target as GraphNode;
        if (s.x === undefined || s.y === undefined || t.x === undefined || t.y === undefined) continue;
        const active =
          hoveredIdRef.current === s.id ||
          hoveredIdRef.current === t.id ||
          selectedId === s.id ||
          selectedId === t.id;

        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(t.x, t.y);
        ctx.strokeStyle = active ? 'rgba(196, 181, 253, 0.65)' : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = active ? 1.5 : 1;
        ctx.stroke();

        const px = s.x + (t.x - s.x) * pulseT;
        const py = s.y + (t.y - s.y) * pulseT;
        ctx.beginPath();
        ctx.arc(px, py, active ? 2.2 : 1.4, 0, Math.PI * 2);
        ctx.fillStyle = active ? '#22D3EE' : 'rgba(167, 139, 250, 0.4)';
        ctx.fill();
      }

      for (const node of nodes) {
        if (node.x === undefined || node.y === undefined) continue;
        const isSelected = selectedId === node.id;
        const isHovered = hoveredIdRef.current === node.id;

        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = node.color;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = node.kind === 'domain' ? '#130E24' : '#0B0914';
        ctx.fill();
        ctx.lineWidth = node.kind === 'domain' ? 1.6 : 1.3;
        ctx.strokeStyle = node.color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.kind === 'domain' ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.fill();

        ctx.font =
          node.kind === 'domain'
            ? '600 10px "JetBrains Mono", monospace'
            : '500 11px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = node.kind === 'domain' ? '#F5F3FF' : '#D4D0E5';
        ctx.fillText(node.label, node.x, node.y + node.radius + 15);
      }

      ctx.restore();
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    const getPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const findHit = (x: number, y: number) =>
      nodes.find(
        (n) =>
          n.x !== undefined &&
          n.y !== undefined &&
          Math.hypot(n.x - x, n.y - y) <= n.radius + 8
      );

    const onPointerDown = (e: PointerEvent) => {
      const pos = getPos(e);
      const hit = findHit(pos.x, pos.y);
      if (hit) {
        dragNodeRef.current = hit;
        hit.fx = hit.x;
        hit.fy = hit.y;
        sim.alphaTarget(0.28).restart();
        canvas.setPointerCapture(e.pointerId);
        if (hit.member) {
          audioEngine.playClick();
          onSelectMember(hit.member);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const pos = getPos(e);
      if (dragNodeRef.current) {
        dragNodeRef.current.fx = Math.max(30, Math.min(width - 30, pos.x));
        dragNodeRef.current.fy = Math.max(30, Math.min(height - 30, pos.y));
        return;
      }
      const hit = findHit(pos.x, pos.y);
      hoveredIdRef.current = hit?.id || null;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragNodeRef.current) {
        dragNodeRef.current.fx = null;
        dragNodeRef.current.fy = null;
        dragNodeRef.current = null;
        sim.alphaTarget(0);
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    return () => {
      cancelAnimationFrame(raf);
      sim.stop();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
    };
  }, [members, onSelectMember, selectedId, pulseCount]);

  return (
    <div
      ref={containerRef}
      className="hud-panel overflow-hidden rounded-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3 text-xs">
        <span className="text-[var(--text-secondary)]">
          Drag any node to explore domain collaborations
        </span>
        <button
          type="button"
          onClick={() => {
            audioEngine.playCipherLock();
            pulseRef.current += 0.35;
            setPulseCount((c) => c + 1);
          }}
          className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white transition hover:border-violet-400/40"
        >
          Send Signal
        </button>
      </div>
      <canvas ref={canvasRef} className="block w-full touch-none" />
    </div>
  );
}
