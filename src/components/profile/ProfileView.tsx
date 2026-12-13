'use client';

import { useMemo } from 'react';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import Link from 'next/link';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { AccountDataSection } from '@/components/auth/AccountDataSection';
import { resolveProfile } from '@/lib/player-profile';
import { useProfileStore } from '@/lib/profile-store';
import { profileStats } from '@/lib/profile-stats';
import { EYEBROW, MICRO_LABEL } from '@/components/ui/accents';
import { Cabinet } from './Cabinet';
import { startWalkthrough } from '@/lib/walkthrough';
import { EDIT_PROFILE_ID, EditProfilePanel } from './EditProfilePanel';
import { FieldRecord } from './FieldRecord';
import { GardenPreview } from './GardenPreview';
import { HabitatIdentity } from './HabitatIdentity';
import { FieldCardsHeld } from './FieldCardsHeld';
import { AchievementsSection } from './AchievementsSection';
import { PinnedAchievements } from './PinnedAchievements';
import { ProfileHero } from './ProfileHero';
import { NextActionButton } from '@/components/ui/NextActionButton';
import { RecentFinds } from './RecentFinds';
import { RegionPreferenceSection } from './RegionPreferenceSection';
import { CommunityInvite } from '@/components/community/CommunityInvite';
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
  const { state, ready: collectionReady } = useHerbdex();
  const { configured, ready: authReady, user, signOut } = useAuth();
  const { profile: stored, ready: profileReady, save, error } = useProfileStore();

  const stats = useMemo(() => profileStats(state), [state]);
  const profile = useMemo(() => resolveProfile(stored, state), [stored, state]);

  // Both stores must have spoken. Editing before then could write a placeholder over a real
  // row, which is the same reason every mutating method on the collection store needs
  // `ready` first.
  const ready = collectionReady && profileReady;

  const openEditor = () => {
    const editor = document.getElementById(EDIT_PROFILE_ID);
    if (!(editor instanceof HTMLDetailsElement)) return;
    editor.open = true;
    editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    editor.querySelector('summary')?.focus({ preventScroll: true });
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
      <ProfileHero
        profile={profile}
        stats={stats}
        state={state}
        action={
          <button
            type="button"
            onClick={openEditor}
            className="tap-44 text-xs font-semibold text-white underline-offset-2 hover:underline focus-visible:underline"
          >
            Edit profile
          </button>
        }
      />

      {/* ONE next action, from the same selectors as Home. */}
      <NextActionButton className="mx-auto mt-6 max-w-md" />

      {/* Clearance for the sidekick, which stands on the hero's floor and overlaps its
          bottom edge on a phone. Without it the creature would sit on the next section. */}
      {/* The stats, grouped under the identity: what the player has done. Settings come after, so a setting is never read as a score. */}
      <section aria-labelledby="record-heading" className="mt-8 sm:mt-6" data-profile-record>
        <h2 id="record-heading" className={`${EYEBROW} px-1 text-mystery-purple`}>Your field record</h2>
        <div className="mt-2 space-y-3">
          <FieldRecord stats={stats} />
          <HabitatIdentity stats={stats} />
          <FieldCardsHeld />
        </div>
      </section>

      <section aria-labelledby="settings-heading" className="mt-7" data-profile-settings>
        <h2 id="settings-heading" className={`${EYEBROW} px-1 text-mystery-purple`}>Settings</h2>
        <div className="mt-2 space-y-3">
          <RegionPreferenceSection />
          <NotificationSettings />
          <CommunityInvite />
        </div>
      </section>

      {/*
        THE FIELD BOARD, FROM THE PAGE THAT OWNS THE DISPLAY NAME IT WOULD PUBLISH.

        One line, not a panel, and deliberately not a standing: this page is owner-only and
        printing a rank on it would make the profile a scoreboard — the thing CLAUDE.md says
        it is not. It is here because the profile is where the display name is set, and the
        display name is the only part of a person the board ever shows.
      */}
      <p className="mt-7 text-xs text-violet-400">
        Your collection also adds up to a field score. The{' '}
        <Link href="/leaderboard" className="underline underline-offset-2 hover:text-violet-200">
          Field Board
        </Link>{' '}
        ranks players who ask to be listed — it shows the display name you set above, and
        never your notes, photographs or places.
      </p>

      {/* The trophies float on the page ground, so they get air on both sides rather than a
          border to separate them. */}
      <div className="mt-7">
        <PinnedAchievements ids={profile.pinnedAchievementIds} />
      </div>

      <div className="mt-7">
        <AchievementsSection />
      </div>

      <div className="mt-7 space-y-3">
        <RecentFinds finds={stats.recentFinds} />
        {/* Room above for the sprites, which stand proud of the strip's top edge. */}
        <div className="pt-2">
          <GardenPreview entries={stats.gardenPreview} />
        </div>
      </div>

      <div className="mt-7 space-y-3">
        {/*
          RENDERED UNCONDITIONALLY, AT A FIXED POSITION. Saving re-renders the hero at the top
          of this page; an editor mounted inside a branch that changed would be recreated
          underneath itself. It is disabled rather than removed while the stores load, so its
          position in the tree never moves.
        */}
        <EditProfilePanel
          profile={stored}
          state={state}
          stats={stats}
          onSave={save}
          disabled={!ready}
          error={error}
        />
        <Cabinet state={state} stats={stats} />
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

      {/*
        ── YOUR ACCOUNT ─────────────────────────────────────────────────────────
        Identity and data, at the foot of the page they belong to. These moved here from
        /account rather than being copied: account deletion is irreversible, and an
        irreversible action offered in two places is one somebody meets twice and trusts
        less each time. /account keeps the sign-in door and nothing else.

        `AccountDataSection` sits OUTSIDE the signed-in branch, and that is load-bearing.
        Its own comment records why: deleting an account signs the player out, which unmounts
        every signed-in branch — including, if it were nested in one, the confirmation dialog
        reporting the result, mid-sentence. Same rule as the editor above and the knowledge
        check on a plant page.

        Still no `SafetyNotice`. An email address and a delete button raise no question of
        ingestion, preparation, identification or medicinal tradition, so the page's position
        is unchanged — and a notice repeated onto a page that raises no such risk is how the
        notices on pages that DO raise one stop being read.
      */}
      <div className="mt-8 space-y-3">
        <h2 className={`${EYEBROW} px-1 text-mystery-purple`}>Your account</h2>


        {configured && authReady && user && (
          <section className="science-panel p-4 sm:p-5">
            <p className={`${MICRO_LABEL} text-violet-400`}>Signed in as</p>
            <p className="mt-1 truncate text-sm font-bold text-violet-100">{user.email}</p>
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

        <AccountDataSection userId={user?.id} email={user?.email ?? undefined} />
      </div>

      <p className="mt-6 px-1 text-xs text-violet-400">
        This profile is yours alone — nobody else can see it. It shows no journal notes and
        nothing about where you have been. Your email address appears here only because you
        are the one reading it.
      </p>
    </main>
  );
}
