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
import { MICRO_LABEL } from '@/components/ui/accents';
import { Cabinet } from './Cabinet';
import { startWalkthrough } from '@/lib/walkthrough';
import { EditProfilePanel } from './EditProfilePanel';
import { GardenPreview } from './GardenPreview';
import { AchievementsSection } from './AchievementsSection';
import { ProfileHero } from './ProfileHero';
import { AchievementsPreview, FieldRecordRow, LatestFind, MoreLinks, SettingsList } from './ProfileSummary';
import './profile-compact.css';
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

  // The compact links open the existing section they name and bring it into view: the editor and the cabinet are the details
  // below, and "all achievements" opens the achievements list. Nothing is duplicated; the links only point.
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
      {/* The player card is the centrepiece; everything under it is short rows. Order: record, achievements, garden, latest find, settings. */}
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

      <div className="mt-5 space-y-5">
        <FieldRecordRow stats={stats} />
        <AchievementsPreview state={state} pinnedIds={profile.pinnedAchievementIds} ready={collectionReady} onViewAll={() => openSection('profile-achievements')} />
        <GardenPreview entries={stats.gardenPreview} />
        <LatestFind find={stats.recentFinds[0]} />
        <SettingsList onOpen={openSection} signedIn={Boolean(configured && authReady && user)} />
      </div>

      <div className="mt-4 space-y-2" data-profile-more>
        <NotificationSettings />
        <CommunityInvite />
        <MoreLinks onTour={startWalkthrough} />
      </div>

      {/* The destinations the compact links point at, unchanged. */}
      <div className="mt-5 space-y-3">
        <AchievementsSection />
        {/*
          RENDERED UNCONDITIONALLY, AT A FIXED POSITION. Saving re-renders the card at the top of this page; an editor mounted inside a
          branch that changed would be recreated underneath itself. It is disabled rather than removed while the stores load.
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

        {/* Signed in: who, and sign out. Signed out there is nothing to show here: the Account row goes to the sign-in screen. */}
        <div id="profile-account" className="scroll-mt-20" data-profile-account>
          {configured && authReady && user && (
            <section className="pf-card flex min-h-14 items-center justify-between gap-3 !py-2">
              <div className="min-w-0">
                <p className={`${MICRO_LABEL} text-violet-300`}>Signed in as</p>
                <p className="truncate text-sm font-bold text-violet-100">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-violet-500 px-4 text-sm font-semibold text-violet-200 hover:bg-plum-600"
              >
                Sign out
              </button>
            </section>
          )}
        </div>

        {/*
          `AccountDataSection` (download and delete) sits OUTSIDE the signed-in branch, and that is load-bearing: deleting an account
          signs the player out, which would unmount a nested confirmation dialog mid-sentence. It is the only caller, so the
          irreversible action is offered in one place.
        */}
        <div id="profile-data" className="scroll-mt-20">
          <AccountDataSection userId={user?.id} email={user?.email ?? undefined} />
        </div>
      </div>

      <p className="mt-5 px-1 text-xs text-violet-400">
        Only you can see this profile. It shows no journal notes and nothing about where you have been.
      </p>
    </main>
  );
}
