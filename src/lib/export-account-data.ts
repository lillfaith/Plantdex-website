import { supabase } from './supabase-client';
import { rowToProfile } from './remote-player-profile';
import { STORAGE_KEY } from './storage';
import { emptyState, parseState } from './herbdex-state';
import { getAllSightings, type Sighting } from './sightings';
import { getLocalFinds } from './local-seed-shelf';
import { rowToFind } from './remote-seed-shelf';
import { mergeFinds, type SeedShelfEntry, type SeedShelfFind } from './seed-shelf';
import { REVEALS_STORAGE_KEY } from './reveals';
import {
  PLAYER_PROFILE_STORAGE_KEY,
  emptyProfile,
  parseProfile,
  type StoredProfile,
} from './player-profile';
import type { HerbdexState } from './types';

/**
 * "DOWNLOAD MY DATA" — everything Plantdex holds about one person, as one JSON file.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * IT ONLY EVER READS THE CALLER'S OWN DATA, and it has no parameter that could point it
 * anywhere else. Signed in, every query goes through the ordinary anon-key client, so Row
 * Level Security scopes it to the caller's rows exactly as it does everywhere else in the
 * app — there is no service-role path here and no user id accepted from anywhere. Signed
 * out, it reads this browser's own storage, which is all there is.
 *
 * WHY XP AND LEVEL ARE COMPUTED, NOT COPIED. They are derived values and are not stored
 * anywhere (CLAUDE.md: "XP is derived, never stored"). Writing them into the export as if
 * they were records would put a number in a document people reasonably read as a copy of
 * the database. They are omitted, and the export says so.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * PHOTOGRAPHS. Embedded as data URIs, because an export that leaves out the pictures is
 * not an export of a nature journal. There is a size ceiling — a browser has to hold the
 * whole thing in memory to build the file, and a very long journal of 1280px JPEGs can
 * exceed what it will do — so photos are embedded until the budget runs out and the rest
 * are listed by name under `photos.omitted`, with the reason. Never silently dropped.
 */

/** The most photo data to embed. Past this, remaining photos are listed rather than included. */
export const PHOTO_BUDGET_BYTES = 40 * 1024 * 1024;

export const EXPORT_FORMAT_VERSION = 1;

export interface ExportedPhoto {
  sightingId: string;
  /** Storage path (signed in) or IndexedDB key (signed out). */
  reference: string;
  /** `data:image/jpeg;base64,...`, absent when the photo was omitted. */
  dataUri?: string;
  bytes?: number;
}

