'use client';

import '@/components/scan/restore-lane2.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/state/AuthProvider';
import { useHerbdex } from '@/state/HerbdexProvider';
import { getCatalogueEntry } from '@/lib/catalogue';
import { COLLECTIBLE_CARDS } from '@/lib/deck';
import type { DiscoveryResult } from '@/lib/types';
import { genusOf, type ScanCandidate } from '@/lib/plant-match';
import { genusLabel, improvementHint, summariseScan } from '@/lib/scan-summary';
import {
  minPhotosFor,
  confirmScan,
  identifyPlant,
  isScanFailure,
  observedTaxonFields,
  recordScan,
  type ObservationPhoto,
  type ScanResult,
} from '@/lib/scans';
import { useSightingsStore } from '@/lib/sightings-store';
import { localDateKey } from '@/lib/research';
import { ScanStageCapture } from './ScanStageCapture';
import { ScanStageConsent } from './ScanStageConsent';
import { stageFor } from '@/lib/scan-stage';
import { ScanSteps } from './ScanSteps';
import { publishScanStage } from '@/lib/scan-stage-store';
import { assetPath } from '@/lib/asset-path';
import { ScanGoal } from './ScanGoal';
import { ScanHero } from './ScanHero';
import { useScanAllowance } from '@/lib/scan-allowance';
import { warmIdentifier } from '@/lib/scan-warmup';
import { track } from '@/lib/analytics';
import { DiscoveryCelebration } from '../herbdex/DiscoveryCelebration';
import { QuestScanReturn } from '../quests/QuestScanReturn';
import { IdentifyTraitsPanel } from './IdentifyTraitsPanel';
import { ScanCaution } from './ScanCaution';
import { ScanOutcome } from './ScanOutcome';
import { SaveToFieldNotes } from './SaveToFieldNotes';
import { fieldNoteId, newObservationKey } from '@/lib/field-notes-save';
import { ScanCollectGate } from './ScanCollectGate';
import { GuestPreview } from './GuestPreview';
import { useRouter } from 'next/navigation';
import { useHomeArea } from '@/state/useHomeArea';
import { approximateLocationLabel, buildFieldNote, defaultKeptPhoto } from '@/lib/field-notes-save';
import { GUEST_SAVED_LINE, GUEST_SECOND_LINE, guestSlotFree, recordGuestCard, useGuestSlotFree } from '@/lib/guest-card';
import { signInHref } from '@/lib/scan-first-find';
import { ScanOutcomeNotice, ScanReviewActions } from './ScanReviewActions';
import { confirmFlight, confirmKey, confirmOutcomeKind, withReturnTo, type ScanOutcomeKind } from '@/lib/scan-first-find';
import { meetsReceiptFloor } from '@/lib/observation-capture-receipt';
import { haptic } from '@/lib/haptics';
import { SaveToSeedShelf } from '../seedshelf/SaveToSeedShelf';
import { integrityVerdict } from '@/lib/screen-signal';
import { useProviderConsent } from './ProviderConsent';
import { useFirstScanAgreement } from './useFirstScanAgreement';
import { FirstScanAgreement } from './FirstScanAgreement';
import { consentBodyFor } from '@/lib/scan-consent';
import {
  CAMERA_OFF_NOTICE,
  LOOKUP_NOTICE,
  SUSPECT_ASK_NOTICE,
  SUSPECT_LOOKUP_NOTICE,
  SIGNED_OUT_NOTICE,
  captureChannelNote,
  channelForPhotos,
  collectAllowed,
  type ObservationChannel,
} from '@/lib/scan-flow';
import { decideConfirm, shouldClaim, shouldClaimRepeat, LINE_LOW_CONFIDENCE } from '@/lib/scan-receipt';
import { CoinCountUp } from '@/components/coins/CoinCountUp';
import { claimDiscovery } from '@/lib/scan-capture-session';
import {
  captureSessionFailure,
  clearCaptureSessions,
  currentCaptureSession,
  ensureCaptureSession,
  installSessionResilience,
  spendCaptureSession,
} from '@/lib/scan-session-holder';
import { captureUnavailableMessage } from '@/lib/scan-capture-copy';
import { isCameraCaptureEnabled } from '@/lib/scan-capture';
import { waitingCopy } from '@/lib/scan-waiting';
import { ScanScout } from './ScanScout';
import { ScanFailure } from './ScanFailure';

/** How many candidates the result list opens with; the rest are one tap away. */
const VISIBLE_CANDIDATES = 3;

/**
 * PLANT ID V1 — the scan screen.
 *
 * Three outcomes, all designed rather than one designed and two handled:
 *
 *   matched    Something confirmable scored well. Candidates listed, best first, and STILL
 *              requiring a tap — the scan proposes, the player decides.
 *   uncertain  Nothing cleared the bar. The same list with nothing preferred, said plainly.
 *   noMatch    Nothing mapped to a card. This is the COMMON case — 45 species out of a world
 *              of them — so it is a real screen with somewhere to go next, not an error.
 *
 * Confirming calls the ordinary `discover()`, which is what keeps repeats idempotent: it is
 * the same reducer every other entry point uses, and a plant already found awards nothing.
 */
/** The genus the candidates share, so the heading can name what was actually found. */
function relatedGenus(candidates: readonly ScanCandidate[]): string {
  const named = candidates.find((candidate) => candidate.match.herbId);
  return named
    ? genusOf(named.scientificName).replace(/^./, (letter) => letter.toUpperCase())
    : 'plant';
}

