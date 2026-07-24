import { describe, expect, it } from 'vitest';
import { LocalePolicy } from '../src/locale/locale-policy';

const options = {
  defaultLocale: 'en',
  fallbackLocale: 'en',
  supportedLocales: ['en', 'nl', 'fr'],
} as const;

function createPolicy(
  overrides: Partial<typeof options> & {
    strictLocales?: boolean;
    fallbackStrategy?: 'default-locale' | 'first-available' | 'null' | 'throw';
  } = {},
) {
  return new LocalePolicy({ ...options, ...overrides } as any);
}

describe('LocalePolicy', () => {
  describe('normalize', () => {
    it('returns defaultLocale when candidate is missing', () => {
      expect(createPolicy().normalize()).toBe('en');
      expect(createPolicy().normalize(undefined)).toBe('en');
    });

    it('matches supported locales case-insensitively and preserves configured casing', () => {
      const policy = new LocalePolicy({
        defaultLocale: 'en',
        supportedLocales: ['en', 'nl-BE'],
      });
      expect(policy.normalize('NL-be')).toBe('nl-BE');
    });

    it('falls back to base language then defaultLocale', () => {
      expect(createPolicy().normalize('nl-BE')).toBe('nl');
      expect(createPolicy().normalize('de')).toBe('en');
    });

    it('returns the raw candidate when strictLocales is false', () => {
      expect(createPolicy({ strictLocales: false }).normalize('de')).toBe('de');
    });
  });

  describe('resolutionCandidates', () => {
    it('returns exact, base, fallback, and default without duplicates', () => {
      const policy = createPolicy();
      expect(policy.resolutionCandidates('nl-BE', 'en')).toEqual([
        'nl-BE',
        'nl',
        'en',
      ]);
      expect(policy.resolutionCandidates('nl', 'en')).toEqual(['nl', 'en']);
      expect(policy.resolutionCandidates('en', 'en')).toEqual(['en']);
    });

    it('omits base when it equals the exact locale', () => {
      expect(createPolicy().resolutionCandidates('fr', 'en')).toEqual([
        'fr',
        'en',
      ]);
    });
  });

  describe('resolveValue', () => {
    it('resolves exact, base, and fallback locales', () => {
      const policy = createPolicy();
      const values = { en: 'Chair', nl: 'Stoel' };
      expect(policy.resolveValue(values, 'nl')).toBe('Stoel');
      expect(policy.resolveValue(values, 'nl-BE')).toBe('Stoel');
      expect(policy.resolveValue(values, 'fr')).toBe('Chair');
    });

    it('passes through null, scalars, and arrays', () => {
      const policy = createPolicy();
      expect(policy.resolveValue(null, 'nl')).toBeNull();
      expect(policy.resolveValue('already', 'nl')).toBe('already');
      expect(policy.resolveValue(['a'], 'nl')).toEqual(['a']);
    });

    it('applies fallbackStrategy after candidates miss', () => {
      const values = { de: 'Stuhl' };
      expect(
        createPolicy({ fallbackStrategy: 'first-available' }).resolveValue(
          values,
          'nl',
          'en',
        ),
      ).toBe('Stuhl');
      expect(
        createPolicy({ fallbackStrategy: 'null' }).resolveValue(
          values,
          'nl',
          'en',
        ),
      ).toBeNull();
      expect(() =>
        createPolicy({ fallbackStrategy: 'throw' }).resolveValue(
          values,
          'nl',
          'en',
        ),
      ).toThrow('No translation is available for locale "nl"');
    });
  });
});
