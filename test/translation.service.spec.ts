import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import {
  LocalePolicy,
  TranslationContextService,
  TranslationService,
} from '../src';
import { ProductFixture } from './fixtures';

const options = {
  defaultLocale: 'en',
  fallbackLocale: 'en',
  supportedLocales: ['en', 'nl', 'fr'],
} as const;

function createService() {
  const context = new TranslationContextService(options as any);
  const localePolicy = new LocalePolicy(options as any);
  return new TranslationService(options as any, context, localePolicy);
}

describe('TranslationService', () => {
  it('resolves exact, base and fallback locales', () => {
    const service = createService();
    const values = { en: 'Chair', nl: 'Stoel' };
    expect(service.resolve(values, 'nl')).toBe('Stoel');
    expect(service.resolve(values, 'nl-BE')).toBe('Stoel');
    expect(service.resolve(values, 'fr')).toBe('Chair');
  });

  it('sets and removes a translation', () => {
    const service = createService();
    const product = new ProductFixture();
    product.details = { en: 'Details' };
    service.set(product, 'details', 'nl', 'Beschrijving');
    expect(product.details.nl).toBe('Beschrijving');
    service.remove(product, 'details', 'en');
    expect(product.details).toEqual({ nl: 'Beschrijving' });
  });

  it('rejects unsupported locales and non-translatable fields', () => {
    const service = createService();
    const product = new ProductFixture();
    expect(() => service.set(product, 'details', 'de', 'Text')).toThrow(
      'Unsupported locale',
    );
    expect(() => service.set(product, 'price', 'nl', 20)).toThrow(
      'not translatable',
    );
  });

  it('throws instead of silently discarding locales when the property was already localized', () => {
    const service = createService();
    const product = new ProductFixture();
    product.details = 'Beschrijving' as unknown as Record<string, string>;
    expect(() => service.set(product, 'details', 'fr', 'Description')).toThrow(
      'no longer holds a translation map',
    );
    expect(() => service.remove(product, 'details', 'nl')).toThrow(
      'no longer holds a translation map',
    );
  });
});
