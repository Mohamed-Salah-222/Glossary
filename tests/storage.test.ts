import { numberIn, oneOf, readStored, writeStored } from '../src/lib/storage.ts';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a value', () => {
    writeStored('k', 24);
    expect(readStored('k', numberIn(15, 30), 20)).toBe(24);
  });

  it('uses the fallback for missing, corrupt or invalid values', () => {
    expect(readStored('missing', numberIn(15, 30), 20)).toBe(20);
    localStorage.setItem('ig:bad', '{not json');
    expect(readStored('bad', numberIn(15, 30), 20)).toBe(20);
    writeStored('wrong', 'big');
    expect(readStored('wrong', numberIn(15, 30), 20)).toBe(20);
    writeStored('dialect', 'fr');
    expect(readStored('dialect', oneOf(['eg', 'lv']), 'eg')).toBe('eg');
  });

  it('clamps numbers into range', () => {
    writeStored('size', 99);
    expect(readStored('size', numberIn(15, 30), 20)).toBe(30);
  });
});