export function ScanPanel() {
  const { user } = useAuth();
  const guestFree = useGuestSlotFree();
  const { discover, isDiscovered, ready, progress } = useHerbdex();
  const { allowance, record: recordAllowance } = useScanAllowance(user?.id ?? null);
  /*
   * THE FACADE, NOT EITHER ADAPTER. Signed in it writes the Supabase row; signed out it
   * writes localStorage and IndexedDB — which is what makes "preserve the observation
   * locally" the SAME code path rather than a second anonymous history to keep in step.
   */
  const { addSighting } = useSightingsStore();
  const router = useRouter();
  const { area: homeArea } = useHomeArea();
  const homePlace = approximateLocationLabel(homeArea);
  /*
   * WHERE PHOTOS GO, ACKNOWLEDGED BEFORE THE FIRST SEND. Inert unless the consent flag or the
   * camera pilot is on. Per account (device when signed out), re-asked when the wording or the
   * provider set changes.
   */
  const consent = useProviderConsent(user?.id ?? null);
  const agreement = useFirstScanAgreement(user?.id ?? null, consent.required);
  /*
   * WHAT KIND OF OBSERVATION THE RESULT ON SCREEN CAME FROM, captured as it was sent. Under the
   * camera pilot only an all-camera set is `collect`; anything with an imported photo is a
   * `lookup` and cannot unlock a NEW card. `unspecified` (flag off) is today's behaviour.
   */
  const [sentChannel, setSentChannel] = useState<ObservationChannel>('unspecified');
  const guestSlotOpen = !user && guestFree;
  const guestCardUsed = !user && !guestFree;
  /* The scan receipt line for the last confirm. MOCK until the discoveries contract lands. */
  const [receiptNote, setReceiptNote] = useState<string | null>(null);
  /* Why a confirm was refused (safe failure state), or null. Nothing is unlocked when set. */
  const [confirmBlock, setConfirmBlock] = useState<string | null>(null);
  /* Why the last confirm ended as it did (receipt decision, refusal wins), for the outcome notice. */
  const [confirmKind, setConfirmKind] = useState<ScanOutcomeKind | null>(null);
  /* The card whose confirm was refused, and a key that remounts the camera slots for a fresh start. */
  const [refusedHerbId, setRefusedHerbId] = useState<string | null>(null);
  const [cameraKey, setCameraKey] = useState(0);
  /*
   * THE PHOTOGRAPHS THAT WERE SENT, and a key for THIS observation, both captured when the scan ran. The slots stay
   * editable while the answer is on screen, so "Save to Field notes" must read what was identified, not what is in the
   * slots now. The key is the server's observation id when there is one; the fallback is minted per run. Either way one
   * observation has one journal id (`fieldNoteId`), which is what stops the confirm path and the save path writing two
   * rows for the same scan.
   */
  const [sentPhotos, setSentPhotos] = useState<ObservationPhoto[]>([]);
  const [runKey, setRunKey] = useState('');
  /*
   * THE CAPTURE SESSION lives in `scan-session-holder` (module level, memory only, one per account),
   * not in this component: a ref here was forgotten on every navigation and every remount, and each
   * camera open then stranded one more server session until three of them locked the player out.
   * Opening the camera now only ASKS for a session; an existing valid one is reused and concurrent
   * asks share one request. A failure to open one is not an error: the scan still identifies, and
   * the confirm step says what it can.
   */
  const openSession = useCallback(() => {
    if (!user) return;
    void ensureCaptureSession(user.id);
  }, [user]);
  useEffect(() => {
    if (!user) clearCaptureSessions();
  }, [user]);
  // After a bfcache restore, a long background or a reconnect, age out a session that is no longer provably fresh.
  useEffect(() => installSessionResilience(document, window), []);

  /*
   * TWO STAGES, AND DELIBERATELY NOT THREE.
   *
   * `preparing` is the decode-and-re-encode in `prepareImage`; `identifying` is everything
   * after it — upload, quota, provider, answer. There is no third stage because `fetch` gives
   * no upload-completion signal, so an "Uploading" that flipped to "Identifying" on a timer
   * would be a state the code cannot observe, invented to look busier. Two honest stages beat
   * three convincing ones.
   */
  const [stage, setStage] = useState<'idle' | 'preparing' | 'identifying'>('idle');
  const busy = stage !== 'idle';
  const waiting = waitingCopy(stage);
  /*
   * The chosen photograph, shown the INSTANT it is chosen.
   *
   * Before this, the first visible response to a tap was the finished answer — everything in
   * between happened behind a single changed word on a button, including a full-resolution
   * decode that blocks the main thread and can outlast a second on its own. An object URL
   * costs no decode and no round trip: the picture is on screen before the work starts, which
   * is the difference between "it did nothing" and "it is working on this".
   */
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState<{ signedIn: boolean } | null>(null);
  // True only for a failed ANSWER that is worth sending again (not a daily limit, not a missing session).
  const [retryable, setRetryable] = useState(false);
  /*
   * What the confirmation ACTUALLY produced, not just which card it was.
   *
   * `discover()` already returns the XP it awarded and any achievement ids that unlocked, and
   * this path was throwing both away — so the scan loop, which is the path a first-time user
   * takes, was the one place in the app where finding your first plant unlocked "First Find"
   * and nothing said so. The card page has celebrated it since the beginning.
   */
  const [coinsAwarded, setCoinsAwarded] = useState(0);
  const [cotdXp, setCotdXp] = useState(0);
  const [confirmed, setConfirmed] = useState<{
    herbId: string;
    /*
     * The species the identifier named, when a `curatedEquivalent` unlocked the card.
     *
     * Taken from the candidate's OWN match at the moment of confirming, not recomputed later:
     * the player chose that candidate, and `observedTaxon` on it is the provider's string.
     */
    equivalentObservedName?: string;
    xpAwarded: number;
    newAchievementIds: string[];
    /* Stamped at the tap so research feedback only claims what followed it. */
    at: number;
    /*
     * WHETHER THE CELEBRATION ALREADY SAID ALL THIS.
     *
     * When it did, it is the authoritative reward moment — the XP counted up, the level bar
     * moved and every achievement arrived as its own row. Printing the same three facts again
     * in the panel underneath is not a second reward, it is the same reward described twice,
     * and the second telling is the flatter one.
     */
    celebrated: boolean;
    /*
     * WHETHER THE JOURNAL ENTRY ACTUALLY LANDED.
     *
     * The discovery is written by the reducer and is safe by the time this state is set; the
     * sighting is a separate write that can fail on its own (a refused insert, an offline
     * device). Saying nothing would be the worst of the three options: the player has a find
     * in their collection and believes the observation was recorded with it. `false` prints
     * one line saying it was not.
     */
    journalled: boolean;
  } | null>(null);
  // The history row this result was written to, so a Seed Shelf save can point back at the
  // scan it came from. Null signed out, where there is no history to point at.
  /*
   * THE CELEBRATION, WHICH IS A SEPARATE FACT FROM THE RECORD.
   *
   * `confirmed` above is the RECORD of what happened and stays on screen for as long as the
   * player is on this page — `ScanOutcome` reads it. This is the MOMENT, and it is over when
   * the dialog closes. Two lifetimes, so two pieces of state: clearing one on close must not
   * take the outcome panel with it.
   *
   * Set only when `awarded` is true. A plant already in the collection returns
   * `awarded: false` from the same idempotent `discover()` every other entry point calls, and
   * a celebration there would claim a reward the reducer did not give. The candidate row
   * already says "Already in your collection", and that is the whole of what is true.
   */
  const celebrateRef = useRef<HTMLDialogElement>(null);
  const [celebrating, setCelebrating] = useState<{
    herbId: string;
    result: DiscoveryResult;
    /** XP the server just paid for a Card of the Day capture (0 otherwise), and the total the player now holds, which the provider only learns on its next reload. */
    bonusXp: number;
    xpExpected: number;
  } | null>(null);

  // Closed with Escape or a backdrop click as well as by the button, so the state that
  // mounts the contents is cleared by the `close` event rather than by any one control.
  useEffect(() => {
    const node = celebrateRef.current;
    if (!node) return;
    const handleClose = () => setCelebrating(null);
    node.addEventListener('close', handleClose);
    return () => node.removeEventListener('close', handleClose);
  }, []);

  const [scanId, setScanId] = useState<string | null>(null);
  // True once this scan's species has been put on the shelf, so the page can stop offering
  // an alternative to the one place it has just told the player their find went.
  const [shelved, setShelved] = useState(false);

  /*
   * WHICH CANDIDATE IS BEING CHECKED AGAINST ITS FIELD NOTES.
   *
   * The dialog itself is mounted once, far below, for the reason `HerbDetail` and
   * `KnowledgeCheck` both record: confirming advances the collection and re-renders the row
   * this was opened from, so a <dialog> living inside that row would be unmounted by the very
   * action it reports. This holds only the subject.
   */
  const [checking, setChecking] = useState<{
    herb: NonNullable<ReturnType<typeof getCatalogueEntry>>;
    candidate: ScanCandidate;
  } | null>(null);
  const traitsRef = useRef<HTMLDialogElement>(null);

  /*
   * HOW MANY CANDIDATES THE LIST OPENS WITH.
   *
   * Five rows of equal weight is a list to work through, not a result to read, and the
   * provider's fifth answer is routinely a 3% congener nobody is choosing. Three is the
   * leader plus the two live alternatives — which is also what `plausibleField` tends to
   * hold — and the rest are one tap away. NOTHING IS DISCARDED: `result.candidates` is
   * untouched, the order is untouched, and every row renders the same way when opened.
   */

  /** The organs of the photographs that produced the result currently on screen. */
  const [sentOrgans, setSentOrgans] = useState<readonly ObservationPhoto['organ'][]>([]);

  const answerRef = useRef<HTMLDivElement>(null);
  const outcomeRef = useRef<HTMLDivElement>(null);

  /*
   * WARM THE FUNCTION WHILE THE PLAYER IS STILL FRAMING THE SHOT.
   *
   * The first scan of a session otherwise arrives at a cold Deno isolate, which is already
   * running by the time the photograph is ready if something asks first. It costs no quota —
   * the function answers OPTIONS before it claims anything — sends no image, and its failure
   * is ignored entirely, because a warm-up that could break a scan would be worse than a cold
   * one. It does NOT prime the later POST's CORS preflight; that was measured and is wrong,
   * and `scan-warmup.ts` carries the numbers.
   */
  useEffect(() => {
    void warmIdentifier();
  }, []);

  // An object URL holds the file alive until it is released. One per pick, released when it
  // is replaced or when the screen goes away.
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  /*
   * Bring the answer to the player rather than trusting them to go and find it.
   *
   * Only when it is not already fully on screen, so a desktop layout where everything fits
   * does not jump for no reason. `block: 'start'` puts the caution at the top of the viewport
   * with the result under it. The fixed bottom nav is why this is measured against the
   * viewport rather than assumed: a region can end inside `innerHeight` and still be hidden.
   */
  useEffect(() => {
    // `busy` joins `result` and `problem` for the reason the region exists: on a 390px
    // viewport the status line renders below the fold too, and a player who cannot see the
    // work happening is in exactly the position this region was built to fix.
    if (!result && !problem && !busy) return;
    const node = answerRef.current;
    if (!node) return;
    // Once an outcome exists it is what the player is waiting to read, so bring THAT into
    // view rather than the top of the answer they have already seen. See `confirmed` below.
    const target = outcomeRef.current ?? node;
    if (target !== node) {
      target.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'center',
      });
      return;
    }
    const rect = node.getBoundingClientRect();
    if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
    node.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
    // `confirmed` is a dependency for the reason spelled out at the outcome panel: the panel
    // reporting the most important action in the app used to render below the fold with
    // nothing scrolling to it.
  }, [result, problem, confirmed, busy, confirmBlock]);

  const run = useCallback(
    async (photos: ObservationPhoto[]) => {
      setStage('preparing');
      // Created OUTSIDE the state updater, deliberately. An updater is not a place for a side
      // effect: React invokes it twice under StrictMode, so minting the URL in there would
      // create two and keep one, leaking the other and revoking a URL still being displayed.
      // The effect above owns releasing it, which is the only place that knows when it stops
      // being on screen.
      // The whole-plant shot is the observation's face: it is the required first slot, so it
      // is always present here, and it is the one a player recognises as "the plant I found".
      setPreview(URL.createObjectURL(photos[0]!.file));
      /*
       * WHICH PARTS OF THE PLANT THIS OBSERVATION CARRIED, captured as it is sent rather than
       * read back off `photos` later. The slots stay editable while the answer is on screen,
       * so reading them afterwards would let "add a feature photo" appear beside a result that
       * already had one — advice about a set that is no longer the set that was identified.
       */
      setSentOrgans(photos.map((photo) => photo.organ));
      setSentPhotos(photos);
      setRunKey(newObservationKey());
      const channel = channelForPhotos(photos);
      setSentChannel(channel);
      setReceiptNote(null);
      setConfirmBlock(null);
      setConfirmKind(null);
      setRefusedHerbId(null);
      // The session is READ here, not taken: it is dropped only once the server has answered about
      // it (below), so a failed or unreachable request can be retried with the same one.
      const session = channel === 'collect' && user ? currentCaptureSession(user.id) : null;
      if (channel === 'collect' && !session && photos.length < minPhotosFor('lookup')) {
        // One camera photo is enough only with an open capture session; without one this is a
        // lookup, which needs two. Say what is actually true: signed out, no session was ever
        // opened, the account has too many open, or the one it had has expired.
        setProblem(captureUnavailableMessage(user ? captureSessionFailure(user.id) ?? 'expired' : 'signed_out'));
        setStage('idle');
        return;
      }
      setProblem(null);
      setRetryable(false);
      setRateLimited(null);
      setResult(null);
      setConfirmed(null);
      setCoinsAwarded(0);
      setCotdXp(0);
      setScanId(null);
      setShelved(false);
      track('scan_started');

      /*
       * The stage flips on the next macrotask rather than inline, because `prepareImage`'s
       * decode runs on the main thread: set synchronously, React would batch the change into
       * the same commit as the work that blocks the paint, and "Preparing photo" would never
       * be drawn at all. A frame is what it costs to actually see the first stage.
       */
      await new Promise((resolve) => setTimeout(resolve, 0));
      const answer = await identifyPlant(photos, () => setStage('identifying'), {
        consentScope: consent.scope,
        capture: session ? { sessionId: session.sessionId, nonce: session.nonce } : undefined,
      });

      // Spent only on an answer that says so: any real answer (accepted, refused or replayed) used it up;
      // a failure keeps it unless the backend reported the session consumed and not handed back.
      if (session && user && (!isScanFailure(answer) || (answer.kind === 'error' && answer.captureSpent))) {
        spendCaptureSession(user.id, session.sessionId);
      }

      if (isScanFailure(answer)) {
        if (answer.kind === 'rateLimited') {
          // The shared pool running out says nothing about THIS player's own allowance, so it is not recorded as 0.
          setRateLimited({ signedIn: answer.signedIn || Boolean(answer.shared) });
          if (!answer.shared) recordAllowance(0);
        }
        setProblem(answer.message);
        // Never for a spent/refused camera session: resending it cannot work, and the message says to retake.
        setRetryable(answer.kind === 'error' && !answer.captureSpent);
        setStage('idle');
        return;
      }

      setResult(answer);
      if (answer.outcome === 'matched') haptic('match');
      // The server's own count, kept so the page can show what is left before the next tap.
      if (typeof answer.remaining === 'number') recordAllowance(answer.remaining, answer.limit);
      // Bare outcome counts. No species and no score travel — "how often does a scan find
      // nothing" is the question that decides whether the deck should grow, and it needs
      // neither. Consistent with the property-free schema.
      track(
        answer.outcome === 'matched'
          ? 'scan_matched'
          : answer.outcome === 'uncertain'
            ? 'scan_uncertain'
            : answer.outcome === 'relatedOnly'
              ? 'scan_related'
              : 'scan_no_match',
      );
      // History is account data; signed out there is nowhere to keep it, and saying so is
      // better than silently discarding it. A failed write never costs the player the answer.
      if (user) void recordScan(user.id, answer, undefined, integrityVerdict(photos)).then(setScanId);
      setStage('idle');
    },
    [user, recordAllowance, consent.scope],
  );

  /*
   * A PLANT THE PLAYER ALREADY HOLDS: "Log your field sighting?" writes the same journal entry a first find writes (this observation's photograph, the day
   * and time, the saved state) and takes them to it. It awards nothing and never touches the collection: the card was collected before.
   */
  const logFieldSighting = useCallback(
    async (herb: NonNullable<ReturnType<typeof getCatalogueEntry>>, candidate: ScanCandidate) => {
      const key = result?.observationId ?? runKey;
      const keptPhoto = defaultKeptPhoto(sentPhotos);
      const note = buildFieldNote(
        {
          herbId: herb.id,
          candidate,
          provider: result?.provider,
          date: localDateKey(),
          notes: '',
          region: homePlace,
          photo: keptPhoto === null ? null : (sentPhotos[keptPhoto]?.file ?? null),
          channel: sentChannel,
        },
        key,
      );
      try {
        await addSighting(note);
      } catch (error) {
        console.warn('[plantdex] could not log the sighting', error);
      }
      router.push(`/journal#sighting-${note.id}`);
    },
    [addSighting, homePlace, result, router, runKey, sentChannel, sentPhotos],
  );

  /*
   * ONE CONFIRM, TWO ENTRY POINTS.
   *
   * The leading candidate confirms in a single tap; a lower-ranked card candidate reaches the
   * same call through the comparison panel. Extracted rather than duplicated, because this is
   * what writes a discovery, a sighting and a scan row — three records that must not be free
   * to drift apart depending on which button was pressed.
   */
  const confirmCandidate = useCallback(
    async (herb: NonNullable<ReturnType<typeof getCatalogueEntry>>, candidate: ScanCandidate) => {
      // Single flight per account + scan + card: a second tap, a back/forward or a resumed tab
      // cannot confirm twice. A card already held is also answered by `wasHeld` below.
      const flightKey = confirmKey(user?.id ?? null, scanId, herb.id);
      if (!confirmFlight.begin(flightKey)) return;
      let succeeded = false;
      try {
      /*
       * THE COLLECT RULE, UNDER THE CAMERA PILOT, coded to the discovery receipt contract
       * (docs/discoveries/discovery-receipt-contract.md). An observation with an imported photo
       * identifies for education and cannot unlock a NEW card. A camera observation signed in
       * claims the server's receipt for the CHOSEN candidate first; a claim the server refuses
       * blocks the unlock and says so. A card already held is untouched (grandfathered), and
       * `discover()` below is still the idempotent call it always was: after a successful claim
       * the contract lets the ordinary insert through, so claim comes first, never after.
       */
      const { score: floorScore } = candidate; // provider score, used only to skip a claim the server would refuse
      const wasHeld = isDiscovered(herb.id);
      const receipt = result?.receipts?.[candidate.scientificName];
      const gate = { channel: sentChannel, signedIn: Boolean(user), wasHeld, receipt, score: floorScore };
      // THE ONE GUEST CARD: a signed-out camera scan may collect exactly one card on this device (no receipt, no claim).
      const guestEligible = !user && collectAllowed(sentChannel) && !wasHeld && guestSlotFree();
      // The same confidence floor a signed-in receipt needs: a spam filter, so a guess below it collects nothing.
      const guestCollect = guestEligible && meetsReceiptFloor(floorScore);
      const claim = shouldClaim(gate) ? await claimDiscovery(receipt!.id) : null;
      // Coins are the server's answer and nothing here computes them. A repeat of a held card claims only for this.
      let coins = claim && claim.ok ? (claim.coinsAwarded ?? 0) : 0;
      let cotdXpPaid = claim && claim.ok ? (claim.xpAwarded ?? 0) : 0;
      if (shouldClaimRepeat(gate)) {
        const repeat = await claimDiscovery(receipt!.id);
        if (repeat.ok) {
          coins = repeat.coinsAwarded ?? 0;
          cotdXpPaid = repeat.xpAwarded ?? 0;
        }
      }
      const decision = guestCollect
        ? { allow: true, kind: 'claimed' as const, line: GUEST_SAVED_LINE }
        : guestEligible
          ? { allow: false, kind: 'blocked' as const, line: LINE_LOW_CONFIDENCE }
          : decideConfirm({ ...gate, claim });
      setConfirmBlock(decision.allow ? null : decision.line);
      setConfirmKind(
        confirmOutcomeKind({
          allow: decision.allow,
          channel: sentChannel,
          // A guest holding the free slot is judged on the score, exactly as a signed-in player is.
          signedIn: Boolean(user) || guestEligible,
          wasHeld,
          lowScore: floorScore !== undefined && !meetsReceiptFloor(floorScore),
          claim,
        }),
      );
      setRefusedHerbId(decision.allow ? null : herb.id);
      if (!decision.allow) return;
      succeeded = true;
      setReceiptNote(decision.line);
      // The player's decision, and the only thing that awards anything. `discover` is the same
      // call the plant page makes, so a repeat awards nothing — idempotency is the reducer's.
      const outcome = discover(herb);
      if (guestCollect && outcome.awarded) recordGuestCard(herb.id);
      track('scan_confirmed');
      setCoinsAwarded(coins);
      setCotdXp(cotdXpPaid);
      if (coins > 0) window.dispatchEvent(new Event('plantdex:coins-awarded'));
      setConfirmed({
        herbId: herb.id,
        equivalentObservedName:
          candidate.match.eligibility === 'curatedEquivalent'
            ? // `observedTaxon` arrived with migration 0006, so a candidate replayed from an
              // older scan has none. `scientificName` is the provider's own string and is on
              // every candidate ever recorded, which keeps this from blanking the one line
              // that explains why a different species opened this card.
              (candidate.match.observedTaxon?.name ?? candidate.scientificName)
            : undefined,
        xpAwarded: outcome.xpAwarded,
        newAchievementIds: outcome.newAchievementIds,
        at: Date.now(),
        celebrated: outcome.awarded,
        journalled: true,
      });
      /*
       * THE OBSERVATION, WHICH IS NOT THE DISCOVERY.
       *
       * `discover()` records THE CARD. `observedTaxonFields` is the one mapping, so the card
       * and the plant cannot drift apart at this call site. Dated where the player is, never
       * in UTC. IT DOES NOT MASTER THE CARD BY ITSELF: `qualifiesForMastery` needs `learned`.
       */
      /*
       * THE JOURNAL ENTRY WRITES ITSELF: the plant, the day (createdAt carries the time), the saved state as the place (never a coordinate) and the best photograph of the
       * observation, re-encoded and stored by the sightings store. The same deterministic id as the optional "Save to Field notes" panel, so that panel edits this row.
       */
      const keptPhoto = defaultKeptPhoto(sentPhotos);
      void addSighting(
        buildFieldNote(
          {
            herbId: herb.id,
            candidate,
            provider: result?.provider,
            date: localDateKey(),
            notes: '',
            region: homePlace,
            photo: keptPhoto === null ? null : (sentPhotos[keptPhoto]?.file ?? null),
            channel: sentChannel,
          },
          result?.observationId ?? runKey,
        ),
      ).catch((error: unknown) => {
        // Never throw out of the confirm: the discovery is already recorded and losing it
        // would be the larger harm. The panel says the journal entry did not save.
        console.warn('[plantdex] could not log the sighting', error);
        setConfirmed((current) =>
          current && current.herbId === herb.id ? { ...current, journalled: false } : current,
        );
      });
      /*
       * WHICH CANDIDATE, not just which card. The history row holds the provider's TOP answer;
       * without this it would read as though that were what the player chose, even when they
       * scrolled past it and picked the fourth one.
       */
      if (user && scanId) {
        void confirmScan(user.id, scanId, herb.id, candidate);
      }
      /*
       * THE MOMENT, AND ONLY WHEN ONE WAS EARNED. Gated on `awarded`: a repeat celebrates
       * nothing.
       */
      if (outcome.awarded) {
        setCelebrating({ herbId: herb.id, result: outcome, bonusXp: cotdXpPaid, xpExpected: progress.xp + outcome.xpAwarded + cotdXpPaid });
        celebrateRef.current?.showModal();
      }
      } finally {
        confirmFlight.end(flightKey, succeeded);
      }
    },
    [addSighting, discover, isDiscovered, result, runKey, scanId, sentChannel, user, sentPhotos, homePlace],
  );

  /*
   * The observation lives here rather than inside `ObservationPhotos` so that the Identify
   * button — which is part of the scanner frame, not of the photo list — can read how many
   * photographs are held. One owner, and the button cannot disagree with the slots.
   */
  const [photos, setPhotos] = useState<ObservationPhoto[]>([]);
  const outOfScans = allowance.left <= 0;
  // A refused receipt cannot be replayed: the old result is hidden, not offered again.
  const staleRefusal = Boolean(confirmBlock) && (confirmKind === 'refused' || confirmKind === 'weak');
  // The caution moves INTO the result, directly above the candidate actions, only when that list is on screen; every other state keeps it at the top.
  const cautionInList = Boolean(result) && !staleRefusal && result?.outcome !== 'noMatch' && result?.outcome !== 'relatedOnly';
  const takeNewPhoto = () => {
    // Durable state first: if the card is already held, the "refusal" was not the last word.
    if (refusedHerbId && isDiscovered(refusedHerbId)) {
      setConfirmBlock(null);
      setConfirmKind('repeat');
      setRefusedHerbId(null);
      return;
    }
    if (user) clearCaptureSessions(); // the stale session is forgotten; opening the camera asks for a fresh one
    setResult(null);
    setScanId(null);
    setProblem(null);
    setConfirmBlock(null);
    setConfirmKind(null);
    setRefusedHerbId(null);
    setPhotos([]);
    setCameraKey((k) => k + 1);
    requestAnimationFrame(() =>
      document.querySelector('[data-slot-role=primary]')?.scrollIntoView({ block: 'center' }),
    );
  };
  // Consent is part of "can identify": nothing is sent until where photos go is acknowledged.
  const agreementPending = !(agreement.known && agreement.accepted);
  const consentPending = (consent.required && !(consent.known && consent.accepted)) || agreementPending;
  // A lone suspicious in-app photo asks for one more angle; two suspicious ones are identification-only.
  const integrity = integrityVerdict(photos);
  const photoMinimum = minPhotosFor(channelForPhotos(photos));
  const requiredPhotos = Math.max(photoMinimum, integrity === 'ask-another' ? 2 : 0);
  const canIdentify = photos.length >= photoMinimum && photos.length >= requiredPhotos && !outOfScans && !consentPending;
  // ONE STAGE AT A TIME (scan lane's `stageFor`). `scanStage` because `stage` above is the
  // busy sub-state. Capture stays MOUNTED (only hidden) so held photographs survive the
  // consent and results stages.
  const [consentRequested, setConsentRequested] = useState(false);
  const scanStage = stageFor({
    photoCount: photos.length,
    minimum: requiredPhotos,
    // The send sheet is ALWAYS the step between review and the network: an explicit Send tap starts every upload.
    consentNeeded: true,
    consentRequested,
    busy,
    hasResult: !!result,
    confirmed: !!confirmed,
  });
  const showCapture = scanStage === 'capture' || scanStage === 'review';
  useEffect(() => {
    publishScanStage({ stage: scanStage, photoCount: photos.length });
  }, [scanStage, photos.length]);
  useEffect(() => () => publishScanStage({ stage: 'capture', photoCount: 0 }), []);

  /*
   * DERIVED ON RENDER, FROM THE RESULT ITSELF. No state and nothing stored: the summary is a
   * reading of the candidate list, so it cannot fall out of step with the rows beneath it.
   */
  const summary = summariseScan(result?.candidates ?? [], result?.provider);
  /*
   * The third slot is the only one tagged `auto` — it is deliberately whatever the plant
   * offered — so its presence is what "did they send an identifying feature" means here.
   */
  const hint = result ? improvementHint(summary.level, sentOrgans.includes('auto')) : undefined;

  return (
    <div className="space-y-5">
      {scanStage !== 'capture' && scanStage !== 'review' && (
        <div className="flex justify-center" data-scan-steps-slot>
          <ScanSteps stage={scanStage} />
        </div>
      )}
      {/*
        The capture panel is the one thing on this site that behaves like a device, so it is
        dressed as one: a hot-pink pixel reticle at its four corners and a gold key you press.
        Trim only — the frame is a pseudo-element and the rule is 3px tall, because the answer
        below still has to clear the fold on a 390x720 phone.
      */}

      <section aria-label="Identify a plant">
        {showCapture && scanStage === 'capture' && photos.length === 0 && <ScanHero />}
        {integrity === 'ask-another' && (
          <p role="status" data-integrity-ask="true" className="rounded-2xl border border-violet-500/60 bg-plum-900 p-3 text-sm text-violet-100">
            <span className="font-semibold text-violet-50">{SUSPECT_ASK_NOTICE.heading}.</span> {SUSPECT_ASK_NOTICE.body}
          </p>
        )}
        <div hidden={!showCapture}>
          <ScanStageCapture
            key={cameraKey}
            stage={scanStage === 'review' ? 'review' : 'capture'}
            photoCount={photos.length}
            consentNeeded
            busy={busy}
            outOfScans={outOfScans}
            onPhotos={setPhotos}
            scope={user?.id ?? null}
            onCameraOpen={openSession}
            onContinue={() => setConsentRequested(true)}
            onIdentify={() => void run(photos)}
            footer={scanStage !== 'consent' ? <ScanGoal progress={progress} ready={ready} allowance={allowance} attached /> : undefined}
          />
        {isCameraCaptureEnabled() && (
          <p
            data-ui-placeholder="capture-channel"
            className="mt-3 text-center text-xs font-semibold text-violet-200"
          >
            {captureChannelNote({ channel: channelForPhotos(photos), photoCount: photos.length, signedIn: !!user })}
          </p>
        )}

        {/* The one framing tip ("Fit one whole plant in the frame.") now sits inside the camera panel itself. */}
        {scanStage !== 'review' && !user && <ScanCollectGate signedIn={false} compact guest={guestFree ? 'free' : 'used'} />}
        {scanStage !== 'review' && (
          <a href="#scan-safety" className="scan-row" data-scan-safety-row>
            <span className="scan-row__main"><span>Herbal Safety</span><span className="scan-row__note">A suggestion, not an identification</span></span>
          </a>
        )}

        </div>
        {scanStage === 'consent' && agreementPending && (
          <div data-scan-stage="agreement" className="space-y-3">
            <FirstScanAgreement
              declined={agreement.declined}
              onDecline={agreement.decline}
              photoCount={photos.length}
              sendNotice={consent.required && !(consent.known && consent.accepted) ? [consentBodyFor(process.env.NEXT_PUBLIC_IDENTIFICATION_PROVIDER)] : undefined}
              onAccept={() => {
                // ONE acceptance covers both the terms and where the photos go, so a first scan has one page and one checkbox.
                agreement.accept();
                if (consent.required && !(consent.known && consent.accepted)) {
                  consent.accept();
                  setConsentRequested(false);
                  void run(photos);
                }
              }}
            />
          </div>
        )}
        {scanStage === 'consent' && !agreementPending && (
          <ScanStageConsent
            photoCount={photos.length}
            declined={consent.declined}
            onAccept={() => {
              consent.accept();
              setConsentRequested(false);
              void run(photos);
            }}
            onDecline={consent.decline}
            onBack={() => setConsentRequested(false)}
          />
        )}
        <p hidden={scanStage === 'consent' || scanStage === 'review'} className="mt-2 text-center text-xs text-violet-300" aria-live="polite" data-scan-status="true">
          {outOfScans
            ? 'You have used all of today\u2019s scans. They reset at midnight UTC.'
            : consentPending
              ? 'Review where your photos are sent, above, to continue.'
              : canIdentify
              ? `Ready with ${photos.length} photo${photos.length === 1 ? '' : 's'}.${photoMinimum === 1 && photos.length < 3 ? ' Extra angles are optional.' : ''}`
              : `Add ${photoMinimum - photos.length} more photo${photoMinimum - photos.length === 1 ? '' : 's'} to identify.`}
        </p>
      </section>

      {!showCapture && scanStage !== 'consent' && !busy && <ScanGoal progress={progress} ready={ready} allowance={allowance} />}

      {/*
        THE ANSWER REGION, AND WHY IT IS ONE ELEMENT.

        A scan on a phone rendered its answer BELOW THE FOLD. Measured at 390x720 — an
        ordinary iPhone viewport once Safari's chrome is subtracted — the result heading
        landed at y=717 while the fixed bottom nav starts at y=662, so it was off the screen
        and behind the nav at once. The player tapped, watched the button say "Identifying…"
        and then reset, and saw nothing at all: the answer had arrived perfectly correctly,
        sixty pixels past where anybody was looking. Every path rendered. None was visible.

        Scrolling to the RESULT would have been the wrong fix. The caution sits above the
        answer deliberately, and a scroll that brought the answer on screen without it would
        quietly strip the safety framing off the exact moment it exists for. So the caution
        and the answer are ONE region, and it is the region that comes into view — caution at
        the top of the screen, answer beneath it, the composition this screen was designed as.
      */}
      <div ref={answerRef} className="scroll-mt-4 space-y-5">
        {/* Unconditional, and above every result. Never gated on a score. */}
        {!cautionInList && scanStage !== 'consent' && !busy && <ScanCaution />}

        {/*
          WHAT IS HAPPENING, WHERE THE ANSWER WILL BE.

          Until this existed, the whole wait was one changed word on a button at the top of
          the page — and on a 390px viewport the player had already scrolled past it, so a
          scan looked like a tap that did nothing for several seconds. The status renders
          inside the answer region, so the existing scroll effect brings it into view and the
          answer then replaces it in the place the player is already looking.

          THE PHOTOGRAPH IS THE POINT OF THIS PANEL. It is on screen from the instant of the
          tap, before the decode has started, which is the first honest signal that the app
          received the thing it was handed.
        */}
        {busy && waiting && (
          /*
            THE SAME RETICLE AS THE CAPTURE PANEL, BECAUSE THIS IS THE SAME INSTRUMENT.

            Between the tap and the answer the player has just come back from the OS camera —
            a screen with none of Plantdex on it — and returned to a plain panel. Wearing the
            capture panel's own four pink brackets is what makes the handoff read as a round
            trip through one device rather than as a departure and an unrelated arrival. It is
            the frame we CAN draw, sitting either side of the one we cannot.

            `scanner-frame` already exists and is already on the capture panel; this adds one
            class and no CSS. Not also on the photo thumbnail inside it — two nested reticles
            is a pattern, not an instrument.
          */
          <section className="panel scanner-frame p-5" aria-live="polite" aria-busy="true">
            <div className="flex items-center gap-4">
              <ScanScout waiting className="w-14 shrink-0" />
              {preview && (
                /*
                  THE WHOLE PHOTOGRAPH, AT ITS OWN PROPORTIONS.

                  This was an `object-cover` square, which is the right treatment for a
                  decorative tile and the wrong one for the picture somebody just took: a
                  portrait phone photo is 3024x4032, so a 1:1 crop threw away a THIRD of its
                  height — measured — and a landscape shot lost half its width. The plant is
                  usually the tallest thing in the frame, so what got cut was the flower and
                  the base: the player was shown a square of leaf and asked to recognise their
                  own photograph in it.

                  `object-contain` in a FIXED SLOT is what keeps both properties at once. The
                  image is never cropped and never stretched, and the slot does not resize
                  between a portrait and a landscape shot, so the status text beside it does
                  not jump. The slot carries the border and the ground, so the letterboxing
                  either side reads as a frame rather than as a gap. Same rule as
                  `PhotoField`, which has always shown a chosen photo at `w-auto`.
                */
                <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-violet-800/70 bg-plum-900">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a blob: URL next/image cannot optimise, and it must appear before any decoding starts. */}
                  <img src={preview} alt="" className="h-full w-full object-contain" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-violet-100">
                  {waiting.title}
                </p>
                {/*
                  A determinate bar with exactly two steps, because there are exactly two
                  things this code can observe happening. It reuses `path-fill` — the same
                  800ms width transition as the mastery track and every profile meter — and
                  adds no keyframe: CLAUDE.md's Motion rule allows one-shot effects only, and
                  a bar that loops forever while waiting is ambient motion by another name.
                  It moves when something real happened, and is still the rest of the time.
                */}
                <div
                  aria-hidden="true"
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-plum-900"
                >
                  <div
                    className="path-fill h-full rounded-full bg-gold-500"
                    style={{ ['--fill' as string]: waiting.fill }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-violet-300">
                  {waiting.detail}
                </p>
              </div>
            </div>
          </section>
        )}

        {problem && (
          <ScanFailure
            message={problem}
            onRetry={retryable && canIdentify && !busy && !outOfScans ? () => void run(photos) : undefined}
          >
            {rateLimited && !rateLimited.signedIn && (
              <p className="mt-2 text-sm text-violet-300">
                <Link
                  href={withReturnTo('/account', '/scan')}
                  className="font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300"
                >
                  Create a free account
                </Link>{' '}
                to keep your scan history. Everything else here works without one.
              </p>
            )}
          </ScanFailure>
        )}

        {result && !staleRefusal && (
          <section className="panel p-5" aria-live="polite">
            {result.outcome === 'noMatch' || result.outcome === 'relatedOnly' ? (
              <>
                <h3 className="font-display text-lg font-bold text-gold-plate">
                  {result.outcome === 'relatedOnly'
                    ? `A ${relatedGenus(result.candidates)}, but not the one on the card`
                    : `Not one of the ${COLLECTIBLE_CARDS.length} cards`}
                </h3>
                <div aria-hidden="true" className="pixel-rule mt-2 w-16" />
                <p className="mt-2 text-sm leading-relaxed text-violet-200">
                  {result.outcome === 'relatedOnly'
                    ? 'The deck has a card for this group of plants, but it names a different species — so this cannot be logged as that card. Open it and compare for yourself.'
                    : result.candidates.length > 0
                      ? `We recognised the plant, but it is not in this collection. Plantdex covers ${COLLECTIBLE_CARDS.length} common wild species — most plants you photograph will not be among them.`
                      : 'Nothing was recognised in that photograph. A closer shot of a single leaf or flower usually works better.'}
                </p>

                {/*
                  The card the matcher was holding all along. Offered for READING, with no
                  confirm button anywhere near it: a related species is still not this
                  species, and that refusal is the point of the distinction, not a bug in it.
                */}
                {result.outcome === 'relatedOnly' &&
                  (() => {
                    const near = result.candidates.find((candidate) => candidate.match.herbId);
                    // Every card in the genus. The deck holds two Rumex species, and naming
                    // one of them confidently was a coin flip that always landed the same way.
                    const ids = near?.match.relatedHerbIds ?? (near?.match.herbId ? [near.match.herbId] : []);
                    const herbs = ids.map(getCatalogueEntry).filter((herb) => herb !== undefined);
                    if (herbs.length === 0) return null;
                    return (
                      <ul className="mt-3 space-y-2">
                        {herbs.map((herb) => (
                          <li key={herb.id}>
                            <Link
                              href={`/herbdex/${herb.id}`}
                              className="block rounded-xl border-y border-r border-l-4 border-y-violet-800/70 border-r-violet-800/70 border-l-mystery-pink p-3 transition-colors hover:bg-plum-600/40"
                            >
                              {/*
                                THE GRID'S OWN RULE, APPLIED HERE. An undiscovered card is a
                                number and a silhouette everywhere else in the app; naming it
                                on the scan screen made this the one surface that gave it
                                away. The link stays — it lands on the locked page, which
                                spoils nothing — and a card already in the collection is named
                                as usual, because there is nothing left to protect.
                              */}
                              {ready && isDiscovered(herb.id) ? (
                                <>
                                  <span className="block font-bold text-violet-100">
                                    {herb.commonName}
                                  </span>
                                  <span className="block text-xs italic text-violet-400">
                                    {herb.scientificName}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span className="block font-bold text-violet-100">
                                    Card #{String(herb.cardNumber).padStart(2, '0')}
                                  </span>
                                  <span className="block text-xs text-violet-400">
                                    Undiscovered
                                  </span>
                                </>
                              )}
                            </Link>
                          </li>
                        ))}
                        <li className="text-xs text-violet-300">
                          {herbs.length === 1
                            ? 'The deck\u2019s card for this group \u2014 open it and compare'
                            : `The deck\u2019s ${herbs.length} cards for this group \u2014 open them and compare`}
                        </li>
                      </ul>
                    );
                  })()}
                {result.candidates.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm text-violet-300">
                    {result.candidates.slice(0, 3).map((candidate) => (
                      <li key={candidate.scientificName} className="flex justify-between gap-3">
                        <span className="italic">{candidate.scientificName}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {/*
                  THE DEAD END, REMOVED.
                  
                  Both of these outcomes mean the same thing about the species in the
                  photograph: the deck has no card for it. That used to be the end of the
                  screen. The shelf is offered on both — including `relatedOnly`, where the
                  deck's card is for a RELATIVE and this species is still uncarded — and it
                  is offered under the card links rather than above them, because reading the
                  related card is the better next step when there is one.
                */}
                <SaveToSeedShelf
                  candidates={result.candidates}
                  scanId={scanId ?? undefined}
                  onSaved={() => setShelved(true)}
                />

                {/*
                  Only on a real no-match. On `relatedOnly` the card is already offered
                  above, so "browse the collection instead" would be pointing away from the
                  very thing the player was just handed.
                */}
                {result.outcome === 'noMatch' && !shelved && (
                  <Link
                    href="/herbdex"
                    className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300"
                  >
                    Browse the collection instead &rarr;
                  </Link>
                )}
              </>
            ) : (
              <>
                {/*
                  D2.3 LABELS, PRESENTATION ONLY: the photograph taken and the card it could unlock,
                  side by side. A card the player has not collected is NOT drawn (the reveal is held
                  back, see below), so its place is a locked tile; a collected one shows its thumb.
                */}

                {/*
                  WHAT THE EVIDENCE SUPPORTS, BEFORE THE LIST THAT SUPPORTS IT.

                  The heading used to be "Possible matches" or "Not sure about this one" — a
                  label for the SHAPE of the result rather than an answer to the question the
                  player asked. Everything needed to draw the conclusion was on screen and
                  nobody drew it: five Oxalis binomials mean the identifier agrees about the
                  genus and disagrees about the species, and working that out was left to a
                  person standing in a field.

                  `summariseScan` is pure and lives beside the matcher, so the sentence here
                  cannot disagree with the rows below it. It claims the highest level the
                  result supports and no higher — and it NEVER reads card eligibility to
                  decide what is true. See `scan-summary.ts`.
                */}
                <h3 data-result-headline="true" className="font-display text-center text-2xl leading-tight font-extrabold text-violet-50 [overflow-wrap:anywhere]">
                  {/* A question, always: confirming records a sighting; it never establishes botanical certainty. */}
                  {summary.headline}
                  {summary.level !== 'none' ? '?' : ''}
                </h3>
                <p className="mt-1 text-center text-sm font-semibold text-violet-200 italic">{summary.qualifier}</p>
                {summary.level !== 'none' && result.candidates[0] && (
                  <p data-match-pct="true" className="mt-1 text-center text-xs font-bold text-violet-100">
                    Match {Math.round(result.candidates[0].score * 100)}%
                    <span className="font-semibold text-violet-300"> &middot; a suggestion</span>
                  </p>
                )}
                {summary.detail && <p className="mt-1 text-center text-sm leading-relaxed text-violet-300">{summary.detail}</p>}

                {(preview || result.candidates[0]?.match.confirmable) && (
                  <div data-scan-compare="true" className="pd-compare">
                    {preview && (
                      <figure className="pd-compare__fig">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={preview} alt="Your photo of the plant" />
                        <figcaption>Your photo</figcaption>
                      </figure>
                    )}
                    {(() => {
                      const lead = result.candidates[0];
                      const leadHerb = lead?.match.confirmable && lead.match.herbId ? getCatalogueEntry(lead.match.herbId) : null;
                      if (!leadHerb) return null;
                      return (
                        <figure className="pd-compare__fig">
                          {/* D2.3.1 (approved 40a/40b): the REAL card art beside the photograph, so the player compares like with like. Presentation only: nothing is recorded or awarded by seeing it. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={assetPath(leadHerb.thumb)} alt={`Card artwork: the ${leadHerb.commonName} card (an illustration, not a photograph of your plant)`} />
                          <figcaption>Card artwork</figcaption>
                        </figure>
                      );
                    })()}
                  </div>
                )}
                {/*
                  WHAT A FIND IS, SAID WHERE THE FIND IS MADE — and the case this closes is
                  not the cheat it looks like.

                  `DiscoverPanel` has always qualified its confirmation with "Only if you
                  actually found it outdoors", inside a dialog. The scanner had no equivalent:
                  its summary above is about IDENTIFICATION, and its confirm button is one tap
                  with no dialog in front of it. So the one route a stranger actually takes was
                  the one route that never said what it was recording.

                  The reason to fix it is the INNOCENT case, not the dishonest one. Somebody
                  holding the deck photographs a card to look the plant up — an entirely
                  reasonable thing to do with a phone and a card — the identifier names the
                  species correctly, and one tap later Plantdex has written down that they
                  found it outdoors. Nobody cheated and the collection is wrong anyway.

                  Deliberately a sentence and not a control. A checkbox in front of the
                  confirm button would put a second decision on the one action `/start` sends
                  a first-time visitor to take, and `entry-point.ts` is explicit that this
                  path gets ONE dominant action. It also could not stop anyone who meant it:
                  progression here is self-declared at every stage by design (see CLAUDE.md,
                  "Progression is self-declared"), and this line exists so that a player who
                  did not mean to is not silently handed a false record.

                  It sits ABOVE the list rather than under each button because it qualifies
                  every confirm in it — the same reason `ScanCaution` is not repeated per row.
                */}

                {/* The caution sits immediately above the actions it qualifies; same component, same words, never gated on a score. */}
                <div className="mt-5"><ScanCaution /></div>
                {(() => {
                  const rows = result.candidates.slice(0, VISIBLE_CANDIDATES).map((candidate, index) => {
                    /*
                     * Which row gets the full "related, but a different species" explanation.
                     * A property of the LIST rather than of a row, so it is resolved against
                     * the whole list rather than carried in state.
                     */
                    const firstRelated = result.candidates.findIndex(
                      (one) => one.match.kind === 'sameGenus' && one.match.herbId,
                    );
                    /*
                     * EVERY CANDIDATE RENDERS, IN THE PROVIDER'S ORDER.
                     *
                     * This list used to `return null` for any candidate the deck had no card
                     * for — so the identifier's own leading answer could be invisible while a
                     * lower-ranked relative sat at the top of the page wearing a gold border
                     * and a confirm button. That is the strongest possible form of "the deck
                     * decides what the plant is": not weighting the evidence, deleting it.
                     *
                     * The card is now METADATA ON A ROW rather than the row's reason to
                     * exist. `herb` may be null and the row still renders, because what the
                     * identifier said is true whether or not Plantdex has printed it.
                     */
                    const herb = candidate.match.herbId
                      ? getCatalogueEntry(candidate.match.herbId)
                      : null;
                    const already = ready && herb ? isDiscovered(herb.id) : false;
                    /*
                     * RANK IS THE ONLY THING THE EMPHASIS TRACKS. Gold marks the identifier's
                     * leading answer — never "this one has a card", which is what it used to
                     * mean and what made a 23% relative look like Plantdex's recommendation.
                     */
                    const leads = index === 0;
                    /*
                     * WHAT THIS ROW MAY CALL THE ENTRY. Discovered, its own name; undiscovered,
                     * nothing that would spoil the reveal — the same rule `LockedHerb` states
                     * and the same one the grid draws. It is deliberately not a card number
                     * here: a number would be a fact about the collectible on a row that is
                     * about a taxon, and the row has no use for one.
                     */
                    const entryName =
                      herb && ready && isDiscovered(herb.id) ? herb.commonName : null;
                    const rowKey = candidate.scientificName;
                    return (
                      <li
                        key={rowKey}
                        /*
                          THE LEADER IS LIFTED, NOT DECORATED. A faint ground and a little
                          more padding are enough to read as "this one first" at a glance —
                          and neither says CORRECT, which is the line this row may not cross.
                          The gold edge already marks rank; adding a second louder signal
                          would start claiming certainty the score below it does not support.
                        */
                        className={`rounded-xl border-y border-r border-l-4 ${
                          leads
                            ? 'border-y-gold-500/25 border-r-gold-500/25 border-l-gold-500 bg-plum-700/30 p-3.5'
                            : 'border-y-violet-800/70 border-r-violet-800/70 border-l-violet-600 p-3'
                        }`}
                      >
                        {/*
                          THE NAME GETS ITS OWN LINE, AND THE META LINE GETS THE FULL WIDTH.

                          These shared one `justify-between` baseline row. That was fine while
                          the right-hand side was just a score, and broke the moment "Closest
                          suggestion" joined it: at 390px the leader's meta wrapped onto two
                          ragged lines beside the binomial, which is taller and worse than the
                          three separate lines it replaced. Stacking them is what makes the
                          compaction actually compact.
                        */}
                        {!leads && (<div className="flex flex-col gap-y-1">
                          {/*
                            THE BINOMIAL LEADS, ALWAYS.

                            The heading used to be the CARD's common name, which is how two
                            Sambucus species came to print "Elderberry" twice and how a
                            runner-up came to be headed by the deck's word for it. A row is a
                            claim about a TAXON; the card it happens to unlock is a second
                            fact, and it now sits underneath where a second fact belongs.
                            Heading by the binomial also makes the duplicate-name case
                            structurally impossible rather than handled.
                          */}
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-bold break-words italic text-violet-100">
                              {candidate.scientificName}
                            </span>
                            {/*
                              THE LEADER MARK IS A CHIP BESIDE THE NAME, NOT A THIRD ITEM IN
                              THE SCORE LINE. Folded in there it made the leader's meta wrap
                              three ways at 390px — "Closest" over "suggestion", "Match" over
                              "score: 45%" — which is taller than the separate line it was
                              meant to replace. Up here it sits on the name's own row, and the
                              score line stays ONE line on every row including this one.
                            */}
                            {leads && (
                              <span className="rounded-full border border-gold-500/60 bg-gold-500/12 px-2 py-0.5 text-[0.72rem] font-bold tracking-[0.08em] text-gold-300 uppercase">
                                Closest suggestion
                              </span>
                            )}
                          </span>
                        </div>)}

                        {/*
                          THAT AN ENTRY EXISTS, WITHOUT SAYING WHICH ONE.

                          This printed "Has a Plantdex card: Wood Sorrel" and linked to it —
                          on a card the player has not discovered. `LockedHerb` states the
                          opposite rule outright: an undiscovered card shows "nothing that
                          would spoil the reveal — no name, no artwork, no card-back content".
                          So the scan screen was handing over the reward in order to ask
                          whether to award it, and the flip at the end had nothing left to
                          turn over.

                          IT STILL SAYS WHY THE MATCH HAPPENED, because that is about the
                          TAXON rather than the collectible: a `spp.` card covering a whole
                          genus is the actual reason two of these rows can offer the same
                          entry, and the genus is already printed on the row above. What goes
                          is the card's own name and the route to it.

                          A DRAWN CHIP, NOT A GLYPH. `no-emoji.test.ts` forbids one, for the
                          reason the sprites exist: this interface is pixel art, and a font's
                          idea of a card is neither drawn by us nor the same on two platforms.
                        */}

                        {/* The "Plantdex entry available" row was removed (owner decision). What stays is the TAXON fact it carried when a card covers a whole group. */}
                        {herb && index === 0 && candidate.match.confirmable && (candidate.match.kind === 'genusCard' || candidate.match.kind === 'acceptedScope') && (
                          <p className="mt-2 text-center text-xs leading-relaxed font-semibold text-violet-200">
                            {candidate.match.kind === 'genusCard'
                              ? `One card covers the whole ${genusLabel(herb.scientificName)} genus`
                              : `The card covers this ${genusLabel(herb.scientificName)} species`}
                          </p>
                        )}

                        {/* A card-printed warning belongs BEFORE any action, not after it. */}
                        {herb?.warning && (
                          <p className="mt-2 rounded-lg border border-pink-accent/50 bg-plum-800/60 p-2 text-xs leading-relaxed text-violet-100">
                            <span className="font-bold text-pink-accent">Card warning: </span>
                            {herb.warning}
                          </p>
                        )}

                        {!herb ? (
                          /*
                           * NO CARD, AND THAT IS NOT A FAILURE. Previously this row did not
                           * render at all. Saying so plainly is what keeps the ranking honest:
                           * the identifier's best answer is often a plant the deck has never
                           * printed, and the Seed Shelf below is where that goes.
                           */
                          <p className="mt-2 text-xs leading-relaxed text-violet-400">
                            No Plantdex card for this species.
                          </p>
                        ) : candidate.match.kind === 'ambiguous' ? (
                          /*
                           * MORE THAN ONE CARD CLAIMS THIS SPECIES, so the app refuses to
                           * choose and says why. Awarding the wrong card is worse than
                           * awarding none, and picking silently would make the wrongness
                           * invisible to everyone including us.
                           */
                          <p className="mt-2 text-xs leading-relaxed text-violet-300">
                            More than one card in the deck covers this species, so it cannot
                            be logged as any of them without guessing which you found.
                          </p>
                        ) : candidate.match.kind === 'sameGenus' ? (
                          /*
                           * SAID IN FULL ONCE, THEN SHORT — which only became a problem when
                           * this list stopped hiding rows. A wood sorrel returns five
                           * congeners and four of them are relatives, so the full refusal
                           * printed four times down one screen. Repetition is how a caution
                           * stops being read, and the rule it teaches is the same every
                           * time: the first row explains it, the rest name it.
                           *
                           * The distinction itself is untouched — no row here carries a
                           * confirm button, whichever sentence it prints.
                           */
                          <p className="mt-2 text-xs leading-relaxed text-violet-300">
                            {/*
                              TWO WORDS AND A CONSEQUENCE, REPEATED CHEAPLY. The full sentence
                              — "Related to a Plantdex entry, but a different species, so it
                              cannot be logged under it" — is correct and was printed on up to
                              four rows of one screen. The distinction it carries is RELATED and
                              NOT LOGGABLE, and both survive here; what goes is the fourth
                              reading of the same clause.

                              The old wording also counted the deck's cards in the group, which
                              existed to disambiguate a NAMED card. No row names one any more,
                              so the count had nothing left to disambiguate.
                            */}
                            {index === firstRelated
                              ? `Related${entryName ? ` to ${entryName}` : ' species'} \u00b7 not collectible`
                              : 'Related species'}
                          </p>
                        ) : already ? (
                          /*
                           * TWO DIFFERENT FACTS WEARING ONE SENTENCE. `already` is
                           * `isDiscovered`, which flips true the instant the confirm button is
                           * tapped — so the row that had offered the find re-rendered as
                           * "Already in your collection", one line above a panel saying the
                           * plant is in your collection NOW. ALREADY means before this scan,
                           * and for the species just confirmed that is false.
                           */
                          <>
                          <p className="mt-2 text-xs font-semibold text-gold-300">
                            {confirmed?.herbId === herb.id
                              ? // Two candidates can name the same card (a synonym and its section). Only the first row carries the tick.
                                result.candidates.findIndex((one) => one.match.herbId === herb.id) === index
                                ? 'Added \u2713'
                                : 'Same card as above'
                              : 'Already in your collection.'}
                          </p>
                          {confirmed?.herbId !== herb.id && (
                            <button
                              type="button"
                              data-log-sighting={herb.id}
                              onClick={() => void logFieldSighting(herb, candidate)}
                              className="mt-2 min-h-11 w-full rounded-full border-2 border-gold-500 bg-gold-500/15 px-4 text-sm font-extrabold text-gold-300 hover:bg-gold-500/25"
                            >
                              Log your field sighting?
                            </button>
                          )}
                          </>
                        ) : !collectAllowed(sentChannel) || (!user && !guestSlotOpen) ? (
                          /*
                           * NO PATH FROM HERE TO A CONFIRM. A NEW card unlocks only from the
                           * in-app camera, signed in (see `decideConfirm`), so a library photo,
                           * a scan with the camera feature off and a signed-out scan all
                           * identify and stop. The database trigger is the real gate; this is
                           * the client declining to offer what it forbids.
                           */
                          /* Said ONCE, on the leading row: the same sentence under every candidate buried the one that mattered. */
                          index > 0 ? null : (
                          <p
                            data-ui-placeholder="lookup-only"
                            data-screen-notice={integrity === 'identification-only' ? 'true' : undefined}
                            className={
                              integrity === 'identification-only' && sentChannel === 'lookup'
                                ? 'mt-2 rounded-lg border-2 border-gold-400 bg-gold-500/15 p-2.5 text-sm leading-snug font-bold text-gold-300'
                                : 'mt-2 text-xs leading-relaxed text-violet-300'
                            }
                          >
                            {(() => {
                              const notice =
                                sentChannel === 'lookup'
                                  ? integrity === 'identification-only'
                                    ? { heading: `${SUSPECT_LOOKUP_NOTICE.heading}.`, body: SUSPECT_LOOKUP_NOTICE.body }
                                    : { heading: `${LOOKUP_NOTICE.heading}.`, body: LOOKUP_NOTICE.body }
                                  : sentChannel === 'unspecified'
                                    ? { heading: `${CAMERA_OFF_NOTICE.heading}.`, body: CAMERA_OFF_NOTICE.body }
                                    : !user && guestCardUsed
                                      ? { heading: 'First card collected.', body: GUEST_SECOND_LINE }
                                      : { heading: `${SIGNED_OUT_NOTICE.heading}.`, body: SIGNED_OUT_NOTICE.body };
                              return (
                                <>
                                  <span className={integrity === 'identification-only' && sentChannel === 'lookup' ? 'block text-base font-extrabold text-gold-300' : 'font-semibold text-violet-200'}>
                                    {notice.heading}
                                  </span>{' '}
                                  {notice.body}
                                  {guestCardUsed && sentChannel === 'collect' && (
                                    <>
                                      {' '}
                                      <Link href={signInHref()} className="font-bold text-gold-300 underline underline-offset-2">
                                        Create account
                                      </Link>
                                    </>
                                  )}
                                </>
                              );
                            })()}
                          </p>
                          )
                        ) : (
                          /*
                           * INSPECT, THEN DECIDE — AND NOTHING IS NAMED UNTIL IT IS EARNED.
                           *
                           * This button used to read "Yes, I found Wood Sorrel", which spent
                           * the reveal in order to ask for it: `LockedHerb` withholds the name,
                           * the artwork and the card back precisely so the flip at the end has
                           * something to turn over, and the one route that actually ends in a
                           * discovery was giving it away first.
                           *
                           * So the label names no card, and the panel it opens is NOT the
                           * collectible — it is the site's own field notes, which are what a
                           * person standing in front of a plant needs and which reveal nothing
                           * they have not earned. The confirmation lives inside it, so the
                           * deliberate tap comes AFTER the comparison rather than instead of it.
                           */
                          <>
                          <button
                            type="button"
                            onClick={() => {
                              setChecking({ herb, candidate });
                              traitsRef.current?.showModal();
                            }}
                            className={leads ? 'scan-cta mt-2.5' : 'mt-2.5 min-h-11 w-full rounded-full border border-violet-300/60 px-4 text-sm font-bold text-violet-100 transition-colors hover:bg-violet-600/30'}
                          >
                            Check traits <span aria-hidden="true">&rarr;</span>
                          </button>
                          </>
                        )}
                      </li>
                    );
                  });
                  return (
                    <>
                      <ul className="mt-3 space-y-3" data-lead-match="true">{rows.filter((_, i) => i === 0)}</ul>
                      {rows.length > 1 && (
                        <>
                          <h4 className="mt-6 text-center text-[0.78rem] font-bold tracking-[0.1em] text-violet-200 uppercase">Other possible matches</h4>
                          <ul className="mt-2 space-y-3">{rows.filter((_, i) => i > 0)}</ul>
                        </>
                      )}
                    </>
                  );
                })()}

                

                {/*
                  WHAT THE NUMBERS ARE, SAID ONCE UNDER THE LIST THEY QUALIFY.

                  THE EXAMPLE THAT USED TO BE HERE WAS INVENTED, AND IT POINTED THE WRONG WAY.
                  It said five scores reading 45, 23, 20, 12 and 3 would invite a reader to
                  add them up and wonder why they make 103. Measured against the 45 real
                  provider responses stored in `plant-match.live.test.ts`, that never happens:
                  the returned candidates sum to between 0.23 and 0.98, mean 0.81, and NOT ONE
                  exceeds 1. They are shares of a single distribution, and what is missing is
                  the tail — the provider returns the top few and the rest is not sent.

                  So the question a reader actually asks is the opposite one: why do these add
                  up to 56%? Because they are the top of a longer list. The line below says
                  that, rather than the thing nobody was confused about. They are still not
                  calibrated probabilities, and this still does not normalise them into a shape they
                  were never in.
                */}
                

                {hint && (
                  <p className="mt-4 text-center text-sm leading-snug text-violet-200" data-scan-hint="true">{hint}</p>
                )}
              </>
            )}
          </section>
        )}

        {!user && result && !staleRefusal && result.candidates.length > 0 && !confirmed && (
          <GuestPreview
            collectable={guestSlotOpen && collectAllowed(sentChannel)}
            candidates={result.candidates}
            provider={result.provider}
            onAnotherAngle={() => {
              setResult(null);
              document.querySelector('[data-scan-add-angle], [data-slot-role]')?.scrollIntoView({ block: 'center' });
            }}
          />
        )}

        {result && !staleRefusal && result.candidates.length > 0 && !confirmed && (
          <ScanReviewActions
            onNoneMatch={() => setResult(null)}
            onAnotherAngle={() => {
              setResult(null);
              document
                .querySelector('[data-scan-add-angle], [data-slot-role]')
                ?.scrollIntoView({ block: 'center' });
            }}
            onRetry={canIdentify && !busy && !outOfScans ? () => void run(photos) : undefined}
          />
        )}

        {busy && (
          <div className="sr-only">
            <ScanOutcomeNotice kind="pending" />
          </div>
        )}
        {result && result.candidates.length > 1 && !confirmed && !confirmBlock && (
          <ScanOutcomeNotice kind="ambiguous" />
        )}
        {confirmed && !confirmed.celebrated && !confirmBlock && confirmKind === 'repeat' && (
          <ScanOutcomeNotice kind="repeat" />
        )}

        {confirmBlock && !confirmed && (
          /* ONE notice for a refused confirm: the specific reason, the one true consequence, one action. */
          <section
            ref={outcomeRef}
            role="status"
            data-ui-placeholder="confirm-blocked"
            data-scan-outcome={confirmKind ?? 'refused'}
            data-earned="false"
            className="panel p-5"
          >
            <p className="text-sm leading-relaxed text-violet-100">{confirmBlock}</p>
            <p className="mt-1 text-xs text-violet-300">Nothing was unlocked or changed in your collection.</p>
            {staleRefusal && (
              <button
                type="button"
                data-scan-new-photo="true"
                onClick={takeNewPhoto}
                className="mt-3 min-h-11 rounded-full border border-gold-500 bg-gold-500/15 px-5 text-sm font-bold text-gold-300 hover:bg-gold-500/25"
              >
                Take a new photo
              </button>
            )}
          </section>
        )}

        {/*
          CASE A'S OUTCOME, AND WHY IT MOVED IN HERE.

          This panel used to sit OUTSIDE this region, below everything, with the scroll effect
          watching only `result` and `problem`. So confirming a find — the single most
          important action in the app, and the one a first-time user takes once — rendered its
          confirmation underneath a list of candidates, off the bottom of a phone, behind the
          fixed nav, with nothing bringing it into view. Exactly the bug this file's own
          comment above records having fixed for the RESULT, repeated one step later in the
          flow: every path rendered, and the one that mattered was not visible.

          It is inside the answer region now, directly under the candidate that produced it,
          and `confirmed` is a dependency of the scroll effect.
        */}
        {confirmed &&
          (() => {
            const herb = getCatalogueEntry(confirmed.herbId);
            if (!herb) return null;
            return (
              <div ref={outcomeRef}>
                <ScanOutcome
                  kind="card"
                  herbId={herb.id}
                  commonName={herb.commonName}
                  scientificName={herb.scientificName}
                  equivalentObservedName={confirmed.equivalentObservedName}
                  href={`/herbdex/${herb.id}`}
                  xpAwarded={confirmed.xpAwarded}
                  newAchievementIds={confirmed.newAchievementIds}
                  confirmedAt={confirmed.at}
                  celebrated={confirmed.celebrated}
                />
                {coinsAwarded > 0 && <CoinCountUp amount={coinsAwarded} xp={cotdXp} />}
                {/*
                  ONLY WHEN IT FAILED, and never as reassurance when it worked. A line saying
                  "saved to your journal" after every single find is noise that teaches people
                  to stop reading the place a real failure would appear.
                */}
                {receiptNote && (
                  <p data-ui-placeholder="scan-receipt" className="mt-3 text-xs leading-relaxed text-violet-300">
                    {receiptNote}
                  </p>
                )}
                {!confirmed.journalled && (
                  <p className="mt-3 text-xs leading-relaxed text-mystery-pink">
                    The card is in your collection, but this observation could not be saved to
                    your field journal. You can log it from the card page.
                  </p>
                )}
              </div>
            );
          })()}
        {/*
          OPTIONAL, AND QUIET: keep a photo and a note in Field notes. Offered once an answer exists, before or after
          the find is recorded, and it writes the same journal row either way (see `fieldNoteId`).
        */}
        {result && !staleRefusal && result.candidates.length > 0 && sentPhotos.length > 0 && (
          <SaveToFieldNotes
            key={result.observationId ?? runKey}
            candidates={result.candidates}
            confirmedHerbId={confirmed?.herbId ?? null}
            photos={sentPhotos}
            channel={sentChannel}
            provider={result.provider}
            observationKey={result.observationId ?? runKey}
          />
        )}
        {/* Opened from the Georgia trail: a quiet way back for every kind of result. Display-only; it reads nothing the scan uses. */}
        {(result || confirmed || confirmBlock) && <QuestScanReturn />}
      </div>


      {!user && (
        <p className="text-xs leading-relaxed text-violet-400">
          History saves when signed in.
        </p>
      )}

      {/*
        THE TRAITS PANEL IS MOUNTED HERE, NOT IN THE ROW THAT OPENS IT.

        Same rule as the celebration below and as `KnowledgeCheck`: confirming from inside it
        writes a discovery, which re-renders the candidate list — so a <dialog> living in the
        row would be torn out from under the action it is reporting. It sits at a fixed
        position at the end of the tree and `checking` decides what is inside it.
      */}
      <IdentifyTraitsPanel
        dialogRef={traitsRef}
        photoUrl={preview}
        herb={checking?.herb ?? null}
        scientificName={checking?.candidate.scientificName ?? null}
        onConfirm={() => {
          /*
           * CAPTURED BEFORE CLOSING. `close()` fires `onClose`, which clears `checking` — so
           * reading it after would hand `confirmCandidate` an empty subject. The celebration
           * is opened by that call, and this dialog must be out of the way before it is.
           */
          const subject = checking;
          traitsRef.current?.close();
          if (subject) void confirmCandidate(subject.herb, subject.candidate);
        }}
        onDismiss={() => {
          traitsRef.current?.close();
          setChecking(null);
        }}
      />


      {/*
        THE DIALOG ELEMENT IS ALWAYS HERE; ONLY ITS CONTENTS ARE CONDITIONAL.

        Same structure as `HerbDetail`'s, and for the reason recorded there: a <dialog> that
        mounts and unmounts around its own open state is one React can recreate underneath
        itself. This sits at a fixed position at the end of the tree, and `celebrating` decides
        what is inside it.

        `aria-label` is STATIC. HerbDetail's own comment records a dangling `aria-labelledby`
        pointing at a heading that only existed once the dialog had something to show. Here the
        species is not even known until somebody confirms, so naming it would dangle on every
        load of this page — a static label cannot.

        A closed <dialog> is `display: none`, so it contributes nothing to the `space-y-5`
        rhythm above; when open the browser positions it itself.
      */}
      <dialog
        ref={celebrateRef}
        aria-label="New discovery"
        /*
         * TAP THE BACKDROP TO LEAVE, AND THIS IS NOT DECORATION.
         *
         * Measured at 390x720 with two achievements unlocked — which is the FIRST find every
         * new player makes, so it is the common case rather than an edge one: the reveal, the
         * XP, the level bar and two achievement rows are taller than the dialog's 90dvh, so
         * the footer holding both controls sits below the fold INSIDE a scrollable modal. The
         * way out existed and was not visible, on the one screen that is the climax of the
         * loop.
         *
         * A click reports the <dialog> itself as its target only when it landed outside the
         * content box, so this closes on the backdrop and never on the card, the buttons or
         * the achievement rows. Escape already worked; this is the pointer equivalent, and it
         * is what the brief asked for by "dismissible by tap".
         *
         * Scoped to this dialog deliberately. The plant page's copy has the same geometry and
         * the same pre-existing behaviour, but it is not what this pass was asked to change.
         */
        onClick={(event) => {
          if (event.target === celebrateRef.current) celebrateRef.current?.close();
        }}
        className="pd-cel-dialog"
      >
        {celebrating &&
          (() => {
            const herb = getCatalogueEntry(celebrating.herbId);
            if (!herb) return null;
            return (
              <DiscoveryCelebration
                herb={herb}
                result={celebrating.result}
                /*
                 * The total AFTER the discovery. `discover()` has already run and the provider
                 * has re-rendered by the time this mounts, so `progress.xp` is the new total —
                 * which is what lets the bar and the figure animate from the real previous
                 * value rather than from zero. Same contract as the card page.
                 */
                xpAfter={celebrating.bonusXp > 0 ? Math.max(progress.xp, celebrating.xpExpected) : progress.xp}
                bonusXp={celebrating.bonusXp}
                onClose={() => celebrateRef.current?.close()}
                next={{
                  href: `/herbdex/${herb.id}`,
                  label: 'Open its card',
                  dismissLabel: 'Keep scanning',
                  // The same goal `ScanOutcome`'s link fires, because it measures the same
                  // thing: the scan flow led to the card. No new event name.
                  onNavigate: () => track('herbdex_opened_from_scan'),
                }}
              />
            );
          })()}
      </dialog>
    </div>
  );
}
