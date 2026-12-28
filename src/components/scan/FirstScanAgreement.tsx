'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AGREEMENT_COPY, AGREEMENT_LINKS } from '@/lib/scan-agreement';

/**
 * The first-scan agreement sheet. Same plum sheet as the photo-consent notice, shown BEFORE it.
 * Inline, never a dialog, so it cannot be dismissed by accident. Accepting needs the checkbox.
 */
export function FirstScanAgreement({
  onAccept,
  onDecline,
  declined,
  sendNotice,
  photoCount,
}: {
  onAccept: () => void;
  onDecline: () => void;
  declined: boolean;
  /** Where the photos go (the provider disclosure), folded into this one page so there is a single acceptance. */
  sendNotice?: string[];
  photoCount?: number;
}) {
  const [checked, setChecked] = useState(false);
  return (
    <section
      aria-labelledby="scan-agreement-heading"
      data-first-scan-agreement="true"
      className="space-y-3 rounded-3xl border border-violet-500/60 bg-gradient-to-b from-violet-900/80 to-plum-900 p-5 text-violet-100 shadow-[0_0_0_3px_var(--color-plum-950)]"
    >
      <h3 id="scan-agreement-heading" className="font-display text-xl leading-snug font-extrabold text-violet-50">
        {AGREEMENT_COPY.heading}
      </h3>
      <p className="text-sm leading-relaxed">{AGREEMENT_COPY.lead}</p>
      <ul className="space-y-2">
        {AGREEMENT_COPY.sections.map((section) => (
          <li key={section.id} className="text-sm leading-relaxed">
            <span className="font-bold text-violet-50">{section.title}. </span>
            <span className="fine-print">{section.body}</span>
          </li>
        ))}
      </ul>
      {sendNotice && sendNotice.length > 0 && (
        <div data-agreement-send="true" className="space-y-1 rounded-xl bg-plum-950/50 p-3 text-sm leading-relaxed">
          <p className="font-bold text-violet-50">Sending {photoCount ?? 1} {photoCount === 1 ? 'photo' : 'photos'}</p>
          {sendNotice.map((line) => (
            <p key={line} className="fine-print">{line}</p>
          ))}
        </div>
      )}
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {AGREEMENT_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300">
            {link.label}
          </Link>
        ))}
      </p>
      <label className="flex items-start gap-3 text-sm font-semibold text-violet-50">
        <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} className="mt-1 size-5 accent-gold-500" data-agreement-checkbox="true" />
        <span>{sendNotice && sendNotice.length > 0 ? `${AGREEMENT_COPY.checkbox} I agree to send my photos for identification.` : AGREEMENT_COPY.checkbox}</span>
      </label>
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          disabled={!checked}
          onClick={onAccept}
          data-agreement-primary="true"
          className="min-h-12 rounded-full bg-gradient-to-r from-gold-500 to-pink-accent px-5 text-base font-extrabold text-plum-950 transition-transform active:scale-[0.98] disabled:opacity-50"
        >
          {sendNotice && sendNotice.length > 0 ? 'I agree and send' : AGREEMENT_COPY.accept}
        </button>
        <button type="button" onClick={onDecline} className="min-h-11 self-start rounded-full border border-violet-400/70 px-5 text-sm font-bold text-violet-100 hover:bg-violet-600/30">
          {AGREEMENT_COPY.decline}
        </button>
      </div>
      {declined && (
        <p role="status" className="text-sm text-violet-300">
          {AGREEMENT_COPY.declined}
        </p>
      )}
    </section>
  );
}
