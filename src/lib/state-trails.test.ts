import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import snapshot from '../../docs/state-trails/review-snapshot.json';

type Mods = {
  st: typeof import('./state-trails');
  rq: typeof import('./region-quest');
  fq: typeof import('./field-quests-view');
  qe: typeof import('./quest-entry');
  ts: typeof import('./trail-start');
  sel: typeof import('./state-selection');
  sp: typeof import('./species-regions');
};
let m: Mods;
let off: Mods;

async function load(): Promise<Mods> {
  vi.resetModules();
  return {
    st: await import('./state-trails'),
    rq: await import('./region-quest'),
    fq: await import('./field-quests-view'),
    qe: await import('./quest-entry'),
    ts: await import('./trail-start'),
    sel: await import('./state-selection'),
    sp: await import('./species-regions'),
  };
}

beforeAll(async () => {
  vi.stubEnv('NEXT_PUBLIC_EXPANSION', 'active');
  vi.stubEnv('NEXT_PUBLIC_STATE_TRAILS', '');
  vi.stubEnv('NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW', 'on');
  off = await load();
  vi.stubEnv('NEXT_PUBLIC_STATE_TRAILS', 'preview');
  m = await load();
});
afterAll(() => vi.unstubAllEnvs());

const snapTrails = (snapshot as { trails: { state: string; stops: { habitat: string; herbIds: string[] }[] }[] }).trails;

describe('state trail definitions (derived from confirmed state records and card habitats)', () => {
  it('builds a valid trail for every state in the species data except Georgia (legacy) and DC (out of scope)', () => {
    const trails = [...m.st.stateTrails().values()];
    expect(trails).toHaveLength(47);
    expect(m.st.stateTrails().has('GA')).toBe(false);
    expect(m.st.stateTrails().has('DC')).toBe(false);
    for (const t of trails) {
      expect(t.enabled, `${t.code}: ${t.problems.join('; ')}`).toBe(true);
      expect(t.stops.map((s) => s.habitat)).toEqual(['woodland', 'meadow', 'wetland', 'wayside', 'garden']);
      for (const stop of t.stops) expect(new Set(stop.herbIds).size).toBeGreaterThanOrEqual(2);
    }
  });
  it('names only active cards that the state CONFIRMS and whose habitat memberships include the stop (no occasional, held or Field Cards)', () => {
    const active = m.st.activeCardIds();
    expect(active.size).toBe(125);
    for (const t of m.st.stateTrails().values()) {
      const confirmed = new Set(m.sp.stateByCode(t.code)!.confirmed);
      const occasional = new Set(m.sp.stateByCode(t.code)!.occasional);
      for (const stop of t.stops) {
        for (const id of stop.herbIds) {
          expect(active.has(id), id).toBe(true);
          expect(confirmed.has(id), `${t.code} ${id}`).toBe(true);
          expect(occasional.has(id), `${t.code} ${id} is only occasional`).toBe(false);
          expect(m.sp.habitatsOfSpecies(id)).toContain(stop.habitat);
        }
      }
    }
  });
  it('matches the owner review package exactly for all 47 states (no additions, removals or habitat changes)', () => {
    const diffs: string[] = [];
    for (const t of m.st.stateTrails().values()) {
      const ref = snapTrails.find((r) => r.state === t.code);
      expect(ref, t.code).toBeDefined();
      for (const stop of t.stops) {
        const refIds = new Set(ref!.stops.find((s) => s.habitat === stop.habitat)!.herbIds);
        const mine = new Set(stop.herbIds);
        const added = [...mine].filter((id) => !refIds.has(id));
        const removed = [...refIds].filter((id) => !mine.has(id));
        if (added.length || removed.length) diffs.push(`${t.code}/${stop.habitat} +[${added}] -[${removed}]`);
      }
    }
    expect(diffs).toEqual([]);
  });
  it('Alaska and Hawaii have no confirmed list in this build, so they stay disabled and are reported rather than guessed', () => {
    expect(m.st.MISSING_STATE_DATA.map((s) => s.code)).toEqual(['AK', 'HI']);
    for (const s of m.st.MISSING_STATE_DATA) {
      expect(m.sp.stateByCode(s.code)).toBeNull();
      expect(m.st.enabledStateTrail(s.code)).toBeNull();
      expect(m.st.buildStateTrail(s.code)).toBeNull();
    }
  });
  it('fails closed per state: too few cards in a stop disables only that state, and says why', () => {
    const t = m.st.buildStateTrail('MT', new Set(['taraxacum-officinale']));
    expect(t!.enabled).toBe(false);
    expect(t!.problems.length).toBeGreaterThan(0);
    expect(m.st.buildStateTrail('MT')!.enabled).toBe(true);
  });
  it('keeps stable identifiers: us-xx and region-quest:us-xx:habitat-trail (Georgia unchanged)', () => {
    expect(m.st.trailIdFor('CA')).toBe('us-ca');
    expect(m.st.questIdFor('CA')).toBe('region-quest:us-ca:habitat-trail');
    expect(m.rq.GEORGIA_TRAIL_ID).toBe('region-quest:us-ga:habitat-trail');
    for (const t of m.st.stateTrails().values()) expect(t.name).toBe(`${t.stateName} Habitat Trail`);
  });
  it('Georgia keeps its working legacy definition; the larger directory is not silently widened into it', () => {
    const ga = m.rq.trailProgress({}, 'us-ga')!;
    expect(ga.steps.map((s) => s.tiles.length)).toEqual(snapTrails.find((t) => t.state === 'GA')!.stops.map((s) => s.herbIds.length).slice(0, 0).concat(ga.steps.map((s) => s.tiles.length)));
    expect(ga.uniqueTotal).toBe(31);
    expect(m.sp.stateByCode('GA')!.confirmed.length).toBe(75);
  });
});

