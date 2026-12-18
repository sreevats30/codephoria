export const COMMUNITY_LINKS = [
  {
    id: 'whatsapp',
    name: 'WhatsApp Channel',
    handle: 'Official Channel',
    description: 'Event drops, meetup locations, and instant community updates.',
    href: 'https://whatsapp.com/channel/0029Vb9ODHn7dmeh3qA8BN0j',
    accent: '#25D366',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@codephoria.blr',
    description: 'Event recaps, speaker highlights, and campus snapshots.',
    href: 'https://www.instagram.com/codephoria.blr',
    accent: '#E1306C',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    handle: 'Codephoria',
    description: 'Announcements, partner spotlights, and alumni network.',
    href: 'https://www.linkedin.com/company/codephoria',
    accent: '#0A66C2',
  },
] as const;

export function WhatsAppIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.86 9.86 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.76 14.11c-.24.67-1.42 1.29-1.95 1.37-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.81-4.19-4.96-4.38-.15-.19-1.18-1.57-1.18-3s.75-2.13 1.02-2.42c.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.25.6.85 2.07.92 2.22.08.15.13.33.02.52-.1.2-.16.32-.31.49-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.7-.17 1.37Z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="5.2" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LinkedInIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
    </svg>
  );
}

export function SocialGlyph({ id, className }: { id: 'whatsapp' | 'instagram' | 'linkedin'; className?: string }) {
  if (id === 'whatsapp') return <WhatsAppIcon className={className} />;
  if (id === 'instagram') return <InstagramIcon className={className} />;
  return <LinkedInIcon className={className} />;
}
