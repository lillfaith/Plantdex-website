import { supportEmail, supportMailto } from '@/lib/leaderboard-support-contact';

/** "Contact support" as a mailto link; renders nothing at all when NEXT_PUBLIC_SUPPORT_EMAIL is unset. */
export function SupportContactLink({ subject, lead = 'Questions, or something to report?' }: { subject: string; lead?: string }) {
  const href = supportMailto(subject);
  const email = supportEmail();
  if (!href || !email) return null;
  return (
    <p className="mt-6 text-sm text-violet-200" data-support-contact>
      {lead}{' '}
      <a href={href} className="font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300">
        Contact support
      </a>{' '}
      ({email}).
    </p>
  );
}
