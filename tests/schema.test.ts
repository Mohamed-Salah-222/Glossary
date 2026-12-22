import domains from '../data/domains.json';
import terms from '../data/terms.json';
import { parseGlossary } from '../src/lib/schema.ts';

describe('glossary data', () => {
  it('passes schema validation', () => {
    const glossary = parseGlossary(domains, terms);
    expect(glossary.terms.length).toBeGreaterThan(0);
    expect(glossary.domains.length).toBeGreaterThan(0);
  });

  it('rejects a term that references an unknown domain', () => {
    const bad = [
      { id: 't1', en: 'x', ar_eg: 'س', domains: ['nope'], source: 's', reviewed: false },
    ];
    expect(() => parseGlossary([{ id: 'a', label: 'A' }], bad)).toThrow(/unknown domain/);
  });

  it('rejects unexpected fields', () => {
    const bad = [
      { id: 't1', en: 'x', ar_eg: 'س', domains: ['a'], source: 's', reviewed: false, x: 1 },
    ];
    expect(() => parseGlossary([{ id: 'a', label: 'A' }], bad)).toThrow();
  });
});