export interface AccountExport {
  format: 'plantdex-export';
  formatVersion: number;
  exportedAt: string;
  source: 'account' | 'this-device';
  /** Present only for a signed-in export — the caller's own address, from their own session. */
  email?: string;
  notes: string[];
  collection: HerbdexState;
  /**
   * The seven chosen profile settings. Deliberately the CHOICES only — level, XP, counts and
   * completion are absent for the same reason they are absent from `collection`: they are
   * derived on read and are not stored anywhere, so there is no stored value to export.
   */
  profile: StoredProfile;
  reveals: string[];
  sightings: Sighting[];
  /** Plant ID history. Absent from a device export — scanning requires the server. */
  scans: Record<string, unknown>[];
  /**
   * The Seed Shelf: species found that have no Plantdex card.
   *
   * Both halves, because they answer different questions. `seedShelfFinds` is the stored
   * rows — one per save, which is what the database actually holds — and `seedShelf` is the
   * same rows folded into one entry per species, which is what the player saw. Neither is a
   * discovery and neither carries XP; an entry is a record of something photographed.
   *
   * THE PACKET ARTWORK IS NOT PERSONAL DATA AND IS NOT EXPORTED AS SUCH. It belongs to the
   * species, is shared by everybody who has found that plant, and is generated from the
   * species' own name — see `species_packets` and the note below.
   */
  seedShelf: SeedShelfEntry[];
  seedShelfFinds: SeedShelfFind[];
  /**
   * Provider comparison rows, when this account was on the evaluation allow-list. Almost
   * always empty — the mode is off by default — but it is data recorded about this person's
   * scans, so it is exported rather than quietly held back.
   */
  identificationComparisons: Record<string, unknown>[];
  /**
   * The Field Board listing: whether this account asked to be ranked, and in which region.
   *
   * ONE DECISION, NOT A SCORE. There is no points column anywhere in the schema — a standing
   * is computed at read time from the discovery, sighting and research rows already in this
   * file — so what an export can honestly hand over is the membership itself. `null` for an
   * account that never joined, which is every account by default.
   */
  leaderboardListing: Record<string, unknown> | null;
  /**
   * Boss Form pilot: which challenge activities were recorded for this player, and which
   * plants earned a Boss Form. Records only. No score or XP is stored or exported, because a
   * completion awards neither. Empty for every account that has not taken part.
   */
  challengeCompletions: Record<string, unknown>[];
  bossForms: Record<string, unknown>[];
  /**
   * Capture receipts (migration 0016): which cards a server-accepted in-app capture made
   * claimable for this account, and when each was claimed. Empty until that migration is applied.
   */
  captureReceipts: Record<string, unknown>[];
  /** Discoveries that existed before capture enforcement and may always be re-recorded. */
  grandfatheredDiscoveries: Record<string, unknown>[];
  /** Daily Field Research offers the server recorded for this account (migration 0017). */
  researchDailyOffers: Record<string, unknown>[];
  coinLedger: Record<string, unknown>[];
  /** Name reports this account filed on the Field Board (migration 0024). The reported player appears only as an opaque handle. */
  boardNameReports: Record<string, unknown>[];
  photos: {
    included: ExportedPhoto[];
    omitted: { sightingId: string; reference: string; reason: string }[];
  };
}

/** Tables created by migrations that are applied project by project. */
const OPTIONAL_TABLES = new Set(['capture receipts', 'grandfathered discoveries', 'research daily offers', 'coin ledger']);

function isMissingRelation(error: { code?: string; message?: string }): boolean {
  return error.code === 'PGRST205' || error.code === '42P01' || /does not exist|schema cache/i.test(error.message ?? '');
}

const NOTES = [
  'This file is everything Plantdex holds for this account or device. It is not a backup format: importing it is not supported.',
  'XP and level are deliberately absent. They are recalculated from the records below every time they are shown and are never stored, so there is no stored value to export.',
  'Dates are ISO 8601, in UTC.',
  'Seed Shelf packet artwork is not included. It is generated from the species name and is shared by every player who has found that plant, so it is not data about you — your finds, with their dates, are listed in full.',
];

/**
 * A blob as a `data:` URI.
 *
 * Built from `arrayBuffer()` and `btoa` rather than `FileReader`, which exists only in a
 * browser — the live e2e suite drives this exact function from Node, and a `FileReader`
 * version passed in the browser while failing there with "FileReader is not defined". The
 * bytes are encoded in chunks because `String.fromCharCode(...bytes)` overflows the call
 * stack on anything the size of a real photograph.
 */
/**
 * The MIME type to label a photograph with.
 *
 * `blob.type` is empty for a Storage download outside a browser, which labelled every
 * exported photograph `application/octet-stream` — a data URI no viewer will render, in the
 * one file somebody keeps after deleting their account. The path always carries the real
 * extension because the uploader chose it (`{userId}/{sightingId}.{extension}`), so it is
 * the reliable half.
 */
function photoMimeType(blob: Blob, reference: string): string {
  const extension = reference.split('.').pop()?.toLowerCase() ?? '';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  // The extension is checked FIRST, not as a fallback: a Storage download reports
  // `application/octet-stream`, which is non-empty and therefore wins any `blob.type ||`
  // arrangement while still being useless to a viewer.
  return blob.type && blob.type !== 'application/octet-stream'
    ? blob.type
    : 'application/octet-stream';
}

async function blobToDataUri(blob: Blob, mimeType: string): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

function readLocalCollection(): HerbdexState {
  try {
    return parseState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return emptyState();
  }
}

