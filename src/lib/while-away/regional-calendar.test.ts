// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eligibleEvents, HOUR, type AwayContext, type OwnedCard } from './engine';
import { calendarCaption, CALENDAR_RECORDS, CALENDAR_RULES, QUALIFYING_GROWTH, recordFor, STATE_NAMES, STATE_ZONES, startInstants, statesNamedIn, windowEnd, zonedStartOfDay, type CalendarRecord } from './regional-calendar';
import { deriveCalendarContext, stageCaption } from './stage-evidence';
import { ruleStage, type WhileAwayRule } from './rules';

type Source = { records: CalendarRecord[]; summary: { records: number } };
const source = JSON.parse(readFileSync('docs/while-away/regional-calendar.source.json', 'utf8')) as Source;
const rules = (JSON.parse(readFileSync('docs/while-away/notification-rules.source.json', 'utf8')) as { rules: (WhileAwayRule & { source_taxon: string })[] }).rules;
const ruleById = new Map(rules.map((r) => [r.rule_id, r]));
const approvals = JSON.parse(readFileSync('docs/while-away/calendar-approvals.json', 'utf8')) as { rules: string[]; records: string[] };

const record = (key: string) => source.records.find((r) => r.key === key)!;
const rule = (id: string) => ruleById.get(id)!;

const dandelion: OwnedCard = { herbId: 'taraxacum-officinale', cardNumber: 1, commonName: 'Dandelion', scientificName: 'Taraxacum officinale', discoveredAt: Date.parse('2026-06-01T12:00:00Z'), growthIndex: 0 };
const context = (stateCode: string | null, qualified: Record<string, number> = {}): AwayContext => ({ regionId: stateCode ? `us-${stateCode.toLowerCase()}` : null, weather: [], weatherAt: null, stages: [], calendar: { stateCode, qualified } });
const interval = (start: string, end: string) => ({ id: 'i', start: Date.parse(start), end: Date.parse(end) });
const run = (opts: { owned?: OwnedCard[]; ctx: AwayContext; away: [string, string]; now: string; rules: WhileAwayRule[]; records: CalendarRecord[] }) =>
  eligibleEvents({ owned: opts.owned ?? [dandelion], interval: interval(...opts.away), context: opts.ctx, now: Date.parse(opts.now), rules: opts.rules, records: opts.records, calendar: opts.records } as never);