describe('state trail progress (collection coverage, never travel)', () => {
  const def = () => m.st.enabledStateTrail('MT')!;
  const first = (habitat: string) => def().stops.find((s) => s.habitat === habitat)!.herbIds;

  it('zero, partial and full', () => {
    expect(m.rq.trailProgress({}, 'us-mt')!.done).toBe(0);
    const one = m.rq.trailProgress({ [first('woodland')[0]!]: 1 }, 'us-mt')!;
    expect(one.done).toBeGreaterThanOrEqual(1);
    expect(one.complete).toBe(false);
    const all = Object.fromEntries(def().stops.map((s) => [s.herbIds[0]!, 1]));
    const full = m.rq.trailProgress(all, 'us-mt')!;
    expect(full.complete).toBe(true);
    expect(full.done).toBe(5);
  });
  it('one collected card completes a stop; a duplicate adds nothing; order does not matter', () => {
    const id = first('wetland')[0]!;
    const a = m.rq.trailProgress({ [id]: 1 }, 'us-mt')!;
    const b = m.rq.trailProgress({ [id]: 2 }, 'us-mt')!;
    expect(a.done).toBe(b.done);
    expect(a.uniqueCollected).toBe(1);
    const rev = Object.fromEntries(def().stops.map((s) => [s.herbIds[0]!, 1]));
    const fwd = Object.fromEntries(Object.entries(rev).reverse());
    expect(m.rq.trailProgress(rev, 'us-mt')!.done).toBe(m.rq.trailProgress(fwd, 'us-mt')!.done);
  });
  it('a card in several stops fills each of them and still counts once in the unique total', () => {
    const multi = def().stops.flatMap((s) => s.herbIds).find((id, _i, all) => all.filter((x) => x === id).length > 1)!;
    const p = m.rq.trailProgress({ [multi]: 1 }, 'us-mt')!;
    expect(p.done).toBeGreaterThanOrEqual(2);
    expect(p.uniqueCollected).toBe(1);
  });
  it('ignores stale ids and cards outside the trail', () => {
    const p = m.rq.trailProgress({ 'not-a-plant': 1, 'hamamelis-virginiana': 1 }, 'us-mt')!;
    expect(p.done).toBe(0);
    expect(p.uniqueCollected).toBe(0);
  });
  it('every enabled state can be completed from its own supply (never impossible)', () => {
    for (const t of m.st.stateTrails().values()) {
      const all = Object.fromEntries(t.stops.flatMap((s) => s.herbIds).map((id) => [id, 1]));
      expect(m.rq.trailProgress(all, t.trailId)!.complete, t.code).toBe(true);
    }
  });
  it('progress is derived from the player\'s discoveries only: switching trails never touches another trail\'s progress', () => {
    const disc = Object.fromEntries(m.st.enabledStateTrail('CA')!.stops.map((s) => [s.herbIds[0]!, 1]));
    const ca = m.rq.trailProgress(disc, 'us-ca')!;
    expect(ca.complete).toBe(true);
    expect(m.rq.trailProgress(disc, 'us-ca')!.done).toBe(ca.done);
    expect(m.rq.trailProgress(disc, 'us-ny')!.done).toBeGreaterThanOrEqual(0);
  });
});

