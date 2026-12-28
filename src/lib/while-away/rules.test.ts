import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTENT_VERSION, PILOT_RULE_IDS, PILOT_RULES, ruleStage } from './rules';
import { whileAwayMode } from './flag';

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');
type Source = Record<string, unknown> & { rule_id: string; card_id: number; source_taxon: string; catalog_taxon: string };
const all = JSON.parse(read('docs/while-away/notification-rules.source.json')).rules as Source[];

const herbs = (file: string) => {
  const parsed = JSON.parse(read(file));
  return (Array.isArray(parsed) ? parsed : parsed.herbs) as { id: string; cardNumber: number; scientificName: string }[];
};
const catalogue = new Map([...herbs('src/data/herbs.json'), ...herbs('src/data/herbs-expansion.json')].map((h) => [h.cardNumber, h]));
const held = Object.keys(JSON.parse(read('supabase/functions/_shared/herbdex/expansion-approved.json')).held as object);

describe('all 201 rule records, validated by script (only five are active)', () => {
  it('the supplied table has 201 records for 125 cards, all draft_review', () => {
    expect(all).toHaveLength(201);
    expect(new Set(all.map((r) => r.card_id)).size).toBe(125);
    expect(new Set(all.map((r) => r.rule_id)).size).toBe(201);
    expect(all.every((r) => r.publish_status === 'draft_review')).toBe(true);
  });

  it('every record is structurally valid (the python validator exits 0)', () => {
    const out = execFileSync('python3', ['-I', 'scripts/while-away/extract_pilot_rules.py'], { cwd: root, encoding: 'utf8' });
    expect(out).toContain('records=201 cards=125 errors=0');
    expect(out).toContain('pilot-rules.json is current');
  });

  it('every record points at a real catalogue card, and none at a held card', () => {
    for (const rule of all) {
      const card = catalogue.get(rule.card_id);
      expect(card, `${rule.rule_id}: card ${rule.card_id} is not in the catalogue`).toBeDefined();
      expect(held, `${rule.rule_id} targets a held card`).not.toContain(card!.id);
    }
  });

  it('records the one known taxon disagreement instead of hiding it', () => {
    const mismatched = all
      .filter((r) => catalogue.get(r.card_id)!.scientificName.split(' ').slice(0, 2).join(' ') !== r.catalog_taxon.split(' ').slice(0, 2).join(' '))
      .map((r) => r.rule_id);
    expect(mismatched).toEqual(['25-local_stage_start-flower_or_fruit']); // inactive; needs a content decision
  });
});

describe('the pilot allowlist', () => {
  it('holds exactly the five pilot rules and no other record', () => {
    expect(PILOT_RULES.map((r) => r.rule_id)).toEqual([...PILOT_RULE_IDS]);
    const bundled = JSON.parse(read('src/lib/while-away/pilot-rules.json')).rules as Source[];
    expect(bundled.map((r) => r.rule_id)).toEqual([...PILOT_RULE_IDS]);
    const text = read('src/lib/while-away/pilot-rules.json');
    for (const other of all.filter((r) => !PILOT_RULE_IDS.includes(r.rule_id as never)).slice(0, 25)) expect(text).not.toContain(other.rule_id);
  });

  it('matches the supplied table field for field, and names a species the catalogue agrees with', () => {
    for (const rule of PILOT_RULES) {
      const source = all.find((r) => r.rule_id === rule.rule_id)!;
      for (const [key, value] of Object.entries(rule)) expect(source[key], `${rule.rule_id}.${key}`).toEqual(value);
      expect(catalogue.get(rule.card_id)!.scientificName).toBe(rule.source_taxon);
    }
  });

  it('derives the needed stage from the rule id', () => {
    expect(PILOT_RULES.map((r) => ruleStage(r))).toEqual(PILOT_RULES.map((rule) => (rule.rule_id.endsWith('-leaf') ? 'leaf' : rule.rule_id.endsWith('-mature_seed') ? 'mature_seed' : 'flower')));
    expect(() => ruleStage({ rule_id: '1-rain_onset-bud' })).toThrow();
  });

  it('ships no other candidate id in the app source', () => {
    const files = (dir: string): string[] => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
    const code = files('src/lib/while-away').filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes('.test.')).map(read).join('\n') + read('src/components/while-away/WhileAwayPanel.tsx');
    // Only a RULE ID (card number, trigger, stage) would be a candidate shipped in code. Naming a trigger the engine supports or deliberately disables is not that.
    expect(code).not.toMatch(/\b\d+-(local_stage_start|photo_followup|field_stage_verified|winter_window_start|drying_after_wet|warm_morning)-/);
    expect(CONTENT_VERSION).toBe('pilot-6');
  });
});

describe('the feature is off, inert and self-contained', () => {
  const sources = [
    // `station-client.ts` is the ONE module allowed to reach the network (through the weather-observations edge function); see station-client.test.ts.
    ...readdirSync(join(root, 'src/lib/while-away')).filter((f) => /\.ts$/.test(f) && !f.includes('.test.') && f !== 'station-client.ts').map((f) => read(`src/lib/while-away/${f}`)),
    read('src/components/while-away/WhileAwayPanel.tsx'),
  ].join('\n');
  const code = sources.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  it('is off unless the flag says otherwise, and `on` never falls back to fixtures', () => {
    expect(whileAwayMode(undefined)).toBe('off');
    expect(whileAwayMode('')).toBe('off');
    expect(whileAwayMode('1')).toBe('off');
    expect(whileAwayMode('fixture')).toBe('fixture');
    expect(whileAwayMode('on')).toBe('on');
    const panel = read('src/components/while-away/WhileAwayPanel.tsx');
    expect(panel).toContain("if (mode === 'off') return null;");
    expect(read('src/components/while-away/useAwayFeed.ts')).toContain("const live = mode === 'on';");
    expect(read('src/components/while-away/useAwayFeed.ts')).toContain('context: live ? null : fixtureContext(scenario, now)');
  });

  it('makes no network call and reads no progression, reward or reducer module', () => {
    expect(code).not.toMatch(/\bfetch\(|XMLHttpRequest|navigator\.sendBeacon|WebSocket|supabase/);
    expect(code).not.toMatch(/herbdex-reducer|progression|applyDiscovery|applyLearned|reconcile|coins|xp\b/i);
    expect(code).not.toMatch(/Math\.random/);
  });

  it('never writes the collection state: it only reads discoveries', () => {
    expect(code).not.toMatch(/useHerbdex\(\)[\s\S]{0,80}(discover|learn|master)\(/);
    expect(code).not.toMatch(/\.(discover|learn|master|recordUnlocks)\(/);
  });

  it('is mounted once, in ReturningHome, and nowhere else', () => {
    const home = read('src/components/herbdex/ReturningHome.tsx');
    expect(home.match(/<WhileAwayPanel \/>/g)).toHaveLength(1);
    expect(read('src/components/herbdex/FirstTimeHome.tsx')).not.toContain('WhileAway');
  });

  it('keeps the engine pure: the clock and storage are arguments', () => {
    const engine = read('src/lib/while-away/engine.ts').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(engine).not.toMatch(/Date\.now|new Date\(|localStorage|window\.|document\./);
  });

  it('tags every fixture row so it can never read as live', () => {
    const engine = read('src/lib/while-away/engine.ts');
    expect(engine).toMatch(/basis\?: 'fixture' \| 'live'/);
    expect(read('src/components/while-away/WhileAwayPanel.tsx')).toContain("'TEST fixture data. '");
  });
});
