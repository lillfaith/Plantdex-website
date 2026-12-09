'use client';

import { discordInviteUrl } from '@/lib/community';

/**
 * The one community invite, used on Home, the Player Profile and the profile's settings area.
 * Optional and quiet: it never interrupts, and it renders NOTHING until the owner has supplied a
 * valid Discord invite in `NEXT_PUBLIC_DISCORD_INVITE_URL`. Opens outside the app (external tab on the
 * web; the wrapper's system browser on native, via `window.open` since `@capacitor/browser` is not a
 * dependency). Sends nothing to analytics and carries no account data.
 */
export function DiscordGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={className} fill="currentColor">
      <path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.2.5a18.3 18.3 0 0 0-6.4 0L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.2 13.7.2 18.2a19.9 19.9 0 0 0 6 3l1.3-2.1c-.7-.3-1.4-.6-2-1l.5-.4a14.2 14.2 0 0 0 12.1 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.9 19.9 0 0 0 6-3c.5-5.2-.8-9.7-3.6-13.8ZM8.5 15.5c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4Zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4Z" />
    </svg>
  );
}

export function CommunityInvite({ className = '' }: { className?: string }) {
  const url = discordInviteUrl();
  if (!url) return null;

  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (process.env.NEXT_PUBLIC_NATIVE_WRAPPER === 'on') {
      e.preventDefault();
      window.open(url, '_system') ?? window.open(url, '_blank', 'noopener');
    }
  };

  return (
    <section
      aria-label="Plantdex community"
      data-testid="community-invite"
      className={`science-panel flex items-center gap-3 p-4 ${className}`}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-plum-600 text-violet-100">
        <DiscordGlyph className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-violet-100">Join the Plantdex community</p>
        <p className="mt-0.5 text-xs text-violet-300">
          Share your discoveries, celebrate milestones, suggest features and meet fellow naturalists.
        </p>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={open}
        className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-violet-300/60 px-4 text-sm font-bold text-violet-300 transition hover:bg-violet-300 hover:text-violet-deep focus-visible:ring-2 focus-visible:ring-violet-200 focus-visible:outline-none"
      >
        Join Discord
      </a>
    </section>
  );
}
