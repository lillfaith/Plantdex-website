'use client';

import { OPEN_PROFILE_ANCHOR_EVENT } from '@/lib/profile-anchor';
import { useEffect, useRef, useState } from 'react';
import type { Herb } from '@/lib/types';
import {
  PROFILE_TABS,
  defaultTabFor,
  lockedSectionsFor,
  rowKey,
  sectionRows,
  type ProfileAccess,
  type ProfileSectionId,
  type ProfileTabId,
  type SectionMeasure,
} from '@/lib/profile-sections';
import {
  ForagingSafetyFooter,
  HealingTraitsSection,
  PartsAndPreparations,
  TasteAromaSection,
} from './CardBackDetails';
import { HabitatSection, IdentificationSection, LookalikeSection } from './FieldNotesSections';
import { FieldDataStrip } from './FieldDataStrip';
import { SignatureCompounds } from '../chemistry/SignatureCompounds';
import { MasteryTrack } from './MasteryTrack';
import { SourcesSection } from './SourcesSection';
import { FieldNoteSources } from '../ui/FieldNoteSources';
import { TrailStopNote } from '../quests/TrailStopNote';
import { MySightings } from '../journal/MySightings';
import { HerbalPhotos, LookalikeCompare, ReferencePhotos, RegionalReferenceCredits } from './ReferencePhotos';
import { referenceImagesFor, regionalPhotosEnabled } from '@/lib/reference-images';
import { fieldNotesFor } from '@/lib/card-field-notes';
import { LockedJourney } from './JourneyPanels';
import { HabitatChips } from '../game/HabitatChip';
import { HerbalHero, PixelIcon } from './HerbalVisuals';
import { traitBadge, type TraitGlyph } from '@/lib/pixel-icons';
import { USE_LABEL } from '@/lib/deck';

/**
 * THE EXPANDED PROFILE: THREE TABS, ONE PAGE, ONE SET OF DATA.
 *
 * Field Identification is first in the bar; the Herbalism tab is the one OPEN by default (see `defaultTabFor`). Every panel stays MOUNTED and the
 * inactive ones are merely `hidden`: the Mastery panel owns the knowledge-check dialog, and
 * unmounting it on a tab change would recreate that dialog underneath itself, the bug this
 * repo has recorded fixing twice. `hidden` also keeps a panel out of the accessibility tree.
 *
 * `access` decides what each viewer may see. `locked` (not found, not revealed) still gets
 * the whole of Field Identification and the sources, because discovery unlocks personal
 * progress and rewards, never basic safety or identification. The card's own back content
 * opens on discovery, a reveal or an XP unlock; progression opens on discovery.
 *
 * The hash is the entry point from the Learn library and the card view: `#field-identification`
 * and friends open that tab, with no extra route.
 */

const MEASURE_CLASS: Record<SectionMeasure, string> = {
  wide: '',
  reading: 'max-w-2xl',
  narrow: 'max-w-xl',
  split: '',
};

const RENDERERS: Record<ProfileSectionId, (herb: Herb) => React.ReactNode> = {
  identification: (herb) => (
    <div className="space-y-8">
      <ReferencePhotos herb={herb} />
      <RegionalReferenceCredits herb={herb} />
      <IdentificationSection herb={herb} />
    </div>
  ),
  lookalikes: (herb) => (
    <div className="space-y-8">
      <LookalikeSection herb={herb} />
      <LookalikeCompare herb={herb} />
    </div>
  ),
  habitat: (herb) => <HabitatSection herb={herb} />,
  'field-data': (herb) => <FieldDataStrip herb={herb} />,
  healing: (herb) => <HealingTraitsSection herb={herb} />,
  compounds: (herb) => <SignatureCompounds herb={herb} />,
  parts: (herb) => <PartsAndPreparations herb={herb} />,
  // Rendered beside the parts, inside PartsAndPreparations, so the pair shares one row.
  preparations: () => null,
  taste: (herb) => <TasteAromaSection herb={herb} />,
  sources: (herb) => (
    <div className="space-y-3">
      <SourcesSection herb={herb} />
      <FieldNoteSources cardNumber={herb.cardNumber} />
    </div>
  ),
  mastery: (herb) => <MasteryTrack herb={herb} />,
  sightings: (herb) => <MySightings herb={herb} />,
};

const EXPANDABLE: Partial<
  Record<ProfileTabId, { ids: readonly ProfileSectionId[]; label: string }>
> = {};

const GROUP: Partial<Record<ProfileSectionId, string>> = {};

/** The Herbalism tab's collapsible sections and their summary words. */
const COLLAPSE_LABEL: Partial<Record<ProfileSectionId, string>> = {
  healing: 'Healing traits',
  compounds: 'Signature compounds',
  parts: 'Parts & preparations',
  taste: 'Taste & aroma',
  sources: 'Sources',
};

