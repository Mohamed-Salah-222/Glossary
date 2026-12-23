import { filterDomains } from '../src/lib/callTypeFilter.ts';
import { getDomains } from '../src/lib/data/load.ts';

const domains = getDomains();
const first = (q: string) => filterDomains(domains, q)[0]?.id;

describe('filterDomains', () => {
  it.each([
    ['uro', 'uro'],
    ['eye', 'eye'],
    ['ear', 'ent'],
    ['den', 'dental'],
    ['DEN', 'dental'],
    ['rights', 'rr'],
    ['skin', 'derm'],
    ['911', 'er'],
  ])('"%s" finds %s first', (query, id) => {
    expect(first(query)).toBe(id);
  });

  it('matches word prefixes, not the middle of words, when a prefix matches', () => {
    // "ins" starts "Insurance" words; it must not also return e.g. "Primary" or "Mental".
    const ids = filterDomains(domains, 'ins').map((d) => d.id);
    expect(ids).toEqual(['rr', 'ins']);
  });

  it('requires every query word to match', () => {
    expect(filterDomains(domains, 'insurance billing').map((d) => d.id)).toEqual(['ins']);
  });

  it('falls back to substring when no word starts with the query', () => {
    const ids = filterDomains(domains, 'ology').map((d) => d.id);
    expect(ids).toContain('cardio');
    expect(ids).toContain('uro');
  });

  it('returns everything in order for an empty query and nothing for no match', () => {
    expect(filterDomains(domains, '  ')).toBe(domains);
    expect(filterDomains(domains, 'zzzz')).toEqual([]);
  });
});
