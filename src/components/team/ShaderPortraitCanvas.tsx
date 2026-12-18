import { useMemo } from 'react';

const DOMAIN_PALETTES: Record<
  string,
  { from: string; to: string; ring: string; text: string }
> = {
  SYSTEMS: {
    from: 'rgba(217, 70, 239, 0.24)',
    to: 'rgba(139, 92, 246, 0.14)',
    ring: 'rgba(217, 70, 239, 0.45)',
    text: '#F5D0FE',
  },
  SECURITY: {
    from: 'rgba(34, 211, 238, 0.24)',
    to: 'rgba(56, 189, 248, 0.12)',
    ring: 'rgba(34, 211, 238, 0.45)',
    text: '#A5F3FC',
  },
  WEBGL: {
    from: 'rgba(168, 85, 247, 0.26)',
    to: 'rgba(99, 102, 241, 0.14)',
    ring: 'rgba(168, 85, 247, 0.45)',
    text: '#E9D5FF',
  },
  'AI/ML': {
    from: 'rgba(129, 140, 248, 0.26)',
    to: 'rgba(168, 85, 247, 0.14)',
    ring: 'rgba(129, 140, 248, 0.45)',
    text: '#C7D2FE',
  },
  INFRA: {
    from: 'rgba(56, 189, 248, 0.24)',
    to: 'rgba(34, 211, 238, 0.12)',
    ring: 'rgba(56, 189, 248, 0.45)',
    text: '#BAE6FD',
  },
};

function getInitials(name?: string, seed?: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  return (seed || 'CP').slice(0, 2).toUpperCase();
}

export function ShaderPortraitCanvas({
  seed,
  name,
  domain,
  hovered,
  size = 'md',
}: {
  seed: string;
  name?: string;
  domain: string;
  hovered?: boolean;
  size?: 'md' | 'lg';
}) {
  const palette = DOMAIN_PALETTES[domain] || DOMAIN_PALETTES.WEBGL;
  const initials = useMemo(() => getInitials(name, seed), [name, seed]);
  const dimClass = size === 'lg' ? 'h-16 w-16 text-lg' : 'h-14 w-14 text-base';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border transition-all duration-200 ${dimClass}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${palette.from}, ${palette.to} 60%, #090712 100%)`,
        borderColor: hovered ? palette.ring : 'rgba(255,255,255,0.1)',
        boxShadow: hovered ? `0 0 24px -6px ${palette.ring}` : undefined,
      }}
    >
      {/* Crisp subtle geometric ring */}
      <svg
        viewBox="0 0 64 64"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
        fill="none"
      >
        <circle cx="32" cy="32" r="24" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 3" />
        <path d="M8 32H14M50 32H56M32 8V14M32 50V56" stroke="currentColor" strokeWidth="0.75" />
      </svg>

      <span
        className="relative z-10 font-display font-semibold tracking-tight"
        style={{ color: palette.text }}
      >
        {initials}
      </span>
    </div>
  );
}
