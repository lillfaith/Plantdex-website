import type { Metadata } from 'next';
import Link from 'next/link';
import { printedCardsInDeckOrder } from '@/lib/deck';
import { FIELD_CARDS } from '@/lib/field-cards';
import { HerbGrid } from '@/components/herbdex/HerbGrid';
import { CollectionHeader } from '@/components/herbdex/CollectionHeader';
import { FirstQuestCard } from '@/components/herbdex/FirstQuestCard';
import { ResearchTeaser } from '@/components/research/ResearchTeaser';
import { FieldBoardCard } from '@/components/leaderboard/FieldBoardCard';
import { RecentFindsStrip } from '@/components/herbdex/RecentFindsStrip';
import { EncounterRateNote, SafetyNotice } from '@/components/SafetyNotice';
import { BeyondCollection } from '@/components/collection/BeyondCollection';
import { LocalProgressNotice } from '@/components/auth/LocalProgressNotice';
import { TrackView } from '@/components/analytics/TrackView';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { DeckCta } from '@/components/shop/DeckCta';
import { CURRENT_COLLECTION } from '@/lib/collection';
import { FirstUseHint } from '@/components/ui/FirstUseHint';
import { ExpansionJumpBar, ExpansionSection } from '@/components/expansion/ExpansionSection';

export const metadata: Metadata = {
  title: 'My Collection',
  description:
    'Track the wild plants you have found in real life, earn XP, and complete your Plantdex collection.',
};

export default function HerbdexPage() {
  const herbs = printedCardsInDeckOrder();
  /*
   * Sorted by the number printed on the artwork (#48-51), which is what puts them after
   * #45 rather than anywhere else. `cardNumberInCollection` is their position WITHIN Field
   * Cards (#01-04) and is the wrong key here: the grid is ordered by the deck-wide number
   * a player reads off the card in front of them.
   */
  const fieldCards = [...FIELD_CARDS].sort((a, b) => a.cardNumber - b.cardNumber);

  return (
    <main id="main" data-ground="midnight" data-palette="card" className="mx-auto max-w-6xl px-4 pt-6 pb-8 sm:py-8">
      <PageAtmosphere theme="collection" />
      <TrackView event="herbdex_opened" />
      {/* Above the header, because it is about that progress, and inline in the page flow
          rather than a modal so it never interrupts anyone. It renders nothing until a
          signed-out player has enough collection to be worth protecting. */}
      <LocalProgressNotice />
      <h1 className="sr-only">My Collection</h1>
      <p className="d2-cap mt-1">
        Spotted something growing?{' '}
        <Link href="/scan" className="font-bold text-violet-50 underline underline-offset-4">
          Identify a plant
        </Link>
      </p>
      <ExpansionJumpBar />
      <div className="mt-2">
        <HerbGrid herbs={herbs} fieldCards={fieldCards} />
      </div>
      <ExpansionSection />

      {/* TWO PLAIN LINES WHERE THREE SHORTCUT TILES WERE. Plant ID has to stay reachable from
          the Collection in words a person would look for (`plant-id-safety.test.ts`), and the
          Seed Shelf is a kept thing that is effectively lost if nothing here points at it
          (`launch-loop.test.ts`). Text, not rectangles: the primary nav carries Scan too. */}
      <nav aria-label="More ways to explore" className="d2-body mt-6 space-y-1 text-center text-violet-100">
        <p>
          Found a plant with no card?{' '}
          <Link
            href="/seed-shelf"
            className="tap-44 inline-flex items-center font-bold text-violet-50 underline decoration-2 underline-offset-4"
          >
            Open your Seed Shelf
          </Link>
        </p>
      </nav>

      <p className="d2-cap mt-6 text-center tracking-wide uppercase">
        {CURRENT_COLLECTION.size} cards · {CURRENT_COLLECTION.shortName}
      </p>
      <p className="d2-cap mt-1 hidden text-center sm:block">
        {CURRENT_COLLECTION.shortName} is the {CURRENT_COLLECTION.size}-card physical Plantdex
        deck. Found a plant in the wild? Open its card and log it.
      </p>

      {/* The full Field Naturalist panel folds away on every width: the cards are the page. Collapsed by default, a
          native <details> so it is keyboard-operable with no script; the panel inside is unchanged and stays mounted. */}
      <details className="panel group mt-6 px-3" data-part="progress">
        <summary className="tap-44 flex cursor-pointer list-none items-center justify-between gap-2 text-[0.8rem] font-extrabold tracking-[0.08em] uppercase ">
          <span>Your progress</span>
          <span aria-hidden="true" className="text-violet-400 transition-transform group-open:rotate-90">&rsaquo;</span>
        </summary>
        <div className="pb-3">
          <CollectionHeader />
        </div>
      </details>

      {/* The Field Board's door, directly beneath your progress. */}
      <div className="mt-8" data-part="board">
        <FieldBoardCard />
      </div>

      {/* Renders only while the collection is genuinely empty, and carries its own scan button:
          the page no longer has a row of shortcuts for a first-time player to find it in. */}
      <FirstQuestCard />
      <FirstUseHint id="collection" />

      <div className="mt-3" data-part="recent">
        <RecentFindsStrip />
      </div>

      <div className="mt-3" data-part="research">
        <ResearchTeaser />
      </div>


      {/* The deck's own explanation of Encounter Rate, so the game term is not read as a
          statement about how safe or potent a plant is. Behind a disclosure because it is
          reference text: available to anyone who wonders, not occupying the page for
          everyone who doesn't. The wording is the card's and must not be paraphrased. */}
      <details className="panel mt-8 p-4">
        <summary className="cursor-pointer text-xs font-bold tracking-wide text-violet-300 uppercase">
          About encounter rate
        </summary>
        <div className="mt-2">
          <EncounterRateNote />
        </div>
      </details>

      <div className="mt-8">
        <BeyondCollection />
      </div>

      <div className="panel mt-10 p-4">
        <DeckCta placement="herbdex" />
      </div>

      <div className="mt-10">
        <SafetyNotice variant="brief" />
      </div>
    </main>
  );
}
