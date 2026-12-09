import Link from 'next/link';
import { DISCLAIMER } from '@/lib/deck';
import { CONTAMINATION_LABEL, CONTAMINATION_WARNING } from '@/lib/foraging-safety';
import { PlantdexIcon } from './icons/PlantdexIcon';

/**
 * Herbal safety.
 *
 * AGENTS.md treats this as non-negotiable: the site is educational, must not read as
 * medical advice, and misidentifying a wild plant has real consequences.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * PROGRESSIVE DISCLOSURE
 *
 * The deck's full 59-word disclaimer used to be repeated on three pages. Repetition is
 * how a warning stops being read: by the third identical block people scroll past it, and
 * it crowded out the deck while doing so. The full text now lives in exactly one place —
 * /safety — and every page links there.
 *
 *   brief    — one line. Pages that only list or track plants.
 *   standard — one line plus the risk that page actually raises. Pages where ingestion,
 *              preparation, identification or medicinal traditions are discussed.
 *
 * `standard` is SHORTER than it used to be, not weaker: it names the specific hazard in
 * front of the reader instead of restating a general disclaimer they have already seen.
 * Choosing `brief` on a page that discusses preparation is still a safety regression.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The full wording is the deck's own, transcribed verbatim from the Disclaimer card (#47)
 * so the physical product and the site say exactly the same thing. Edit it in
 * scripts/build_deck.py (DISCLAIMER), not here.
 */
export function SafetyNotice({
  variant = 'standard',
  /** The risk this particular page raises. Shown only by `standard`. */
  context = 'Never eat, drink or apply a wild plant on an uncertain identification.',
}: {
  variant?: 'standard' | 'brief';
  context?: string;
}) {
  if (variant === 'brief') {
    return (
      <aside
        aria-labelledby="safety-heading"
        className="mx-auto flex max-w-2xl flex-wrap items-baseline justify-center gap-x-2 gap-y-1 text-center text-xs leading-relaxed text-violet-400"
      >
        <span id="safety-heading" className="font-bold tracking-wide text-gold-400 uppercase">
          <PlantdexIcon name="safety" className="text-sm" /> Herbal safety
        </span>
        <span className="fine-print-xs">For education only. Always verify identification before use.</span>
        <SafetyLink />
      </aside>
    );
  }

  return (
    <aside
      aria-labelledby="safety-heading"
      className="mx-auto max-w-2xl rounded-xl border border-gold-500/30 bg-gold-500/[0.06] p-4"
    >
      <h2
        id="safety-heading"
        className="flex items-center gap-2 text-xs font-bold tracking-wide text-gold-400 uppercase"
      >
        <PlantdexIcon name="safety" className="text-sm" /> Herbal safety
      </h2>
      <p className="fine-print mt-1.5 leading-relaxed text-violet-200">{context}</p>
      <p className="fine-print-xs mt-2 text-violet-400">
        For education only — not medical advice.
      </p>
      <p className="mt-1">
        <SafetyLink />
      </p>
    </aside>
  );
}

function SafetyLink() {
  return (
    // Given a real tap target rather than left as bare inline text: this is the route to
    // the full safety information, and it is reached one-handed, outdoors, on a phone.
    <Link
      href="/safety"
      className="inline-flex min-h-11 items-center rounded-lg text-xs font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300"
    >
      Read full safety information →
    </Link>
  );
}

/**
 * The deck's explanation of what Encounter Rate means. Shown next to the rarity filter
 * so the game term is not mistaken for a claim about how safe or potent a plant is.
 */
export function EncounterRateNote() {
  return <p className="text-xs leading-relaxed text-violet-400">{DISCLAIMER.encounterRate}</p>;
}

/**
 * Where the plant GREW — contamination, not identification and not toxicity.
 *
 * IT IS GOLD, NOT RED, AND THAT IS THE WHOLE DESIGN DECISION HERE. The red
 * `border-stat-temp` family is spent on four things, every one of them a hazard in the plant
 * itself: a warning the card prints, a caution we add about the species, a withdrawn
 * instruction, and a lookalike that could put somebody in hospital. A fifth red block on the
 * same page would make all four cheaper, and this risk is a different kind — it is about the
 * ground, it applies to every plant equally, and it is resolved by the reader looking around
 * rather than by looking harder at the leaf. So it takes the gold "herbal safety" family,
 * which is what frames the other general safety text on the page.
 *
 * Compact on purpose: two short sentences, no heading, no link. It sits against a list of
 * parts to eat, where a reader is already deciding, and anything longer there gets skimmed.
 * The full picture is at /safety, which every `SafetyNotice` on the page already links to —
 * a second link to the same place from a block this size would be the repetition this
 * codebase keeps having to undo.
 */
export function ContaminationNote() {
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-xl border border-gold-500/30 bg-gold-500/[0.06] px-3 py-2.5 text-xs leading-relaxed text-violet-200"
    >
      <PlantdexIcon name="safety" className="mt-0.5 shrink-0 text-sm text-gold-400" />
      <span>
        <span className="font-bold tracking-wide text-gold-400 uppercase">
          {CONTAMINATION_LABEL}:
        </span>{' '}
        {CONTAMINATION_WARNING}
      </span>
    </p>
  );
}

/**
 * A warning printed on an individual card, such as a poisonous lookalike.
 *
 * The one piece of safety text that got LOUDER in this pass, not quieter: a printed
 * warning is specific, actionable and about a real risk to the person holding the card,
 * which is exactly what a general disclaimer is not. Never collapse this behind an
 * interaction, and never gate it on discovery.
 */