const USE_GLYPH: Record<string, TraitGlyph> = {
  digestive: 'digestive',
  tea: 'leaf',
  edible: 'edible',
  wound: 'plus',
  lungs: 'lungs',
  topical: 'sparkle',
  calm: 'moon',
  heart: 'heart',
  immune: 'shield',
  urinary: 'urinary',
  bone: 'bone',
  energy: 'energy',
};

const PLACEHOLDER: Record<ProfileTabId, string> = {
  'field-identification': '',
  'herbal-knowledge':
    'Traditional uses, compounds, preparations and taste unlock when you find this plant. The safety information above and the identification guide are always open.',
  'mastery-challenges': 'Find this plant to start its mastery journey.',
};

/** Anchors that live inside a tab open that tab too: the growth button points at the track. */
const INNER_ANCHORS: Record<string, ProfileTabId> = {
  'card-mastery': 'mastery-challenges',
};

export function ProfileTabs({ herb, access }: { herb: Herb; access: ProfileAccess }) {
  const [active, setActive] = useState<ProfileTabId>(defaultTabFor(access));
  const root = useRef<HTMLDivElement | null>(null);

  // Anything that points at a tab, or at a section inside one, opens that tab and scrolls to it: a deep link on load (#herbal-knowledge), a hash change, a click on a
  // link to such an anchor (next/link changes the hash with pushState, which fires no hashchange, and a plain anchor fires none when the hash is unchanged), and
  // the explicit `openProfileAnchor()` event. One function, so every way in behaves the same.
  useEffect(() => {
    const open = (id: string) => {
      const wanted = PROFILE_TABS.find((tab) => tab.id === id)?.id ?? INNER_ANCHORS[id] ?? null;
      if (!wanted) return false;
      setActive(wanted);
      // Wait for the panel that was hidden to be showing before scrolling to it.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          (INNER_ANCHORS[id] ? document.getElementById(id) : root.current)?.scrollIntoView({ block: 'start' });
        });
      });
      return true;
    };
    const fromHash = () => open(window.location.hash.replace(/^#/, ''));
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!link) return;
      const url = new URL(link.href, window.location.href);
      if (url.pathname.replace(/\/$/, '') !== window.location.pathname.replace(/\/$/, '')) return;
      open(url.hash.replace(/^#/, ''));
    };
    const onOpen = (event: Event) => open(String((event as CustomEvent).detail ?? ''));
    fromHash();
    window.addEventListener('hashchange', fromHash);
    window.addEventListener(OPEN_PROFILE_ANCHOR_EVENT, onOpen);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', fromHash);
      window.removeEventListener(OPEN_PROFILE_ANCHOR_EVENT, onOpen);
      document.removeEventListener('click', onClick);
    };
  }, []);

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = PROFILE_TABS.length - 1;
    const next =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    const tab = PROFILE_TABS[next]!;
    setActive(tab.id);
    document.getElementById(`tab-${tab.id}`)?.focus();
  }

  const waiting = new Set(lockedSectionsFor(access).map((section) => section.tab));

  return (
    <div ref={root} id="profile" className="scroll-mt-20">
      <div
        role="tablist"
        aria-label="Plant profile"
        className="grid grid-cols-3 gap-1 border-b border-violet-700"
      >
        {PROFILE_TABS.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`min-h-12 rounded-t px-1 text-[0.8rem] leading-tight font-bold transition-colors ${
                selected
                  ? 'bg-plum-700 text-gold-200 shadow-[inset_0_-4px_0_var(--color-gold-400)]'
                  : 'text-violet-300 hover:text-violet-100'
              }`}
            >
              {tab.short}
            </button>
          );
        })}
      </div>

      {PROFILE_TABS.map((tab) => {
        const rows = sectionRows(access, tab.id);
        const expandable = EXPANDABLE[tab.id];
        const placeholder =
          waiting.has(tab.id) && tab.id === 'herbal-knowledge' ? PLACEHOLDER[tab.id] : '';
        return (
          <div
            key={tab.id}
            id={`panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab.id}`}
            hidden={tab.id !== active}
            className={`eh-reading learn-ivory env-learn mt-3 ${
              tab.id === 'field-identification'
                ? 'field-guide space-y-6'
                : tab.id === 'herbal-knowledge'
                  ? 'herbal-frame space-y-2'
                  : 'space-y-4'
            }`}
          >
            {tab.id === 'field-identification' && (
              <div>
                <p className="text-sm text-violet-200">
                  {herb.commonName} ·{' '}
                  <span className="font-botanical italic">{herb.scientificName}</span>
                </p>
                {/* Moved here from the card view; the habitat classification is not lost. */}
                <HabitatChips herbId={herb.id} className="mt-3" />
              </div>
            )}
            {tab.id === 'herbal-knowledge' && access !== 'locked' && (
              /* The card's own use categories, drawn as the card's circular badges. */
              <div className="space-y-2">
                {regionalPhotosEnabled() && referenceImagesFor(herb.id).length > 0 ? (
                  <HerbalPhotos herb={herb} description={fieldNotesFor(herb)?.habitat ?? null} />
                ) : (
                  <HerbalHero herb={herb} />
                )}
                <div className="flex items-start gap-2 px-1">
                  {/* The name is already the page's heading (D2.3.1): not repeated here. */}
                  <ul
                    className="flex flex-wrap justify-start gap-1.5"
                    aria-label="Card use categories"
                  >
                    {herb.uses.map((use) => (
                      <li
                        key={use}
                        className="pixel-tile flex items-center gap-1.5 py-0.5 pr-2 pl-1"
                      >
                        <PixelIcon uri={traitBadge(USE_GLYPH[use] ?? 'leaf')} size={20} />
                        <span className="text-[0.72rem] font-bold text-violet-50">
                          {USE_LABEL[use]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {/* The field goal this plant counts toward (the Georgia trail, when it is available): part of the plant's progress, not a banner above the card. */}
            {tab.id === 'mastery-challenges' && <TrailStopNote herbId={herb.id} />}
            {tab.id === 'mastery-challenges' && access !== 'discovered' && (
              <LockedJourney
                herb={herb}
                heading="Master this plant"
                line="Find it, learn its card, then see it again. Each stage grows it in your Garden. Your field log and progress start with your first sighting."
              />
            )}
            {rows.map((row) => {
              const inFold = row.sections.every((section) => expandable?.ids.includes(section.id));
              if (inFold) return null;
              return (
                <div
                  key={rowKey(row)}
                  className={
                    row.kind === 'split' && !row.sections.some((s) => s.id === 'parts')
                      ? 'grid gap-5 lg:grid-cols-2 lg:gap-10'
                      : MEASURE_CLASS[row.sections[0].measure]
                  }
                >
                  {row.sections
                    .filter((section) => section.id !== 'preparations')
                    .map((section) =>
                      tab.id === 'herbal-knowledge' && COLLAPSE_LABEL[section.id] ? (
                        // The Herbalism tab is a stack of collapsed sections: the first (healing traits) opens by default, the rest are one tap away.
                        <details key={section.id} open={section.id === 'healing'} data-collapsible-section={section.id} className="group rounded-2xl border border-violet-600/50 bg-plum-900/40 px-2 py-1">
                          <summary className="tap-44 flex cursor-pointer list-none items-center justify-between px-2 text-sm font-extrabold tracking-wide text-gold-300 uppercase [&::-webkit-details-marker]:hidden">
                            {COLLAPSE_LABEL[section.id]}
                            <span aria-hidden="true" className="text-lg text-violet-300 transition-transform group-open:rotate-90 motion-reduce:transition-none">&rsaquo;</span>
                          </summary>
                          <div className={`pt-1 pb-2 ${GROUP[section.id] ?? ''}`}>{RENDERERS[section.id](herb)}</div>
                        </details>
                      ) : (
                        <div key={section.id} className={GROUP[section.id]}>
                          {RENDERERS[section.id](herb)}
                        </div>
                      ),
                    )}
                </div>
              );
            })}
            {expandable &&
              rows.some((row) => row.sections.some((s) => expandable.ids.includes(s.id))) && (
                <details className="rounded-xl border border-violet-700 bg-plum-900/40 p-3">
                  <summary className="min-h-11 cursor-pointer text-sm font-bold text-gold-300">
                    {expandable.label}
                  </summary>
                  <div className="mt-3 space-y-5">
                    {rows
                      .filter((row) => row.sections.every((s) => expandable.ids.includes(s.id)))
                      .map((row) => (
                        <div
                          key={rowKey(row)}
                          className={row.kind === 'split' ? 'grid gap-5 lg:grid-cols-2' : ''}
                        >
                          {row.sections.map((section) => (
                            <div key={section.id}>{RENDERERS[section.id](herb)}</div>
                          ))}
                        </div>
                      ))}
                  </div>
                </details>
              )}
            {tab.id === 'herbal-knowledge' && access !== 'locked' && (
              <ForagingSafetyFooter herb={herb} />
            )}
            {placeholder && (
              <p className="rounded-xl border border-violet-700 bg-plum-900/40 p-4 text-sm text-violet-200">
                {placeholder}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
