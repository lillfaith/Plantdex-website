import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const provider = readFileSync('src/state/HerbdexProvider.tsx', 'utf8');
const remote = readFileSync('src/lib/remote-herbdex-storage.ts', 'utf8');
const del = readFileSync('src/lib/delete-account.ts', 'utf8');

describe('the client no longer proposes daily offers', () => {
  it('sends no task ids to herbdex-action', () => {
    expect(remote).not.toMatch(/dailyTaskIds/);
    expect(remote).toContain("invoke('herbdex-action', { body: {} })");
  });
  it('tops up a board locally for the signed-out scope only', () => {
    expect(provider).toMatch(/if \(!userId\) refreshBoard\(world, localDateKey\(\), scope\)/);
    expect(provider.match(/refreshBoard\(/g)).toHaveLength(1);
  });
  it('adopts the server board for the signed-in scope, and scopes every board call', () => {
    expect(provider).toContain('const scope = userId ?? ANONYMOUS_SCOPE');
    expect(provider).toContain('useResearchBoard(scope)');
    expect(provider).toContain('setServerBoard(scope, outcome.dailyOffers, outcome.boardDay)');
    expect(provider).toContain('clearBoard(scope)');
    expect(provider).not.toMatch(/useResearchBoard\(\)|clearBoard\(\)/);
  });
  it('names the legacy board key through the module that owns it', () => {
    expect(del).toContain('LEGACY_RESEARCH_BOARD_KEY');
    expect(del).not.toContain("'plantdex.research-board.v1'");
  });
});
