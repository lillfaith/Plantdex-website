/**
 * THE FIRST-SCAN AGREEMENT: a one-time acceptance of the versioned PlantDex terms and an
 * acknowledgement of the botanical safety notice, shown before the FIRST photo is transmitted.
 *
 * Pure: no DOM, no network. The screen is `src/components/scan/FirstScanAgreement.tsx`.
 *
 * SEPARATE FROM `scan-consent.ts`, which says where photos go. This says how the app may be used.
 * Neither unlocks anything: accepting is not a find, awards nothing, and never gates browsing -
 * it is read only on the path that is about to transmit a photograph.
 *
 * WHAT IS RECORDED: `{version, acceptedAt}` per account scope (device when signed out), in local
 * storage. A server copy needs a nullable column pair on `profiles`; that migration is WRITTEN, NOT
 * APPLIED (`docs/release/sql/0022_agreement_acceptance.proposed.sql`), so today the record is local.
 *
 * WHEN IT RE-PROMPTS: only when `AGREEMENT_VERSION` is raised above the stored version. Bump it for a
 * MATERIAL change in meaning. Wording polish does not bump it.
 *
 * ALL LEGAL TEXT BELOW REQUIRES PROFESSIONAL LEGAL REVIEW (docs/release/legal/REVIEW-NEEDED.md).
 */
export const AGREEMENT_VERSION = 2; // 2: coins now exist, so the currency section describes them (V1 fixes)
export const AGREEMENT_STORAGE_KEY = 'plantdex.first-scan-agreement.v1';

export const AGREEMENT_LINKS = [
  { href: '/terms', label: 'Terms of Use' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/safety', label: 'Safety notice' },
] as const;

export const AGREEMENT_COPY = {
  heading: 'Before your first scan',
  lead: 'A few short points about how PlantDex works. You only see this once.',
  accept: 'I agree and continue',
  decline: 'Not now',
  declined: 'Nothing was sent. You can still browse the Herbdex, and you can agree here at any time.',
  checkbox: 'I accept the PlantDex Terms and I have read the safety notice.',
  sections: [
    {
      id: 'identification',
      title: 'Identification has limits',
      body: 'Suggestions come from photographs and can be wrong. A match is a suggestion, never a confirmation.',
    },
    {
      id: 'medicinal',
      title: 'Education, not medical advice',
      body: 'Traditional uses shown in PlantDex are history and education. They are not evidence and not advice.',
    },
    {
      id: 'exploration',
      title: 'Explore responsibly',
      body: 'Never eat or use a plant because of an app. Do not harm plants or habitats, and respect private land and local rules.',
    },
    {
      id: 'encounters',
      title: 'Genuine plant encounters',
      body: 'Collect plants you really meet. Photographs of screens, prints or cards are for identification only and do not earn cards.',
    },
    {
      id: 'fair-play',
      title: 'Fair play and the leaderboard',
      body: 'Standings are provisional. Cheating or manipulating results can mean removal from the leaderboard.',
    },
    {
      id: 'currency',
      title: 'Coins are virtual',
      body: 'PlantDex coins are a virtual reward with no monetary value. They cannot be bought, sold, transferred or exchanged for money or anything else, and the rules for earning and using them may change.',
    },
  ],
} as const;

export interface AgreementStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface AgreementRecord {
  version: number;
  acceptedAt: string;
}

function key(scope: string): string {
  return `${AGREEMENT_STORAGE_KEY}:${scope}`;
}

export function readAgreement(storage: AgreementStorage | null, scope: string): AgreementRecord | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key(scope));
    const parsed = raw ? (JSON.parse(raw) as Partial<AgreementRecord>) : null;
    if (!parsed || typeof parsed.version !== 'number' || typeof parsed.acceptedAt !== 'string') return null;
    return { version: parsed.version, acceptedAt: parsed.acceptedAt };
  } catch {
    return null;
  }
}

/** True when the stored version is the current one or newer. Malformed or older reads as "no". */
export function hasAgreed(storage: AgreementStorage | null, scope: string): boolean {
  const record = readAgreement(storage, scope);
  return !!record && record.version >= AGREEMENT_VERSION;
}

/** Returns whether it could be stored. A blocked store means asking again, the safe direction. */
export function recordAgreement(storage: AgreementStorage | null, scope: string, now: Date = new Date()): boolean {
  if (!storage) return false;
  try {
    const record: AgreementRecord = { version: AGREEMENT_VERSION, acceptedAt: now.toISOString() };
    storage.setItem(key(scope), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

/** Enforced with the scan-consent flag family, or on its own. Off, scanning behaves exactly as before. */
export function isAgreementEnforced(consentEnforced: boolean): boolean {
  return process.env.NEXT_PUBLIC_SCAN_AGREEMENT === 'on' || consentEnforced;
}
