import { latestCatalogTerm, parseTermKey, termKey, termLabel } from './types';

describe('terms', () => {
  it('round-trips term keys and labels', () => {
    const t = parseTermKey('2027-Summer1')!;
    expect(termKey(t)).toBe('2027-Summer1');
    expect(termLabel(t)).toBe('Summer Session 1, 2027');
    expect(parseTermKey('2027-Autumn')).toBeNull();
  });

  it('finds the most recent offering, ordering quarters within a year', () => {
    const terms = ['2025 Fall', '2026 Spring', '2026 Fall', '2026 Winter', '2026 Summer10wk'];
    expect(latestCatalogTerm(terms)).toEqual({ year: '2026', quarter: 'Fall' });
    expect(latestCatalogTerm(terms, { year: '2026', quarter: 'Fall' })).toEqual({ year: '2026', quarter: 'Summer10wk' });
    expect(latestCatalogTerm([])).toBeNull();
  });
});
