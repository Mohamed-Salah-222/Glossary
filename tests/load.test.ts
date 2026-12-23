import {
  getAllTerms,
  getClusters,
  getDialectEntries,
  getDomains,
  getDomainsByGroup,
  getScripts,
  getTerms,
} from '../src/lib/data/load.ts';

describe('data getters', () => {
  it('returns domains in display order with groups', () => {
    const domains = getDomains();
    expect(domains).toHaveLength(32);
    expect(domains.slice(0, 3).map((d) => d.id)).toEqual(['rr', 'ins', 'claims']);
    expect(domains.at(-1)).toMatchObject({ id: 'general', group: 'Other' });
  });

  it('groups domains in a fixed order', () => {
    const groups = getDomainsByGroup();
    expect(groups.map((g) => g.group)).toEqual(['Insurance & benefits', 'Medical', 'Other']);
    expect(groups.map((g) => g.domains.length)).toEqual([8, 23, 1]);
    expect(groups[1]?.domains[0]?.id).toBe('pcp');
  });

  it('keeps every seed item: terms + script lines = 1434', () => {
    const lines = getScripts('rr').reduce((n, c) => n + c.lines.length, 0);
    expect(getAllTerms()).toHaveLength(1361);
    expect(lines).toBe(73);
    expect(getAllTerms().length + lines).toBe(1434);
    expect(new Set(getAllTerms().map((t) => t.id)).size).toBe(1361);
  });

  it('returns terms for a domain, including terms filed under another domain', () => {
    const med = getTerms('med');
    expect(med.length).toBeGreaterThan(0);
    expect(med.every((t) => t.domains.includes('med'))).toBe(true);
    const crossFiled = getAllTerms().find((t) => t.domains.length > 1);
    const otherDomain = crossFiled?.domains[1];
    expect(otherDomain).toBeDefined();
    expect(getTerms(otherDomain ?? '')).toContain(crossFiled);
  });

  it('returns an empty list for a domain with no terms or an unknown id', () => {
    expect(getTerms('rr')).toEqual([]);
    expect(getTerms('does-not-exist')).toEqual([]);
    expect(getScripts('med')).toEqual([]);
  });

  it('returns rr scripts in seed order', () => {
    const scripts = getScripts('rr');
    expect(scripts.map((c) => c.id)).toEqual([
      'rr-opening-and-verification',
      'rr-your-rights',
      'rr-your-responsibilities',
      'rr-complaints-and-appeals',
      'rr-benefits-and-closing',
    ]);
    expect(scripts[0]?.lines[0]?.id).toBe('t0001');
  });

  it('returns empty clusters and dialect entries', () => {
    expect(getClusters()).toEqual([]);
    expect(getDialectEntries()).toEqual([]);
  });
});
