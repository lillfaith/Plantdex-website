'use client';

import { useEffect, useMemo, useRef } from 'react';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import Link from 'next/link';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { AccountDataSection } from '@/components/auth/AccountDataSection';
import { resolveProfile } from '@/lib/player-profile';
import { useProfileStore } from '@/lib/profile-store';
import { profileStats } from '@/lib/profile-stats';
import { EYEBROW, MICRO_LABEL } from '@/components/ui/accents';
import { StatePicker } from '@/components/quests/StatePicker';
import { Cabinet } from './Cabinet';
import { startWalkthrough } from '@/lib/walkthrough';
import { EditProfilePanel } from './EditProfilePanel';
import { GardenPreview } from './GardenPreview';
import { AchievementsSection } from './AchievementsSection';
import { ProfileHero } from './ProfileHero';
import { FieldRecord } from './FieldRecord';
import { HabitatIdentity } from './HabitatIdentity';
import { FieldCardsHeld } from './FieldCardsHeld';
import { PinnedAchievements, proudestThree } from './PinnedAchievements';
import { RecentFinds } from './RecentFinds';
import { CommunityInvite } from '@/components/community/CommunityInvite';
import { HomeAreaRow } from './HomeAreaRow';
import { UnconfirmedEmailNote } from '@/components/auth/UnconfirmedEmailNote';
import { NotificationSettings } from '@/components/notifications/NotificationSettings';

/**
 * The profile, assembled.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * SIX SURFACES, NOT ONE. The page first shipped as nine consecutive `.panel` rectangles —
 * same background, same hairline, same uppercase eyebrow — which is why nothing on it read
 * as more important than anything else. It now runs down a deliberate ramp:
 *
 *   game-panel     the hero, and only the hero. The page's whole neon budget.
 *   panel          the gameplay sections: field record, habitats, garden.
 *   field-panel    reference: recent finds, the editor.
 *   science-panel  the flattest: the cabinet.
 *   sunken         recesses INSIDE those — stat tiles, cabinet slots.
 *   no surface     the trophies, floating on the page ground.
 *
 * Nothing here invents a colour or a surface: every one of those is a utility that already
 * existed for the plant page, plus `sunken`, which is the missing step below `.panel`.
 *
 * NOTHING IS FETCHED THAT IS NOT ALREADY IN MEMORY. The whole page derives from
 * `HerbdexState` — the same state the Herbdex, the Garden and the achievement shelf read —
 * plus one small row of chosen settings.
 *
 * NO `SafetyNotice`, DELIBERATELY. Every page that discusses ingestion, preparation,
 * identification or medicinal tradition carries one; this page discusses none of them. A
 * notice repeated onto a page that raises no such risk is how the notices on the pages that
 * DO raise one stop being read. No `DeckCta` either — four placements, one per page, fixed.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * SPACING IS PART OF THE HIERARCHY. The gaps are uneven on purpose: wide after the hero and
 * around the floating trophies, tight between the two gameplay sections that belong
 * together. An even rhythm is what made nine sections read as one list.
 */
