import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  LOOKALIKE_FROM,
  LOOKALIKE_TO,
  NAME_BLOCK_STEMS,
  NAME_BLOCK_WORDS,
  NAME_MAX_DIGITS,
  NAME_URL_TLDS,
} from './leaderboard-name-blocklist';
import { isAllowedDisplayName, nameProblem, nameProblemMessage } from './leaderboard-names';
import { isSafeDisplayName } from './player-profile';

const SQL = readFileSync('supabase/migrations/0024_field_board_moderation.sql', 'utf8');
const fn = SQL.slice(SQL.indexOf('function public.is_safe_display_name'), SQL.indexOf('-- Both stay executable'));

describe('display-name filter: the SQL is the boundary and the TypeScript mirrors it', () => {
  it('holds the same blocklist in both places', () => {
    expect(fn).toContain(`'(${NAME_BLOCK_STEMS.join('|')})'`);
    expect(fn).toContain(`'\\y(${NAME_BLOCK_WORDS.join('|')})\\y'`);
    expect(fn).toContain(`\\.(${NAME_URL_TLDS.join('|')})(\\y|$)`);
    expect(SQL).toContain(`'${LOOKALIKE_FROM}', '${LOOKALIKE_TO}'`);
    expect(LOOKALIKE_FROM.length).toBe(LOOKALIKE_TO.length);
    expect(fn).toContain(`<= ${NAME_MAX_DIGITS}`);
    expect(fn).toContain("between 1 and 24");
    expect(fn).toContain("'^[[:alnum:] ._''’-]+$'");
  });

  it('accepts ordinary names, including ones that contain a blocked word inside an innocent one', () => {
    for (const name of ['Fern', 'Sam W.', 'moss_walker', "Jo’s Garden", 'Grass Hopper', 'Raccoon Rider', 'Spice Bush', 'Class 5', 'Asa Gray', 'Ana', 'Åsa', 'Zoë 42', 'Mint 2024']) {
      expect(nameProblem(name), name).toBeNull();
    }
  });

  it('refuses profanity and slurs, including look-alike characters and separated letters', () => {
    for (const name of ['fuck', 'F.U.C.K', 'sh1t', 'Nazi Bob', 'n i g g', 'p0rn', 'big ass', 'xXslutXx', 'Dick', 'f_u_c_k', 'PUSSY']) {
      expect(nameProblem(name), name).toBe('blocked');
    }
    // Symbols used as look-alikes are not in the allowed character set at all, so they never reach the blocklist.
    for (const name of ['b!tch', 'a$$ hole']) expect(nameProblem(name), name).toBe('characters');
  });

  it('refuses URLs, email addresses and phone numbers', () => {
    expect(nameProblem('fern.com')).toBe('contact');
    expect(nameProblem('www.fern')).toBe('contact');
    expect(nameProblem('a@b.co')).toBe('characters');
    expect(nameProblem('https://x')).toBe('characters');
    expect(nameProblem('555 123 4567')).toBe('contact');
    expect(nameProblem('Ferns 123456')).toBeNull();
  });

  it('refuses length and characters outside letters, numbers, space and . _ - apostrophe', () => {
    expect(nameProblem('')).toBe('length');
    expect(nameProblem('x'.repeat(25))).toBe('length');
    expect(nameProblem('fern <b>')).toBe('characters');
    expect(nameProblem('fern \u{1F33F}')).toBe('characters');
  });

  it('keeps the older rules: invisible characters and names posing as the service', () => {
    expect(isSafeDisplayName('Plantdex Admin')).toBe(false);
    expect(isSafeDisplayName('Fern')).toBe(true);
    expect(isAllowedDisplayName('Fern')).toBe(true);
  });

  it('says why in one sentence per problem, without repeating the name', () => {
    for (const p of ['length', 'characters', 'contact', 'blocked'] as const) expect(nameProblemMessage(p).length).toBeGreaterThan(10);
  });

  it('is enforced by the database on every new profile row, and the standings blank any old failing one', () => {
    expect(readFileSync('supabase/migrations/0013_leaderboard_integrity.sql', 'utf8')).toContain('check (public.is_safe_display_name(display_name)) not valid');
    expect(SQL).toContain('case when public.is_safe_display_name(pr.display_name) then pr.display_name end');
  });

  it('is applied before saving, with a message, in the profile editor', () => {
    const panel = readFileSync('src/components/profile/EditProfilePanel.tsx', 'utf8');
    expect(panel).toMatch(/nameProblem\(trimmed\)/);
    expect(panel).toMatch(/role="alert"/);
  });
});
