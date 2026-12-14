'use client';

import Link from 'next/link';
import { FIELD_CARD_SLOTS, FIELD_CARDS_TOTAL, fieldCardProgress } from '@/lib/field-cards';
import {
  ANONYMOUS_SCOPE,
  consumeJustUnlocked,
  resolveUnlocked,
  useFieldCardUnlocks,
} from '@/lib/unlocked-field-cards';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';

/**
 * WHERE A PLAYER SEES, AND IS TOLD ABOUT, THEIR NEXT FIELD CARD NOW THAT FIELD RESEARCH HAS NO SCREEN.
 *
 * A Field Card unlocks by itself the moment XP reaches its threshold (`slotsUnlockedAt`); there is
 * nothing to claim. These two pieces only make that visible on the Collection page:
 *
 *   - `FieldCardNextLine`: how many are held, which one is next and how much XP is left, with a
 *     link down to the Field Cards section. It reads the same derived/recorded sets as the
 *     profile strip, so the three never disagree.
 *   - `FieldCardUnlockNotice`: the one-time "New Field Card unlocked" announcement for a
 *     crossing that did NOT happen inside a discovery celebration (learning a card, mastering
 *     one, an account syncing). It reads `justUnlocked`, which the provider fills at the moment
 *     of the crossing and the celebration already drains, so a crossing is announced once.
 *
 * Neither writes anything, awards anything or restates a threshold. Locked cards stay unnamed:
 * the next one is "Field Card N", exactly as the locked tiles say.
 */
export function FieldCardNextLine() {
  const { progress, ready } = useHerbdex();
  const { user } = useAuth();
  const { record } = useFieldCardUnlocks(user?.id ?? ANONYMOUS_SCOPE);
  if (!ready) return null;

  const held = resolveUnlocked(progress.xp, record).length;
  const { next, remaining } = fieldCardProgress(progress.xp);

  return (
    <p className="mt-0.5 text-[0.8rem] leading-snug text-violet-200" data-field-card-next="true">
      <span className="font-bold text-gold-300 tabular-nums">
        Field Cards {held} / {FIELD_CARDS_TOTAL}
      </span>
      {next ? (
        <>
          {' '}
          · next: Field Card {next.ordinal}, {remaining.toLocaleString()} XP to go
        </>
      ) : (
        <> · all unlocked</>
      )}{' '}
      <a href="#field-cards-heading" className="font-bold text-gold-300 underline underline-offset-2">
        See them
      </a>
    </p>
  );
}

export function FieldCardUnlockNotice() {
  const { ready } = useHerbdex();
  const { user } = useAuth();
  const { justUnlocked } = useFieldCardUnlocks(user?.id ?? ANONYMOUS_SCOPE);
  const slots = FIELD_CARD_SLOTS.filter((slot) => justUnlocked.includes(slot.ordinal));
  if (!ready || slots.length === 0) return null;

  return (
    <div
      role="status"
      data-field-card-unlock="true"
      className="mt-2 rounded-xl border border-gold-500/60 bg-gold-500/[0.1] p-3"
    >
      <p className="font-display text-base font-extrabold text-gold-plate">
        New Field Card{slots.length > 1 ? 's' : ''} unlocked
      </p>
      <ul className="mt-1 space-y-0.5 text-sm text-violet-100">
        {slots.map((slot) => (
          <li key={slot.ordinal}>
            {slot.card ? (
              <Link
                href={`/herbdex/${slot.card.id}`}
                className="font-bold text-gold-300 underline underline-offset-2"
              >
                {slot.card.commonName}
              </Link>
            ) : (
              <span className="font-bold text-gold-300">Field Card {slot.ordinal}</span>
            )}{' '}
            <span className="text-violet-200">
              {slot.card ? '' : '(artwork on its way) '}
              reached at {slot.xp.toLocaleString()} XP
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-violet-300">
        Earned with XP, not found outdoors. It is yours already; nothing to claim.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a
          href="#field-cards-heading"
          onClick={() => consumeJustUnlocked(slots.map((slot) => slot.ordinal))}
          className="inline-flex min-h-11 items-center rounded-lg border border-gold-500/70 px-3 text-sm font-bold text-gold-300"
        >
          See Field Cards
        </a>
        <button
          type="button"
          onClick={() => consumeJustUnlocked(slots.map((slot) => slot.ordinal))}
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-bold text-violet-200"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