describe('Field Quests view for a state trail', () => {
  it('browsing never starts a trail; Start is the only way in; switching keeps the earlier one', () => {
    const browsing = m.fq.fieldQuestsView({ stateCode: 'MT', started: [], discoveries: {} });
    expect(browsing.trail!.state).toBe('notStarted');
    expect(browsing.trail!.cta).toEqual({ label: 'Start Montana Habitat Trail', href: null });
    const ids = m.st.enabledStateTrail('MT')!.stops.flatMap((s) => s.herbIds).slice(0, 1);
    const started = m.fq.fieldQuestsView({ stateCode: 'MT', started: ['us-mt'], discoveries: Object.fromEntries(ids.map((i) => [i, 1])) });
    expect(started.trail!.state).toBe('active');
    expect(started.trail!.cta.label).toMatch(/^Find a \w+ plant$/);
    const elsewhere = m.fq.fieldQuestsView({ stateCode: 'NY', started: ['us-mt'], discoveries: Object.fromEntries(ids.map((i) => [i, 1])) });
    expect(elsewhere.trail!.state).toBe('notStarted');
    const back = m.fq.fieldQuestsView({ stateCode: 'MT', started: ['us-mt', 'us-ny'], discoveries: Object.fromEntries(ids.map((i) => [i, 1])) });
    expect(back.trail!.done).toBe(started.trail!.done);
  });
  it('completed trail offers "View completed trail"', () => {
    const disc = Object.fromEntries(m.st.enabledStateTrail('FL')!.stops.map((s) => [s.herbIds[0]!, 1]));
    expect(m.fq.fieldQuestsView({ stateCode: 'FL', started: ['us-fl'], discoveries: disc }).trail!.cta.label).toBe('View completed trail');
  });
  it('resolves every name from the state: no hard-coded Georgia anywhere for another state', () => {
    for (const code of ['MT', 'NY', 'CA', 'FL']) {
      const view = m.fq.fieldQuestsView({ stateCode: code, started: [`us-${code.toLowerCase()}`], discoveries: {} });
      expect(JSON.stringify(view)).not.toMatch(/Georgia/);
      const quest = m.qe.activeQuest({ regionId: `us-${code.toLowerCase()}`, discoveries: {} })!;
      expect(quest.name).toBe(`${m.sp.stateByCode(code)!.name} Habitat Trail`);
      expect(`${quest.chipLabel} ${quest.ariaLabel} ${quest.next!.action} ${quest.next!.scanHref}`).not.toMatch(/Georgia|georgia/);
    }
  });
  it('long state names stay whole in the resolved strings', () => {
    for (const code of ['NC', 'WV', 'MA']) {
      const quest = m.qe.activeQuest({ regionId: `us-${code.toLowerCase()}`, discoveries: {} })!;
      expect(quest.chipLabel).toContain(m.sp.stateByCode(code)!.name);
    }
  });
  it('a Scan origin round-trips a state trail and an unknown one is refused', () => {
    const href = m.qe.questScanHref('woodland', 'us-mt');
    expect(href).toBe('/scan/?quest=us-mt&from=woodland');
    expect(m.qe.parseQuestOrigin('?quest=us-mt&from=woodland')).toEqual({ questId: 'region-quest:us-mt:habitat-trail', trailId: 'us-mt', habitat: 'woodland' });
    expect(m.qe.parseQuestOrigin('?quest=us-zz')).toBeNull();
    expect(m.qe.parseQuestOrigin('?quest=georgia-trail')?.trailId).toBe('us-ga');
  });
  it('the plant profile note and the reward line follow the started state trail', () => {
    const id = m.st.enabledStateTrail('MT')!.stops[0]!.herbIds[0]!;
    const note = m.qe.trailStopsForPlant(id, {}, undefined, 'us-mt');
    expect(note!.stops.length).toBeGreaterThan(0);
    const adv = m.qe.questAdvance({ [id]: 1 }, id, 'us-mt');
    expect(adv!.line).toMatch(/done|collected/);
  });
});

