// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { readDataDir } from '../scripts/read-data-dir.ts';
import { validateData, type RawData } from '../src/lib/validate.ts';

const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}/`, import.meta.url));
const dataDir = fileURLToPath(new URL('../data/', import.meta.url));

/** A fresh, valid data set to mutate in each test. */
function base(): RawData {
  return structuredClone(readDataDir(fixture('valid')));
}

function errorsOf(raw: RawData): string[] {
  const result = validateData(raw);
  expect(result.ok).toBe(false);
  return result.errors;
}

const term = (over: Record<string, unknown>) => ({
  id: 'tx',
  en: 'x',
  ar_eg: 'س',
  domains: ['med'],
  source: 'curated',
  reviewed: false,
  ...over,
});

describe('validateData', () => {
  it('accepts the real /data folder', () => {
    const result = validateData(readDataDir(dataDir));
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it('accepts the valid fixture', () => {
    expect(validateData(base()).errors).toEqual([]);
  });

  it('reports every problem in the invalid fixture', () => {
    const errors = validateData(readDataDir(fixture('invalid'))).errors;
    const expected = [
      /terms\/med\.json at 1\.en: must not be empty/,
      /terms\/pharm\.json at 0\.source/,
      /scripts\/rr\.json at 1\.lines\.0\.ar_eg: must not be empty/,
      /dialects\/xx\.json at 0\.dialect/,
      /dialects\/xx\.json at 0\.source/,
      /dialect-names\.json at 0\.ar: must not be empty/,
      /dialect-names\.json: missing dialect "ma"/,
      /Duplicate term\/script line id "s1" in scripts\/rr\.json \(first in terms\/med\.json\)/,
      /terms\/med\.json term t1: unknown domain "nope"/,
      /terms\/med\.json term t1: related id "t404" does not exist/,
      /clusters\.json cluster c1: term id "t999" does not exist/,
      /clusters\.json cluster c1 group "rare": term id "t998" does not exist/,
    ];
    for (const re of expected)
      expect(
        errors.some((e) => re.test(e)),
        re.source,
      ).toBe(true);
  });

  it('rejects a domain without a valid group', () => {
    const raw = base();
    (raw.domains as object[]).push({ id: 'x', label: 'X', group: 'Finance' });
    expect(errorsOf(raw).join('\n')).toMatch(/domains\.json at 3\.group/);
  });

  it('rejects unexpected fields', () => {
    const raw = base();
    raw.termFiles.med = [term({ extra: 1 })];
    expect(errorsOf(raw).join('\n')).toMatch(/terms\/med\.json/);
  });

  it.each([
    ['en', { en: '' }],
    ['ar_eg', { ar_eg: '   ' }],
    ['ar_msa', { ar_msa: '' }],
  ])('rejects an empty %s', (field, over) => {
    const raw = base();
    raw.termFiles.med = [term(over)];
    expect(errorsOf(raw).join('\n')).toContain(`at 0.${field}: must not be empty`);
  });

  it('rejects duplicate term ids across files', () => {
    const raw = base();
    raw.termFiles.general = [term({ id: 't1', domains: ['general'] })];
    expect(errorsOf(raw)).toContain(
      'Duplicate term/script line id "t1" in terms/med.json (first in terms/general.json)',
    );
  });

  it('rejects a term id reused as a script line id', () => {
    const raw = base();
    raw.termFiles.med = [term({ id: 's1' })];
    expect(errorsOf(raw).join('\n')).toMatch(/Duplicate term\/script line id "s1"/);
  });

  it('rejects unknown domains in terms and scripts', () => {
    const raw = base();
    raw.termFiles.med = [term({ domains: ['med', 'zzz'] })];
    raw.scriptFiles.rr = [
      {
        id: 'c',
        domain: 'yyy',
        title: 'T',
        lines: [{ id: 'l', en: 'e', ar_eg: 'ع', source: 'curated', reviewed: false }],
      },
    ];
    const errors = errorsOf(raw).join('\n');
    expect(errors).toMatch(/term tx: unknown domain "zzz"/);
    expect(errors).toMatch(/chunk c: unknown domain "yyy"/);
  });

  it('rejects a term stored in the wrong domain file', () => {
    const raw = base();
    raw.termFiles.med = [term({ domains: ['general', 'med'] })];
    expect(errorsOf(raw).join('\n')).toMatch(/first domain is "general" but it is in med\.json/);
  });

  it('rejects related ids that do not exist, including script line ids', () => {
    const raw = base();
    raw.termFiles.med = [term({ related: ['s1'] })];
    expect(errorsOf(raw).join('\n')).toMatch(/related id "s1" does not exist/);
  });

  it('rejects cluster term ids that do not exist', () => {
    const raw = base();
    raw.clusters = [{ id: 'c', label: 'C', terms: ['nope'] }];
    expect(errorsOf(raw).join('\n')).toMatch(/cluster c: term id "nope" does not exist/);
  });

  it('rejects a dialect entry without a source', () => {
    const raw = base();
    raw.dialectFiles.lv = [
      { id: 'd', dialect: 'lv', word: 'w', meaning_en: 'm', source: '', verified: true },
    ];
    expect(errorsOf(raw).join('\n')).toMatch(/dialects\/lv\.json at 0\.source/);
  });

  it('rejects a script line without source or reviewed', () => {
    const raw = base();
    raw.scriptFiles.rr = [
      { id: 'c', domain: 'rr', title: 'T', lines: [{ id: 'l', en: 'e', ar_eg: 'ع' }] },
    ];
    const errors = errorsOf(raw).join('\n');
    expect(errors).toMatch(/scripts\/rr\.json at 0\.lines\.0\.source/);
    expect(errors).toMatch(/scripts\/rr\.json at 0\.lines\.0\.reviewed/);
  });

  it('accepts false_friend as an explanation and allows unverified entries', () => {
    const raw = base();
    raw.dialectFiles.lv = [
      {
        id: 'd',
        dialect: 'lv',
        word: 'w',
        meaning_en: 'm',
        false_friend: 'means x in Egypt',
        source: 's',
        verified: false,
      },
    ];
    expect(validateData(raw).errors).toEqual([]);
  });

  it.each([[true], [' ']])('rejects false_friend = %j', (false_friend) => {
    const raw = base();
    raw.dialectFiles.lv = [
      {
        id: 'd',
        dialect: 'lv',
        word: 'w',
        meaning_en: 'm',
        false_friend,
        source: 's',
        verified: true,
      },
    ];
    expect(errorsOf(raw).join('\n')).toMatch(/dialects\/lv\.json at 0\.false_friend/);
  });
});