function readLocalProfile(): StoredProfile {
  try {
    const raw = window.localStorage.getItem(PLAYER_PROFILE_STORAGE_KEY);
    return raw ? parseProfile(JSON.parse(raw)) : emptyProfile();
  } catch {
    return emptyProfile();
  }
}

function readLocalReveals(): string[] {
  try {
    const raw = window.localStorage.getItem(REVEALS_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Collects photos into the export, newest sighting first, until the budget is spent.
 *
 * Ordering matters: if something has to be left out it should be the oldest, not whichever
 * the loop happened to reach last.
 */
async function collectPhotos(
  sightings: Sighting[],
  fetchBlob: (reference: string) => Promise<Blob | null>,
): Promise<AccountExport['photos']> {
  const included: ExportedPhoto[] = [];
  const omitted: AccountExport['photos']['omitted'] = [];
  let spent = 0;

  for (const sighting of sightings) {
    const reference = sighting.photoId;
    if (!reference) continue;

    if (spent >= PHOTO_BUDGET_BYTES) {
      omitted.push({
        sightingId: sighting.id,
        reference,
        reason: `The export reached its ${Math.round(PHOTO_BUDGET_BYTES / 1024 / 1024)} MB photo limit. This photo is still in your account and was not deleted.`,
      });
      continue;
    }

    let blob: Blob | null = null;
    try {
      blob = await fetchBlob(reference);
    } catch {
      blob = null;
    }
    if (!blob) {
      omitted.push({
        sightingId: sighting.id,
        reference,
        reason: 'This photo could not be read. It may have been removed, or the download failed.',
      });
      continue;
    }

    spent += blob.size;
    included.push({
      sightingId: sighting.id,
      reference,
      dataUri: await blobToDataUri(blob, photoMimeType(blob, reference)),
      bytes: blob.size,
    });
  }

  return { included, omitted };
}

/** Everything stored on this device, for a signed-out player. */
export async function exportLocalData(): Promise<AccountExport> {
  const { getPhotoBlob } = await import('./photo-store');
  const sightings = [...getAllSightings()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    format: 'plantdex-export',
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    source: 'this-device',
    notes: [
      ...NOTES,
      'This export came from this browser’s own storage. Nothing here has ever been sent to a server.',
    ],
    collection: readLocalCollection(),
    profile: readLocalProfile(),
    reveals: readLocalReveals(),
    sightings,
    // Scanning is a server feature, so a signed-out device has no scan history to export,
    // and no comparison rows either — both are written server-side against an account.
    scans: [],
    identificationComparisons: [],
    // The Field Board needs an account, so a signed-out device has no listing to export.
    leaderboardListing: null,
    // Boss Form records are written only by the server, against an account.
    challengeCompletions: [],
    bossForms: [],
    captureReceipts: [],
    grandfatheredDiscoveries: [],
    researchDailyOffers: [],
    coinLedger: [],
    boardNameReports: [],
    // The shelf, however, is kept on the device when signed out — so it is here.
    seedShelf: mergeFinds(getLocalFinds()),
    seedShelfFinds: getLocalFinds(),
    photos: await collectPhotos(sightings, (reference) => getPhotoBlob(reference)),
  };
}

/**
 * Everything the account holds, for a signed-in player.
 *
 * `userId` is used only to filter the queries readably. It is NOT what makes the export
 * safe — RLS is, and it would refuse another user's rows even if a different id were passed
 * here. `supabase.test.ts` proves that with a real second signed-in user.
 */
export async function exportAccountData(userId: string, email?: string): Promise<AccountExport> {
  if (!supabase) throw new Error('Accounts are not configured on this deployment.');
  const client = supabase;

  const [
    discoveries,
    learned,
    mastered,
    research,
    achievements,
    sightingRows,
    scanRows,
    seedShelfRows,
    comparisonRows,
    entitlementRow,
    profileRow,
    leaderboardRow,
    challengeRows,
    bossFormRows,
    captureReceiptRows,
    grandfatheredRows,
    offerRows,
    boardReportRows,
    coinRows,
  ] = await Promise.all([
      client.from('discoveries').select('herb_id, discovered_at').eq('user_id', userId),
      client.from('learned').select('herb_id, learned_at').eq('user_id', userId),
      client.from('mastered').select('herb_id, mastered_at').eq('user_id', userId),
      client.from('research_completions').select('task_id, completed_at').eq('user_id', userId),
      client
        .from('unlocked_achievements')
        .select('achievement_id, unlocked_at')
        .eq('user_id', userId),
      client
        .from('sightings')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      client
        .from('scans')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      client
        .from('seed_shelf')
        .select('*')
        .eq('user_id', userId)
        .order('found_at', { ascending: false }),
      // Provider comparison telemetry. Empty for almost everybody — the mode is off unless
      // this account is on the evaluation allow-list — but it is user-scoped when it exists,
      // so it is downloadable and deletable like everything else.
      client
        .from('identification_comparisons')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      // Collector entitlement. `maybeSingle` for the same reason as the profile below: a
      // free account has no row, and that is the ordinary case rather than an error. It is
      // user-scoped, so it is downloadable and deletable like everything else — an
      // entitlement somebody cannot see a record of is a claim made ABOUT them.
      client.from('entitlements').select('*').eq('user_id', userId).maybeSingle(),
      // `maybeSingle`: a player who has never opened their profile has no row, and that is
      // the ordinary case rather than an error.
      client.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      // The Field Board listing. `maybeSingle` for the same reason: no row is the ordinary
      // case, because the board is opt-in and nothing joins an account to it automatically.
      client
        .from('leaderboard_participants')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(),
      // Boss Form pilot records. Written only by the service role, readable by their owner
      // under RLS, so the ordinary anon-key client can export them. An account that never
      // tried the pilot has none, which is every account today.
      client.from('challenge_completions').select('herb_id, activity_id, completed_at').eq('user_id', userId),
      client.from('boss_forms').select('herb_id, earned_at').eq('user_id', userId),
      client.from('capture_receipts').select('*').eq('user_id', userId),
      client.from('discovery_grandfathered').select('*').eq('user_id', userId),
      client.from('research_daily_offers').select('*').eq('user_id', userId),
      // The reports table is deliberately NOT readable by clients (no select policy), so the player's own rows come
      // back through a definer function scoped to auth.uid(). Deleted with the account as table `board_name_reports`.
      client.rpc('export_my_board_reports'),
      client.from('coin_ledger').select('*').eq('user_id', userId),
    ]);

  for (const [name, result] of Object.entries({
    discoveries,
    learned,
    mastered,
    research,
    achievements,
    sightings: sightingRows,
    scans: scanRows,
    'seed shelf': seedShelfRows,
    'identification comparisons': comparisonRows,
    entitlement: entitlementRow,
    profile: profileRow,
    'Field Board listing': leaderboardRow,
    'challenge completions': challengeRows,
    'Boss Forms': bossFormRows,
    'capture receipts': captureReceiptRows,
    'grandfathered discoveries': grandfatheredRows,
    'research daily offers': offerRows,
    'coin ledger': coinRows,
    'board name reports': boardReportRows,
  })) {
    // A partial export presented as complete is worse than a failed one: somebody deleting
    // their account afterwards would believe they had kept a copy.
    // Migration 0016 is applied per project and may not exist yet: a missing relation is an empty
    // list, not a failed export. Any other error still throws.
    if (result.error && isMissingRelation(result.error) && OPTIONAL_TABLES.has(name)) continue;
    if (result.error) throw new Error(`Could not read your ${name}: ${result.error.message}`);
  }

  const record = (
    rows: Record<string, unknown>[] | null,
    idKey: string,
    atKey: string,
  ): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const row of rows ?? []) {
      const id = row[idKey];
      const at = row[atKey];
      if (typeof id === 'string' && typeof at === 'string') out[id] = at;
    }
    return out;
  };

  const collection: HerbdexState = {
    ...emptyState(),
    discoveries: record(discoveries.data, 'herb_id', 'discovered_at'),
    learned: record(learned.data, 'herb_id', 'learned_at'),
    mastered: record(mastered.data, 'herb_id', 'mastered_at'),
    research: record(research.data, 'task_id', 'completed_at'),
    achievements: record(achievements.data, 'achievement_id', 'unlocked_at'),
  };

  const sightings: Sighting[] = (sightingRows.data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.id),
    herbId: String(row.herb_id),
    date: String(row.date),
    region: typeof row.region === 'string' ? row.region : undefined,
    notes: typeof row.notes === 'string' ? row.notes : undefined,
    growthStage: (typeof row.growth_stage === 'string' ? row.growth_stage : undefined) as
      | Sighting['growthStage']
      | undefined,
    foundAgain: row.found_again === true,
    photoId: typeof row.photo_path === 'string' ? row.photo_path : undefined,
    createdAt: String(row.created_at),
    // The observed taxon travels with the sighting. An export that kept the CARD and dropped
    // what the plant was actually identified as would hand somebody a file that says
    // "Goldenrod" where the record says "Solidago altissima".
    observedTaxonProviderName:
      typeof row.observed_taxon_provider_name === 'string'
        ? row.observed_taxon_provider_name
        : undefined,
    observedTaxonName:
      typeof row.observed_taxon_name === 'string' ? row.observed_taxon_name : undefined,
    observedTaxonKey:
      typeof row.observed_taxon_key === 'string' ? row.observed_taxon_key : undefined,
    eligibility: (typeof row.eligibility === 'string'
      ? row.eligibility
      : undefined) as Sighting['eligibility'],
    identificationProvider:
      typeof row.identification_provider === 'string' ? row.identification_provider : undefined,
    observedTaxonRank: (typeof row.observed_taxon_rank === 'string'
      ? row.observed_taxon_rank
      : undefined) as Sighting['observedTaxonRank'],
    speciesConfidence: (typeof row.species_confidence === 'string'
      ? row.species_confidence
      : undefined) as Sighting['speciesConfidence'],
  }));

  const seedShelfFinds = ((seedShelfRows.data ?? []) as Record<string, unknown>[])
    .map(rowToFind)
    .filter((find): find is SeedShelfFind => find !== null);

  return {
    format: 'plantdex-export',
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    source: 'account',
    email,
    notes: [
      ...NOTES,
      'Reveals and the daily research board are not part of an account. They live only in the browser you used, so they are not in this file.',
    ],
    collection,
    profile: rowToProfile(profileRow.data as Record<string, unknown> | null),
    // Reveals are deliberately never sent to the server (CLAUDE.md: "Reveal is not
    // discovery"), so an account export genuinely has none to give.
    reveals: [],
    sightings,
    scans: (scanRows.data ?? []) as Record<string, unknown>[],
    seedShelf: mergeFinds(seedShelfFinds),
    seedShelfFinds,
    identificationComparisons: (comparisonRows.data ?? []) as Record<string, unknown>[],
    leaderboardListing: (leaderboardRow.data as Record<string, unknown> | null) ?? null,
    challengeCompletions: (challengeRows.data ?? []) as Record<string, unknown>[],
    bossForms: (bossFormRows.data ?? []) as Record<string, unknown>[],
    captureReceipts: (captureReceiptRows.error ? [] : captureReceiptRows.data ?? []) as Record<string, unknown>[],
    coinLedger: (coinRows.error ? [] : coinRows.data ?? []) as Record<string, unknown>[],
    boardNameReports: (boardReportRows.data ?? []) as Record<string, unknown>[],
    researchDailyOffers: (offerRows.error ? [] : offerRows.data ?? []) as Record<string, unknown>[],
    grandfatheredDiscoveries: (grandfatheredRows.error ? [] : grandfatheredRows.data ?? []) as Record<string, unknown>[],
    photos: await collectPhotos(sightings, async (path) => {
      const { data, error } = await client.storage.from('sighting-photos').download(path);
      if (error) return null;
      return data;
    }),
  };
}

/** Hands the file to the browser. Split out so the export itself stays testable in Node. */
export function downloadExport(data: AccountExport): void {
  const stamp = data.exportedAt.slice(0, 10);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `plantdex-data-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