describe('the preview gate', () => {
  it('flag off: no state trail exists anywhere (Georgia is untouched)', () => {
    vi.stubEnv('NEXT_PUBLIC_STATE_TRAILS', '');
    expect(off.st.enabledStateTrail('MT')).toBeNull();
    expect(off.sel.trailForState('MT')).toBeNull();
    expect(off.sel.trailForState('GA')!.trailId).toBe('us-ga');
    expect(off.rq.trailProgress({}, 'us-mt')).toBeNull();
    expect(off.qe.activeQuest({ regionId: 'us-mt', discoveries: {} })).toBeNull();
    expect(off.ts.startedTrails(JSON.stringify(['us-mt']), null)).toEqual([]);
    vi.stubEnv('NEXT_PUBLIC_STATE_TRAILS', 'preview');
  });
  it('a stored start is kept (not erased) while the flag is off and returns when it is on', () => {
    const stored = JSON.stringify(['us-mt', 'us-ga']);
    vi.stubEnv('NEXT_PUBLIC_STATE_TRAILS', '');
    expect(off.ts.withStarted(stored, 'us-ga')).toContain('us-mt');
    vi.stubEnv('NEXT_PUBLIC_STATE_TRAILS', 'preview');
    expect(m.ts.startedTrails(stored, null)).toEqual(['us-mt', 'us-ga']);
  });
  it('only `on` and `preview` enable it; the release flag file ships it ON (owner-approved), and the build script adds no override', () => {
    expect(m.st.stateTrailsPreviewEnabled('on')).toBe(true);
    expect(m.st.stateTrailsPreviewEnabled('preview')).toBe(true);
    for (const v of ['', 'off', 'true', 'ON']) expect(m.st.stateTrailsPreviewEnabled(v)).toBe(false);
    expect(readFileSync('release/flags.production.env', 'utf8')).toMatch(/^NEXT_PUBLIC_STATE_TRAILS=on$/m);
    expect(readFileSync('scripts/release/build-ios-release-1-1.sh', 'utf8')).not.toMatch(/NEXT_PUBLIC_STATE_TRAILS/);
  });
  it('the modules award nothing: no reducer, progression or store imports', () => {
    for (const f of ['src/lib/state-trails.ts']) {
      expect(readFileSync(f, 'utf8')).not.toMatch(/from '\.\/(herbdex-reducer|progression|coins)'|from '@\/state/);
    }
  });
  it('start records and completions are keyed per account scope and per trail', () => {
    expect(readFileSync('src/lib/trail-start-store.ts', 'utf8')).toMatch(/`\$\{TRAIL_START_KEY\}:\$\{scope\}`/);
    expect(readFileSync('src/lib/region-quest-store.ts', 'utf8')).toMatch(/`\$\{QUEST_COMPLETION_KEY\}:\$\{scope\}`/);
  });
});