export function ProfileView() {
  const settingsRef = useRef<HTMLDetailsElement>(null);
  // Closed by default, but a link that points inside Settings (#profile-account, #profile-data) opens it first.
  useEffect(() => {
    const open = () => {
      if (/^#profile-(settings|account|data)$/.test(window.location.hash)) settingsRef.current?.setAttribute('open', '');
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);
  const { state, ready: collectionReady } = useHerbdex();
  const { configured, ready: authReady, user, signOut } = useAuth();
  const { profile: stored, ready: profileReady, save, error } = useProfileStore();

  const stats = useMemo(() => profileStats(state), [state]);
  const profile = useMemo(() => resolveProfile(stored, state), [stored, state]);
  const proudest = useMemo(() => proudestThree(state, profile.pinnedAchievementIds, collectionReady), [state, profile.pinnedAchievementIds, collectionReady]);

  // Both stores must have spoken. Editing before then could write a placeholder over a real
  // row, which is the same reason every mutating method on the collection store needs
  // `ready` first.
  const ready = collectionReady && profileReady;

  // "Edit profile" and the signature chooser open the one editor (a disclosure further down) and bring it into view. Nothing is duplicated; the links only point.
  const openSection = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    const details = target instanceof HTMLDetailsElement ? target : target.querySelector('details');
    if (details) details.open = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    (details?.querySelector('summary') as HTMLElement | null)?.focus({ preventScroll: true });
  };

  return (
    <main id="main" data-restore="v1" className="mx-auto max-w-4xl px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <PageAtmosphere theme="home" />
      <nav aria-label="Breadcrumb" className="mb-2">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-violet-300 hover:text-gold-400"
        >
          ← Plantdex
        </Link>
      </nav>

      <h1 className="sr-only">Your profile</h1>

      {/*
        EDIT PROFILE, WHERE THE PROFILE IS. The editor is a disclosure further down the page (it has
        to stay mounted at a fixed position, see below), which hid it from anybody who did not scroll
        past everything. This opens that same disclosure and brings it into view, so there is still
        one editor and one place it lives. Small white text in the hero's corner, inset from the
        clipped edge; the page's fixed header marks sit above the hero and never over it.
      */}
      {/* Order: record, habitats and Field Cards, Field Board note, proudest three, all achievements, recent finds and garden, editor and cabinet, tour, community, then Settings. */}
      <ProfileHero
        profile={profile}
        stats={stats}
        state={state}
        onChooseSignature={() => openSection('edit-profile')}
        action={
          <button type="button" onClick={() => openSection('edit-profile')} className="tap-44 text-xs font-semibold text-white underline-offset-2 hover:underline focus-visible:underline">
            Edit profile
          </button>
        }
      />

      {/*
        RENDERED UNCONDITIONALLY, AT A FIXED POSITION. Saving re-renders the hero above this; an editor mounted inside a branch that changed would
        be recreated underneath itself. It is hidden while closed and opened by the hero's "Edit profile" button, so it has no tab of its own.
        It is disabled rather than removed while the stores load.
      */}
      <div className="mt-4 empty:hidden">
        <EditProfilePanel
          profile={stored}
          state={state}
          stats={stats}
          onSave={save}
          disabled={!ready}
          error={error}
        />
      </div>

      {/* Clearance for the sidekick, which stands on the hero's floor and overlaps its bottom edge on a phone. */}
      <div className="mt-8 space-y-3 sm:mt-6">
        <FieldRecord stats={stats} />
        <HabitatIdentity stats={stats} />
        <FieldCardsHeld />
      </div>

      {/*
        THE FIELD BOARD, FROM THE PAGE THAT OWNS THE DISPLAY NAME IT WOULD PUBLISH. One line, not a panel, and deliberately not a
        standing: this page is owner-only and printing a rank on it would make the profile a scoreboard.
      */}
      <p className="mt-7 text-xs text-violet-400">
        Your collection also adds up to a field score. The{' '}
        <Link href="/leaderboard" className="underline underline-offset-2 hover:text-violet-200">
          Field Board
        </Link>{' '}
        ranks players who ask to be listed — it shows the display name you set above, and
        never your notes, photographs or places.
      </p>

      {/* The trophies float on the page ground. They are the player's achievements: pinned and earned first, then the newest earned. */}
      <div className="mt-7">
        <PinnedAchievements ids={proudest} />
      </div>

      <div className="mt-7">
        <AchievementsSection />
      </div>

      <div className="mt-7 space-y-3">
        <RecentFinds finds={stats.recentFinds} />
        <Cabinet state={state} stats={stats} />
        {/* Room above for the sprites, which stand proud of the strip's top edge. */}
        <div className="pt-2">
          <GardenPreview entries={stats.gardenPreview} />
        </div>
      </div>

      {/* Replay the guided tour of the app. It reads and writes nothing of the collection. */}
      <p className="mt-7 text-center text-xs text-violet-300">
        New here, or want a refresher?{' '}
        <button
          type="button"
          onClick={startWalkthrough}
          className="tap-44 inline-flex items-center font-bold text-gold-300 underline underline-offset-2 hover:text-gold-400"
        >
          Replay the guided tour
        </button>
      </p>

      <CommunityInvite className="mt-5" />

      {/*
        ── SETTINGS ─────────────────────────────────────────────────────────────
        Everything that is a setting or an account matter, in one section at the foot of the page: state, reminders, account,
        privacy, download and delete. A visible section with a tab-style header, never a collapsed disclosure.

        `AccountDataSection` sits OUTSIDE the signed-in branch, and that is load-bearing. Deleting an account signs the player out,
        which unmounts every signed-in branch, including, if it were nested in one, the confirmation dialog reporting the result,
        mid-sentence. It is the only caller, so the irreversible action is offered in one place. Same rule as the editor above.

        Still no `SafetyNotice`: a state, an email address and a delete button raise no question of ingestion, preparation,
        identification or medicinal tradition.
      */}
      {/* COLLAPSED BY DEFAULT (owner, 2026-12-15): the controls are one tap away, but the page ends on the player's own record, not a long list of settings.
          The children stay mounted while closed, so deleting an account still cannot unmount its own dialog. */}
      <details ref={settingsRef} id="profile-settings" className="group mt-8" data-profile-settings>
        <summary
          id="profile-settings-heading"
          className={`${EYEBROW} flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-violet-600/60 bg-plum-900/70 px-4 py-2 text-gold-300 group-open:rounded-b-none group-open:border-b-0 [&::-webkit-details-marker]:hidden`}
        >
          Settings
          <span aria-hidden="true" className="text-lg text-violet-300 transition-transform group-open:rotate-90 motion-reduce:transition-none">&rsaquo;</span>
        </summary>
        <div className="space-y-3 rounded-b-2xl border border-t-0 border-violet-600/60 bg-plum-950/40 p-3 sm:p-4">
          <section aria-labelledby="settings-state" className="science-panel px-4 py-1">
            <h3 id="settings-state" className="sr-only">State</h3>
            <StatePicker variant="row" />
          </section>

          <HomeAreaRow />

          <NotificationSettings />

          <div id="profile-account" className="scroll-mt-20 space-y-3" data-profile-account>
            <h3 className={`${EYEBROW} px-1 text-mystery-purple`}>Account</h3>

            {configured && authReady && user && (
              <section className="science-panel p-4 sm:p-5">
                <p className={`${MICRO_LABEL} text-violet-400`}>Signed in as</p>
                <p className="mt-1 truncate text-sm font-bold text-violet-100">{user.email}</p>
                <UnconfirmedEmailNote />
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="mt-4 inline-flex min-h-11 items-center rounded-full border border-violet-500 px-5 text-sm font-semibold text-violet-200 hover:bg-plum-600"
                >
                  Sign out
                </button>
              </section>
            )}

            {configured && authReady && !user && (
              <section className="science-panel p-4 sm:p-5">
                <p className={`${MICRO_LABEL} text-violet-400`}>Not signed in</p>
                <p className="mt-1.5 text-sm text-violet-200">
                  Your collection lives in this browser only, and clearing site data would take it
                  with no way back.
                </p>
                <Link
                  href="/account"
                  className="mt-4 inline-flex min-h-11 items-center rounded-full border border-violet-500 px-5 text-sm font-semibold text-violet-200 hover:bg-plum-600"
                >
                  Sign in or create an account
                </Link>
              </section>
            )}
          </div>

          <Link
            href="/privacy/"
            className="science-panel flex min-h-12 items-center justify-between gap-3 px-4 text-base font-semibold text-violet-50"
          >
            Privacy
            <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
          </Link>

          <div id="profile-data" className="scroll-mt-20">
            <AccountDataSection userId={user?.id} email={user?.email ?? undefined} />
          </div>
        </div>
      </details>

      <p className="mt-6 px-1 text-xs text-violet-400">
        This profile is yours alone — nobody else can see it. It shows no journal notes and
        nothing about where you have been. Your email address appears here only because you
        are the one reading it.
      </p>
    </main>
  );
}