describe('the imported research of record', () => {
  it('holds all 132 records, each joined to an existing rule id, its card and its exact scientific name', () => {
    expect(source.records).toHaveLength(132);
    for (const rec of source.records) {
      const r = ruleById.get(rec.rule_id);
      expect(r, rec.key).toBeDefined();
      expect(r!.trigger, rec.key).toBe('local_stage_start');
      expect(rec.card_id, rec.key).toBe(r!.card_id);
      expect(rec.required_source_taxon, rec.key).toBe(r!.source_taxon);
      expect(rec.catalog_taxon, rec.key).toBe(r!.catalog_taxon);
    }
  });

  it('arrives inert: the research keeps its own unreviewed status, and only the owner\'s approvals reach the bundle', () => {
    for (const rec of source.records) {
      expect(rec.calendar_review_status).toBe('needs_editorial_review');
      expect(rec.publish_status).toBe('draft_review');
      expect((rec as unknown as { runtime_enabled: boolean }).runtime_enabled).toBe(false);
    }
    // The bundle is exactly the approvals: nothing the owner did not approve, and nothing approved that is missing.
    expect(CALENDAR_RULES.map((r) => r.rule_id).sort()).toEqual([...approvals.rules].sort());
    expect(CALENDAR_RECORDS.map((r) => r.key).sort()).toEqual([...approvals.records].sort());
  });

  it('the owner\'s approvals only name state windows whose rule is approved, and the engine accepts every one', () => {
    const doc = approvals as unknown as { held: Record<string, string>; reworded: Record<string, { was: { notification: string }; now: { headline: string; notification: string } }> };
    expect(Object.keys(doc.held)).toEqual([]);
    // The two notes that named another state were approved only after the owner chose state-neutral wording, which is what the table now says.
    expect(Object.keys(doc.reworded).sort()).toEqual(['13-local_stage_start-flower', '39-local_stage_start-flower']);
    for (const [id, change] of Object.entries(doc.reworded)) {
      expect(approvals.rules).toContain(id);
      expect(rule(id).notification).toBe(change.now.notification);
      expect(rule(id).headline).toBe(change.now.headline);
      expect(statesNamedIn(change.was.notification, rule(id).plant).length).toBe(1); // the old text did name a state
      expect(statesNamedIn(`${change.now.headline} ${change.now.notification}`, rule(id).plant)).toEqual([]);
    }
    for (const key of approvals.records) {
      const rec = record(key);
      expect(rec.region_type, key).toBe('state');
      expect(rec.start_month_day, key).not.toBeNull();
      expect(approvals.rules, key).toContain(rec.rule_id);
      expect(recordFor([rec], rule(rec.rule_id), rec.region_code), key).not.toBeNull();
    }
    expect(approvals.rules).toHaveLength(68);
    expect(approvals.records).toHaveLength(105);
    expect(CALENDAR_RECORDS.every((r) => r.region_type === 'state')).toBe(true);
  });

  it('keeps regional restrictions, precision and qualification exactly as supplied', () => {
    const nc = record('2-local_stage_start-flower|NC');
    expect(nc.region_type).toBe('state');
    expect(nc.date_precision).toBe('month');
    expect(nc.evidence_stage).toBe('flower_or_fruit'); // a combined proxy, kept as a proxy
    expect(nc.qualified_stage_observation_required_before_firing).toBe(true);
    expect(source.records.filter((r) => r.region_type !== 'state').length).toBe(25);
    expect(record('1-local_stage_start-flower|NC').start_month_day).toBeNull(); // no defensible distinct onset
    expect(source.records.filter((r) => r.key.includes('#')).map((r) => r.key)).toEqual(['16-local_stage_start-flower|GA-DEKALB#2']);
  });

  it('every state record has a zone to read its dates in, and every stage it names is one the engine can express', () => {
    for (const rec of source.records.filter((r) => r.region_type === 'state')) {
      expect(STATE_ZONES[rec.region_code], rec.key).toBeDefined();
      expect(() => ruleStage({ rule_id: rec.rule_id }), rec.key).not.toThrow();
      expect(QUALIFYING_GROWTH[rec.rule_stage], rec.key).toBeDefined();
    }
  });
});

describe('dates', () => {
  it('reads a window opening as local midnight, across both DST changes', () => {
    expect(new Date(zonedStartOfDay({ y: 2026, m: 3, d: 8 }, 'America/New_York')).toISOString()).toBe('2026-03-08T05:00:00.000Z'); // spring forward day starts at EST
    expect(new Date(zonedStartOfDay({ y: 2026, m: 3, d: 9 }, 'America/New_York')).toISOString()).toBe('2026-03-09T04:00:00.000Z'); // 23 hours later
    expect(new Date(zonedStartOfDay({ y: 2026, m: 11, d: 1 }, 'America/New_York')).toISOString()).toBe('2026-11-01T04:00:00.000Z');
    expect(new Date(zonedStartOfDay({ y: 2026, m: 11, d: 2 }, 'America/New_York')).toISOString()).toBe('2026-11-02T05:00:00.000Z'); // 25 hours later
    expect(new Date(zonedStartOfDay({ y: 2026, m: 4, d: 1 }, 'America/Los_Angeles')).toISOString()).toBe('2026-04-01T07:00:00.000Z');
  });

  it('finds a start only inside the range, and never for a record with no onset', () => {
    const r = { start_month_day: '04-01' };
    const from = Date.parse('2026-03-30T00:00:00Z');
    expect(startInstants(r, 'America/New_York', from, Date.parse('2026-03-31T00:00:00Z'))).toEqual([]);
    expect(startInstants(r, 'America/New_York', from, Date.parse('2026-04-03T00:00:00Z'))).toEqual([Date.parse('2026-04-01T04:00:00Z')]);
    expect(startInstants({ start_month_day: null }, 'America/New_York', 0, Date.parse('2030-01-01T00:00:00Z'))).toEqual([]);
  });

  it('spans New Year when the end is earlier than the start, and reads a season that ends 02-28 as the whole of February', () => {
    const winter = { start_month_day: '12-01', end_month_day: '02-28', date_precision: 'meteorological_season' as const };
    const opened = Date.parse('2026-12-01T05:00:00Z');
    expect(new Date(windowEnd(winter, 'America/New_York', opened)!).toISOString()).toBe('2027-03-01T05:00:00.000Z');
    const leapOpened = Date.parse('2027-12-01T05:00:00Z');
    expect(new Date(windowEnd(winter, 'America/New_York', leapOpened)!).toISOString()).toBe('2028-03-01T05:00:00.000Z'); // 2028 is a leap year: Feb 29 is inside
    expect(windowEnd({ start_month_day: '05-01', end_month_day: null }, 'America/New_York', opened)).toBeNull();
  });

  it('reads a leap-day start as 03-01 in a common year', () => {
    expect(startInstants({ start_month_day: '02-29' }, 'America/New_York', Date.parse('2027-02-27T00:00:00Z'), Date.parse('2027-03-02T12:00:00Z'))).toEqual([Date.parse('2027-03-01T05:00:00Z')]);
  });
});