export function CardWarning({ warning }: { warning: string }) {
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-xl border border-stat-temp/70 bg-stat-temp/20 px-3 py-2.5 text-sm font-semibold text-violet-100"
    >
      <PlantdexIcon name="safety" className="mt-0.5 shrink-0 text-base" />
      <span>
        <span className="sr-only">Warning: </span>
        {warning}
      </span>
    </p>
  );
}

/**
 * A safety caution the site adds, for a risk the printed card does not carry.
 *
 * Given the SAME weight as `CardWarning` above, because the reader's exposure does not
 * depend on which of the two happened to print it. What differs is the attribution: it says
 * "Important safety information" first, then who added it, so someone holding the deck is never left thinking their
 * card carries a warning it does not — the same reason `CardIssueNote` exists.
 *
 * The bar for adding one is in `src/lib/card-cautions.ts`, and it is high: this is not a
 * place for general herbal caveats, which /safety carries once.
 */
export function SiteCaution({ caution }: { caution: string }) {
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-xl border border-stat-temp/70 bg-stat-temp/20 px-3 py-2.5 text-sm font-semibold text-violet-100"
    >
      <PlantdexIcon name="safety" className="mt-0.5 shrink-0 text-base" />
      <span>
        <span className="sr-only">Warning: </span>
        <span className="block text-xs font-extrabold tracking-wide uppercase">
          Important safety information
        </span>
        {caution}{' '}
        <span className="font-normal text-violet-200">
          Added by Plantdex from reviewed sources; this is not printed on the physical card.
        </span>
      </span>
    </p>
  );
}

/**
 * A printing error on the physical card, shown beside the transcription it explains.
 *
 * Deliberately NOT styled as a safety warning. `CardWarning` above is reserved for a
 * hazard the card itself prints, and borrowing its colour for "this card has a typo"
 * would spend the reader's alarm on the wrong thing — the next real warning is the one
 * that would pay for it. This is a correction: quieter, and clearly about the card rather
 * than about the plant.
 *
 * It has to exist because the deck is printed and the transcription is faithful by rule,
 * so three cards show another plant's profile in good faith and nothing on screen said so.
 */
/**
 * A recommendation Plantdex has withdrawn from what the card prints.
 *
 * IT CARRIES HAZARD WEIGHT, AND IT DID NOT AT FIRST. The original styling was a quiet
 * correction, on the reasoning that "the instruction changed" is not itself a hazard and that
 * a third red block would make the next real warning cheaper. That reasoning assumed the
 * printed instruction had once been valid. For the only correction that exists it had not:
 * card #31 lists Leaf and Shoot by mistake, elder leaves and green shoots are not edible, and
 * the correction now says **do not eat or use these parts** — which is an instruction about
 * ingestion and belongs at the same weight as the warnings beside it.
 *
 * It is also the LOUDEST thing on that card by design, because it is the one block that tells
 * a reader the object in their hand is wrong. The caution beneath it is preparation guidance
 * for the parts that are fine.
 *
 * IF A CORRECTION IS EVER ADDED THAT IS NOT ABOUT SAFETY — a renamed habitat, a corrected
 * season — this component needs a severity split rather than a quieter copy of itself. That
 * is deliberately not built ahead of a second case: one correction, one treatment, and the
 * decision visible here when the second arrives.
 */
export function DigitalCorrection({
  correction,
}: {
  correction: { supersededParts: readonly string[]; message: string };
}) {
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-xl border border-stat-temp/70 bg-stat-temp/20 px-3 py-2.5 text-sm font-semibold text-violet-100"
    >
      <PlantdexIcon name="safety" className="mt-0.5 shrink-0 text-base" />
      <span>
        {/*
          NO `sr-only` PREFIX HERE, unlike the warnings above. Those carry a styled icon and a
          colour as their only signal of what they are, so a screen reader needs the word
          "Warning" supplied. This block prints its own label in visible text, and the message
          after it names the printed card again — adding a hidden third telling would be the
          same duplication this correction was simplified to remove, just in the audio layer.
        */}
        <span>Card correction:</span> {correction.message}{' '}
        <span className="font-normal text-violet-200">
          The card&rsquo;s own text below is unchanged and still reads as printed.
        </span>
      </span>
    </p>
  );
}

/**
 * The risk attached to a lookalike pair.
 *
 * Same hazard weight as `CardWarning` and `SiteCaution` deliberately: a reader who
 * mistakes elderberry for pokeweed is exposed exactly as much as one who ignores a
 * printed warning, so it must not be softened into ordinary body text because it happens
 * to sit inside an identification section. It says "Confusion risk" rather than "Warning"
 * so the two are distinguishable when both appear on one page.
 */
export function LookalikeRisk({ risk }: { risk: string }) {
  return (
    <p
      role="note"
      className="mt-2 flex items-start gap-2 rounded-lg border border-stat-temp/70 bg-stat-temp/20 px-3 py-2 text-xs font-semibold text-violet-100"
    >
      <PlantdexIcon name="safety" className="mt-0.5 shrink-0 text-sm" />
      <span>
        <span className="sr-only">Confusion risk: </span>
        {risk}
      </span>
    </p>
  );
}

export function CardIssueNote({ issue }: { issue: string }) {
  return (
    <p
      role="note"
      className="flex items-start gap-2 rounded-xl border border-violet-600/70 bg-plum-700/70 px-3 py-2.5 text-sm text-violet-100"
    >
      <PlantdexIcon name="errata" className="mt-0.5 shrink-0 text-base" />
      <span>
        <span className="font-semibold">Printing error on this card. </span>
        {issue} The entry below is transcribed exactly as the card reads.
      </span>
    </p>
  );
}
