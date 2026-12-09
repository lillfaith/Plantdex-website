// @vitest-environment node
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseDiscordInvite } from '@/lib/community';
import { CommunityInvite } from './CommunityInvite';

afterEach(() => vi.unstubAllEnvs());

describe('parseDiscordInvite', () => {
  it('accepts exactly the two invite forms', () => {
    expect(parseDiscordInvite('https://discord.gg/abc123')).toBe('https://discord.gg/abc123');
    expect(parseDiscordInvite('https://discord.com/invite/abc-123')).toBe('https://discord.com/invite/abc-123');
  });
  it.each([
    '', undefined, 'http://discord.gg/abc', 'https://discord.gg/', 'https://evil.test/discord.gg/abc',
    'https://discord.gg.evil.test/abc', 'https://discord.com/other/abc', 'https://discord.gg/abc?x=1',
    'https://user@discord.gg/abc', 'javascript:alert(1)', 'https://discord.gg/a/b',
  ])('rejects %s', (v) => expect(parseDiscordInvite(v as string)).toBeNull());
});

describe('CommunityInvite', () => {
  it('renders nothing without a valid URL', () => {
    vi.stubEnv('NEXT_PUBLIC_DISCORD_INVITE_URL', '');
    expect(renderToStaticMarkup(<CommunityInvite />)).toBe('');
    vi.stubEnv('NEXT_PUBLIC_DISCORD_INVITE_URL', 'https://example.com/x');
    expect(renderToStaticMarkup(<CommunityInvite />)).toBe('');
  });
  it('renders an external link with a valid URL', () => {
    vi.stubEnv('NEXT_PUBLIC_DISCORD_INVITE_URL', 'https://discord.gg/plantdex');
    const html = renderToStaticMarkup(<CommunityInvite />);
    expect(html).toContain('href="https://discord.gg/plantdex"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('noopener');
    expect(html).toContain('<svg');
  });
  it('renders the owner\u2019s official invite exactly', () => {
    const OFFICIAL = 'https://discord.gg/WyTgVDgRH';
    expect(parseDiscordInvite(OFFICIAL)).toBe(OFFICIAL);
    vi.stubEnv('NEXT_PUBLIC_DISCORD_INVITE_URL', OFFICIAL);
    expect(renderToStaticMarkup(<CommunityInvite />)).toContain(`href="${OFFICIAL}"`);
    expect(readFileSync('.env.example', 'utf8')).toContain(`NEXT_PUBLIC_DISCORD_INVITE_URL=${OFFICIAL}`);
  });
  it('is the one component used once on Home and once on the profile (never twice on one page)', () => {
    const home = readFileSync('src/app/page.tsx', 'utf8');
    const profile = readFileSync('src/components/profile/ProfileView.tsx', 'utf8');
    expect(home.match(/<CommunityInvite/g)).toHaveLength(1);
    expect(profile.match(/<CommunityInvite/g)).toHaveLength(1);
  });
});
