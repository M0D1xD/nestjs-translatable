import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import {
  TranslationContextService,
  TranslationResponseTransformer,
  TranslationService,
} from '../src';
import { ProductFixture } from './fixtures';

const options = {
  defaultLocale: 'en',
  fallbackLocale: 'en',
  supportedLocales: ['en', 'nl', 'fr'],
  responseMode: 'localized',
} as const;

describe('TranslationResponseTransformer', () => {
  it('localizes entities without mutating them', () => {
    const context = new TranslationContextService(options as any);
    const service = new TranslationService(options as any, context);
    const transformer = new TranslationResponseTransformer(
      options as any,
      context,
      service,
    );
    const product = new ProductFixture();
    product.name = { en: 'Chair', nl: 'Stoel' };
    product.details = { en: 'Details', nl: 'Beschrijving' };

    const result = context.run(
      { locale: 'nl', fallbackLocale: 'en', responseMode: 'localized' },
      () => transformer.transform(product),
    ) as any;

    expect(result.name).toBe('Stoel');
    expect(result.details).toBe('Beschrijving');
    expect(product.name).toEqual({ en: 'Chair', nl: 'Stoel' });
  });

  it('can return localized and raw values together', () => {
    const context = new TranslationContextService(options as any);
    const service = new TranslationService(options as any, context);
    const transformer = new TranslationResponseTransformer(
      options as any,
      context,
      service,
    );
    const product = new ProductFixture();
    product.name = { en: 'Chair' };
    product.details = { en: 'Details' };
    const result = transformer.transform(product, 'both') as any;
    expect(result.name).toBe('Chair');
    expect(result.nameTranslations).toEqual({ en: 'Chair' });
  });

  it('uses an explicit locale override instead of the request context locale', () => {
    const context = new TranslationContextService(options as any);
    const service = new TranslationService(options as any, context);
    const transformer = new TranslationResponseTransformer(
      options as any,
      context,
      service,
    );
    const product = new ProductFixture();
    product.name = { en: 'Chair', nl: 'Stoel', fr: 'Chaise' };
    product.details = { en: 'Details' };

    const result = context.run(
      { locale: 'nl', fallbackLocale: 'en', responseMode: 'localized' },
      () => transformer.transform(product, undefined, 'fr'),
    ) as any;

    expect(result.name).toBe('Chaise');
  });

  it('does not expose a live reference to the entity translation map in both mode', () => {
    const context = new TranslationContextService(options as any);
    const service = new TranslationService(options as any, context);
    const transformer = new TranslationResponseTransformer(
      options as any,
      context,
      service,
    );
    const product = new ProductFixture();
    product.name = { en: 'Chair' };
    product.details = { en: 'Details' };
    const result = transformer.transform(product, 'both') as any;

    expect(result.nameTranslations).not.toBe(product.name);
    result.nameTranslations.en = 'Mutated';
    expect(product.name.en).toBe('Chair');
  });
});
