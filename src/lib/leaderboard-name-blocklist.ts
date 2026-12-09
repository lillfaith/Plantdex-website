/**
 * THE DISPLAY-NAME BLOCKLIST (Field Board, App Store guideline 1.2).
 *
 * A small CURATED list, not a classifier: it exists so that the most obvious slurs and profanity cannot be
 * published to other players under a name the player chose. It will never be complete - which is why the Field Board
 * also has "Report name", a local "Block", and a moderation procedure (docs/release/v1-rc/MODERATION.md).
 *
 * THE SQL IS THE BOUNDARY. `public.is_safe_display_name` (migration 0024) holds the same two lists as regular
 * expressions and `leaderboard-name-filter.test.ts` fails if they differ. To change the list, change BOTH here and in a
 * new migration that `create or replace`s the function.
 *
 * Matching happens on a normalised copy of the name (see `screenText` in `leaderboard-names.ts`): lower case, common
 * look-alike digits and symbols folded to letters.
 *   - STEMS are matched anywhere in the name with every non-letter removed, so "f u c k" and "f.u.c.k" are caught.
 *     Only stems that are not a common substring of an innocent word belong here.
 *   - WORDS are matched only as whole words, because they are also inside innocent ones ("spic" in "spice",
 *     "ass" in "grass", "coon" in "raccoon").
 */
export const NAME_BLOCK_STEMS = [
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'nigg',
  'faggot',
  'whore',
  'slut',
  'rapist',
  'nazi',
  'hitler',
  'retard',
  'penis',
  'vagina',
  'porn',
  'pussy',
  'asshole',
  'bastard',
  'pedophil',
  'paedophil',
  'jizz',
  'wanker',
  'tranny',
  'dickhead',
  'cocksuck',
  'motherf',
] as const;

export const NAME_BLOCK_WORDS = [
  'spic',
  'kike',
  'chink',
  'coon',
  'fag',
  'paki',
  'ass',
  'arse',
  'cum',
  'cock',
  'dick',
  'piss',
  'tit',
  'tits',
  'twat',
  'wop',
  'gook',
  'dyke',
  'anal',
  'sex',
  'sexy',
  'nude',
] as const;

/** Top-level domains that make a name read as a web address ("fern.com"). */
export const NAME_URL_TLDS = ['com', 'net', 'org', 'io', 'co', 'me', 'app', 'ly', 'gg', 'tv', 'xyz', 'info', 'biz', 'us', 'uk', 'link', 'site', 'dev', 'ca', 'au'] as const;

/** Look-alike characters folded to the letter they imitate, position for position. */
export const LOOKALIKE_FROM = '013457@$!';
export const LOOKALIKE_TO = 'oieastasi';

/** Digits in one name at which it reads as a phone number. */
export const NAME_MAX_DIGITS = 6;

/** What an administrator sets a hidden name to (docs/release/v1-rc/MODERATION.md). */
export const NEUTRAL_DISPLAY_NAME = 'Plant Friend';