describe('a calendar note (every approval here is a TEST fixture, not the owner\'s)', () => {
  const ga = record('1-local_stage_start-flower|GA'); // Dandelion, Georgia, 02-01 to 06-30, month precision, no qualification
  const ruleOne = rule('1-local_stage_start-flower');
  const base = { rules: [ruleOne], records: [ga] };
  const away = ['2027-01-30T12:00:00Z', '2027-02-02T14:00:00Z'] as [string, string];

  it('offers the note when the window opens during the absence, once, with a caption that says how coarse the date is', () => {
    const events = run({ ...base, ctx: context('GA'), away, now: '2027-02-02T15:00:00Z' });
    expect(events).toHaveLength(1);
    const event = events[0]!;
    expect(event.at).toBe(Date.parse('2027-02-01T05:00:00Z'));
    expect(event.expiresAt).toBe(Date.parse('2027-02-04T05:00:00Z')); // 72 h TTL
    expect(event.stageBasis).toBe('calendar');
    expect(event.sourceTitle).toBe(ga.source_title);
    expect(event.calendarCaption).toContain('may be beginning');
    expect(event.calendarCaption).toContain('no day is known');
    expect(event.calendarCaption).toContain('by month');
    expect(stageCaption(event.stageBasis, event.stageObservedAt, event.at, event.calendarCaption)).toBe(event.calendarCaption);
  });

  it('offers nothing for any of the wrong things', () => {
    const none = (over: Partial<Parameters<typeof run>[0]>) => expect(run({ ...base, ctx: context('GA'), away, now: '2027-02-02T15:00:00Z', ...over })).toEqual([]);
    none({ owned: [] }); // not owned
    none({ owned: [{ ...dandelion, scientificName: 'Taraxacum erythrospermum' }] }); // another taxon
    none({ owned: [{ ...dandelion, discoveredAt: Date.parse('2027-02-02T00:00:00Z') }] }); // the card arrived after the window opened
    none({ ctx: context('NC') }); // wrong state: GA's window is not NC's
    none({ ctx: context(null) }); // no state chosen
    none({ ctx: context('AK') }); // a state with no zone and no record
    none({ now: '2027-02-05T15:00:00Z' }); // expired (72 h)
    none({ away: ['2027-02-02T12:00:00Z', '2027-02-02T14:00:00Z'] }); // the window opened before this absence began
    none({ records: [{ ...ga, region_type: 'named_region' as const, region_code: 'GA' }] }); // a named region is not a state
    none({ records: [ga, { ...ga, key: `${ga.key}#2` }] }); // two records for one rule and state is an unresolved conflict: never guessed at
    none({ records: [] });
    none({ rules: [{ ...ruleOne, source_taxon: 'Taraxacum erythrospermum' }] });
  });

  it('never schedules an annual onset from a record with no start', () => {
    const noOnset = record('1-local_stage_start-flower|NC');
    expect(run({ rules: [ruleOne], records: [noOnset], ctx: context('NC'), away: ['2025-01-01T00:00:00Z', '2027-02-02T14:00:00Z'], now: '2027-02-02T15:00:00Z' })).toEqual([]);
  });

  it('with the real approved bundle: the Georgia Dandelion window opens a note, and a state without a window does not', () => {
    const live = (state: string) =>
      eligibleEvents({ owned: [dandelion], interval: interval(...away), context: context(state), now: Date.parse('2027-02-02T15:00:00Z'), rules: CALENDAR_RULES });
    expect(live('GA').map((e) => e.ruleId)).toEqual(['1-local_stage_start-flower']);
    expect(live('AK')).toEqual([]);
    expect(live('NC')).toEqual([]); // NC's Dandelion record is the no-onset one and is not approved
  });

  it('an unapproved rule has no presence in the bundle', () => {
    const ids = new Set(CALENDAR_RULES.map((r) => r.rule_id));
    expect(ids.has('13-local_stage_start-flower')).toBe(true); // approved after rewording
    expect(ids.has('2-not-a-rule')).toBe(false);
    expect(CALENDAR_RECORDS.some((r) => r.key.includes('|GA-DEKALB') || r.key.includes('|US-'))).toBe(false);
  });

  it('a record that needs a qualified stage fires only with a recent sighting of that stage, and keeps its own caption', () => {
    const nc = record('10-local_stage_start-flower|NC'); // Red Clover, NC, 04-01 to 11-30, qualified
    const chickweed: OwnedCard = { herbId: 'trifolium-pratense', cardNumber: 10, commonName: 'Red Clover', scientificName: nc.required_source_taxon, discoveredAt: Date.parse('2026-06-01T12:00:00Z'), growthIndex: 0 };
    const r13 = rule('10-local_stage_start-flower');
    const opts = { owned: [chickweed], rules: [r13], records: [nc], away: ['2027-03-30T12:00:00Z', '2027-04-02T14:00:00Z'] as [string, string], now: '2027-04-02T15:00:00Z' };
    expect(nc.qualified_stage_observation_required_before_firing).toBe(true);
    expect(run({ ...opts, ctx: context('NC') })).toEqual([]);
    const sighting = Date.parse('2027-03-28T12:00:00Z');
    const [event] = run({ ...opts, ctx: context('NC', { [r13.rule_id]: sighting }) });
    expect(event).toBeDefined();
    expect(event!.stageObservedAt).toBe(sighting);
    expect(stageCaption('calendar', event!.stageObservedAt, Date.parse(opts.now), event!.calendarCaption)).toMatch(/may be beginning.*Confirmed by your sighting 5d ago\.$/);
    expect(run({ ...opts, ctx: context('NC', { [r13.rule_id]: sighting - 30 * 24 * HOUR }) })).toEqual([]); // too old
  });

  it('derives the qualifying sighting from the matching growth stage only, and never from garden mastery', () => {
    const nc = record('10-local_stage_start-flower|NC');
    const chickweed: OwnedCard = { herbId: 'trifolium-pratense', cardNumber: 10, commonName: 'Red Clover', scientificName: nc.required_source_taxon, discoveredAt: 0, growthIndex: 2 };
    const r13 = rule('10-local_stage_start-flower');
    const now = Date.parse('2027-04-02T15:00:00Z');
    const derive = (growthStage: 'flowering' | 'fruiting' | 'leafing') =>
      deriveCalendarContext({ owned: [chickweed], sightings: [{ herbId: 'trifolium-pratense', growthStage, date: '2027-03-30' }], stateCode: 'NC', now, rules: [r13], records: [nc] }).qualified;
    expect(Object.keys(derive('flowering'))).toEqual([r13.rule_id]);
    expect(derive('fruiting')).toEqual({}); // a fruit sighting does not qualify a flower record
    expect(derive('leafing')).toEqual({});
    expect(deriveCalendarContext({ owned: [chickweed], sightings: [], stateCode: null, now, rules: [r13], records: [nc] })).toEqual({ stateCode: null, qualified: {} });
  });
});

