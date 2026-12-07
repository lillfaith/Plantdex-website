/**
 * WHAT THE PLAYER IS TOLD ABOUT A RESULT. Pure; presentation and wording only.
 *
 * Every band is read from numbers that already exist: `summariseScan` (which borrows the
 * provider's own bands) and `thresholdsFor`. Nothing here decides what a plant is, whether a card
 * is awarded, or what is collectible; the match already says `confirmable`, and the receipt still
 * decides the rest. A card existing is NEVER an input to the band.
 */
import { thresholdsFor } from './identification-confidence';
import type { ScanCandidate } from './plant-match';
import { plausibleField, providerOf, summariseScan } from './scan-summary';

export type ResultBand = 'likely' | 'several' | 'weak' | 'none';

export interface ResultView {
  readonly band: ResultBand;
  /** The plain-language line over the answer. */
  readonly headline: string;
  /** Common name when the provider or card supplies one; else the scientific name. */
  readonly name: string | null;
  readonly scientificName: string | null;
  /** One sentence of uncertainty wording for the band. */
  readonly uncertainty: string;
  /** What Plantdex holds for the lead candidate. Independent of band. */
  readonly card: 'card' | 'related' | 'none';
  /** Whether THIS observation can be collected, and why not when it cannot. */
  readonly collect: 'allowed' | 'identify-only' | 'signed-out' | 'not-confirmable' | 'weak';
  /** The ONE next action. */
  readonly next: 'confirm' | 'another-angle' | 'sign-in' | 'camera' | 'shelf' | 'none-match';
  /** Plausible alternatives, compact, never the lead. */
  readonly alternatives: readonly ScanCandidate[];
  /** Taxonomy detail goes behind a disclosure. */
  readonly details: readonly string[];
}

const UNCERTAINTY: Record<ResultBand, string> = {
  likely: 'This is the best match, not a certainty. Check it against the card or a second source.',
  several: 'More than one plant fits these photos. Compare them, or say none match.',
  weak: 'The match is weak. A clearer photo or another angle may help.',
  none: 'No suitable match came back for these photos.',
};

export function bandFor(candidates: readonly ScanCandidate[], provider: string | undefined): ResultBand {
  const top = candidates[0];
  if (!top) return 'none';
  const summary = summariseScan(candidates, provider);
  if (summary.level === 'species') return 'likely';
  const { moderate } = thresholdsFor(providerOf(provider));
  if (top.score < moderate) return 'weak';
  if (summary.level === 'genus' || plausibleField(candidates).length > 1) return 'several';
  return summary.level === 'none' ? 'weak' : 'likely';
}

export function resultView(input: {
  candidates: readonly ScanCandidate[];
  provider?: string;
  identifyOnly: boolean;
  signedIn: boolean;
  shelfEligible?: boolean;
}): ResultView {
  const { candidates } = input;
  const top = candidates[0] ?? null;
  const band = bandFor(candidates, input.provider);
  const confirmable = !!top?.match.confirmable;
  const card: ResultView['card'] = confirmable ? 'card' : top && top.match.kind === 'sameGenus' ? 'related' : 'none';

  let collect: ResultView['collect'];
  if (band === 'none' || band === 'weak') collect = 'weak';
  else if (input.identifyOnly) collect = 'identify-only';
  else if (!input.signedIn) collect = 'signed-out';
  else collect = confirmable ? 'allowed' : 'not-confirmable';

  let next: ResultView['next'];
  if (band === 'none' || band === 'weak') next = 'another-angle';
  else if (collect === 'allowed') next = band === 'several' ? 'another-angle' : 'confirm';
  else if (collect === 'signed-out') next = 'sign-in';
  else if (collect === 'identify-only') next = 'camera';
  else next = input.shelfEligible ? 'shelf' : 'none-match';

  const field = plausibleField(candidates);
  const alternatives = candidates.slice(1).filter((candidate) => field.includes(candidate)).slice(0, 3);
  const details = [
    ...(top ? [`Top candidate: ${top.scientificName}`] : []),
    ...(top?.match.observedTaxon ? [`Observed taxon: ${top.match.observedTaxon.name}`] : []),
    ...(top && top.match.eligibility !== 'none' ? [`Basis: ${top.match.eligibility}`] : []),
  ];

  const headline =
    band === 'none' ? 'No suitable match'
    : band === 'weak' ? 'Not sure what this is'
    : band === 'several' ? 'Several plants are possible'
    : top ? `Likely ${top.commonName ?? top.scientificName}` : 'Likely match';

  return {
    band,
    headline,
    name: top ? (top.commonName ?? top.scientificName) : null,
    scientificName: top?.scientificName ?? null,
    uncertainty: UNCERTAINTY[band],
    card,
    collect,
    next,
    alternatives,
    details,
  };
}

/** One observation-level line about eligibility, said once (never per candidate row). */
export function collectLine(view: Pick<ResultView, 'collect' | 'card'>): string {
  switch (view.collect) {
    case 'allowed': return 'You can collect this once you confirm the match.';
    case 'identify-only': return 'Identify only: a library photo cannot collect a card.';
    case 'signed-out': return 'Sign in to collect. Scanning works without an account.';
    case 'weak': return 'Too uncertain to collect.';
    case 'not-confirmable': return view.card === 'related'
      ? 'Plantdex has a card for a related species, not this one, so it cannot be collected.'
      : 'Plantdex has no card for this species.';
  }
}
