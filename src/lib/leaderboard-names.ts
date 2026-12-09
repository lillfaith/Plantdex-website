/**
 * DISPLAY-NAME SCREENING for the Field Board. Pure, no DOM, no network.
 *
 * MIRRORS `public.is_safe_display_name` (migration 0024), which is the real boundary because the profile row is
 * client-written. This module exists so the player is told WHY a name was refused, before the save, instead of the
 * database refusing it afterwards. `leaderboard-name-filter.test.ts` keeps the two equal.
 *
 * Checks, in order: length, characters, URL/email/phone shape, then the curated blocklist
 * (`leaderboard-name-blocklist.ts`). The older rules (invisible characters, names posing as the service) stay in
 * `player-profile.ts`'s `isSafeDisplayName`, which calls this one.
 */
import {
  LOOKALIKE_FROM,
  LOOKALIKE_TO,
  NAME_BLOCK_STEMS,
  NAME_BLOCK_WORDS,
  NAME_MAX_DIGITS,
  NAME_URL_TLDS,
} from './leaderboard-name-blocklist';

export type NameProblem = 'length' | 'characters' | 'contact' | 'blocked';

/** Letters, numbers, space and . _ ' - . SQL: `^[[:alnum:] ._'’-]+$`. */
export const NAME_CHARSET = /^[\p{L}\p{N} ._'\u2019-]+$/u;
const URL_SHAPE = new RegExp(`(://|www\\.|\\.(${NAME_URL_TLDS.join('|')})(\\b|$))`, 'i');

/** Lower case with look-alike digits and symbols folded to letters. Mirrors `translate(lower(p), ...)`. */
export function screenText(name: string): string {
  let out = '';
  for (const ch of name.toLowerCase()) {
    const at = LOOKALIKE_FROM.indexOf(ch);
    out += at === -1 ? ch : LOOKALIKE_TO[at];
  }
  return out;
}

export function nameProblem(name: string): NameProblem | null {
  if (name.length < 1 || name.length > 24) return 'length';
  if (!NAME_CHARSET.test(name)) return 'characters';
  if (name.replace(/[^0-9]/g, '').length > NAME_MAX_DIGITS || URL_SHAPE.test(name)) return 'contact';
  const text = screenText(name);
  const compact = text.replace(/[^a-z]/g, '');
  if (NAME_BLOCK_STEMS.some((stem) => compact.includes(stem))) return 'blocked';
  if (new RegExp(`\\b(${NAME_BLOCK_WORDS.join('|')})\\b`).test(text)) return 'blocked';
  return null;
}

export function isAllowedDisplayName(name: string): boolean {
  return nameProblem(name) === null;
}

/** One sentence per refusal. None repeats the offending text or names the blocklist. */
export function nameProblemMessage(problem: NameProblem): string {
  switch (problem) {
    case 'length':
      return 'Names are 1 to 24 characters long.';
    case 'characters':
      return 'Use letters, numbers, spaces and . _ - ’ only.';
    case 'contact':
      return 'Names cannot contain web addresses, email addresses or phone numbers.';
    case 'blocked':
      return 'That name is not allowed on Plantdex. Please choose another.';
  }
}