describe('captions never claim a day for month-level data', () => {
  it('says "may be beginning" and names how coarse the source is, for every precision in the research', () => {
    for (const rec of source.records) {
      const caption = calendarCaption(rec);
      expect(caption, rec.key).toContain('may be beginning');
      expect(caption, rec.key).not.toMatch(/bloomed|today|has opened|is blooming/i);
      if (rec.date_precision !== 'reported_day_range') expect(caption, rec.key).toContain('no day is known');
    }
  });
});

describe('wording that names a place', () => {
  it('finds the states a note names, ignoring the plant\'s own name', () => {
    expect(statesNamedIn('Chickweed can bloom in Florida.', 'Chickweed')).toEqual(['FL']);
    expect(statesNamedIn('May bloom in North Georgia\u2019s woods.', 'Wild Geranium')).toEqual(['GA']);
    expect(statesNamedIn('New York Ironweed\u2019s purple clusters may be part of the late-season color.', 'New York Ironweed')).toEqual([]);
    expect(statesNamedIn('Found in West Virginia and Virginia.', '')).toEqual(['VA', 'WV']);
    expect(statesNamedIn('No place here.', 'Dandelion')).toEqual([]);
  });

  it('a note that names a state is matched only to that state (so a North Carolina player never reads about Florida)', () => {
    const nc = record('13-local_stage_start-flower|NC');
    const naming = { ...rule('13-local_stage_start-flower'), notification: 'Chickweed can bloom through the cooler months in Florida.' }; // the original wording
    expect(statesNamedIn(`${naming.headline} ${naming.notification}`, naming.plant)).toEqual(['FL']);
    expect(recordFor([nc], naming, 'NC')).toBeNull();
    const fl = { ...nc, region_code: 'FL', key: '13-local_stage_start-flower|FL' };
    expect(recordFor([fl], naming, 'FL')).not.toBeNull(); // the state it names is fine
    expect(recordFor([nc], rule('13-local_stage_start-flower'), 'NC')).not.toBeNull(); // the reworded note
    // A plant whose own name contains a state is unaffected.
    expect(recordFor([record('1-local_stage_start-flower|GA')], rule('1-local_stage_start-flower'), 'GA')).not.toBeNull();
    expect(recordFor([record('71-local_stage_start-flower_or_fruit|NC')], rule('71-local_stage_start-flower_or_fruit'), 'NC')).not.toBeNull();
  });

  it('the approval pack\'s columns agree with what the app computes', () => {
    const [header, ...lines] = readFileSync('docs/while-away/wording-approval-pack.csv', 'utf8').trimEnd().split('\n');
    expect(header).toContain('player_caption');
    // Parse the CSV properly (quoted commas and quotes are present in the text).
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    const text = [header, ...lines].join('\n') + '\n';
    for (let i = 0; i < text.length; i += 1) {
      const c = text[i]!;
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') quoted = false; else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    const cols = rows[0]!;
    const body = rows.slice(1).map((r) => Object.fromEntries(cols.map((k, i) => [k, r[i]!])));
    expect(body).toHaveLength(source.records.length);
    for (const csvRow of body) {
      const rec = record(csvRow.record_key!);
      const r = rule(rec.rule_id);
      const named = statesNamedIn(`${r.headline} ${r.notification}`, r.plant);
      expect(csvRow.wording_names_states, rec.key).toBe(named.join(' '));
      const fires = rec.region_type === 'state' && rec.start_month_day !== null && recordFor([rec], r, rec.region_code) !== null;
      expect(csvRow.can_fire_in_app === 'yes', rec.key).toBe(fires);
      expect(csvRow.player_caption, rec.key).toBe(fires ? calendarCaption(rec) : '');
      // The column records only what the owner decided in calendar-approvals.json.
      expect(csvRow.owner_decision, rec.key).toBe(approvals.records.includes(rec.key) ? 'approve' : csvRow.owner_decision === 'hold' ? 'hold' : '');
    }
  });

  it('keeps the python and TypeScript state-name tables identical', () => {
    const py = readFileSync('scripts/while-away/_states.py', 'utf8');
    for (const [code, name] of Object.entries(STATE_NAMES)) expect(py, code).toContain(`'${code}': '${name}'`);
    expect((py.match(/'[A-Z]{2}': '/g) ?? []).length).toBe(Object.keys(STATE_NAMES).length);
  });
});

describe('notes stay a short line', () => {
  it('neither Home nor the Garden prints a calendar note\'s source-and-precision caption (the owner removed it from both)', () => {
    const panel = readFileSync('src/components/while-away/WhileAwayPanel.tsx', 'utf8');
    expect(panel).toContain("row.stageBasis !== 'calendar'");
    const garden = readFileSync('src/components/garden/GardenNotes.tsx', 'utf8');
    expect(garden).not.toContain('calendarCaption');
    expect(garden).not.toContain('stageCaption');
  });
});
