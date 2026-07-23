import { describe, expect, it } from 'vitest';
import {
  MysqlTranslationQueryAdapter,
  PostgresTranslationQueryAdapter,
} from '../src';

const options = {
  alias: 'product',
  property: 'details',
  locale: 'nl',
  fallbackLocale: 'en',
};

describe('query adapters', () => {
  it('creates a parameterized PostgreSQL expression', () => {
    const parameters = {};
    const expression =
      new PostgresTranslationQueryAdapter().localizedExpression(
        options,
        parameters,
        'translation_product_details_0',
      );
    expect(expression).toContain('->> :translation_product_details_0Locale');
    expect(parameters).toEqual({
      translation_product_details_0Locale: 'nl',
      translation_product_details_0FallbackLocale: 'en',
    });
  });

  it('creates a parameterized MySQL expression', () => {
    const parameters = {};
    const expression = new MysqlTranslationQueryAdapter().localizedExpression(
      options,
      parameters,
      'translation_product_details_0',
    );
    expect(expression).toContain('JSON_EXTRACT');
    expect(parameters).toEqual({
      translation_product_details_0LocalePath: '$.nl',
      translation_product_details_0FallbackLocalePath: '$.en',
    });
  });

  it('namespaces parameters so repeated calls do not collide', () => {
    const parameters: Record<string, unknown> = {};
    const adapter = new PostgresTranslationQueryAdapter();
    adapter.localizedExpression(
      { ...options, locale: 'fr' },
      parameters,
      'translation_product_name_0',
    );
    adapter.localizedExpression(
      { ...options, locale: 'nl' },
      parameters,
      'translation_product_details_1',
    );
    expect(parameters).toEqual({
      translation_product_name_0Locale: 'fr',
      translation_product_name_0FallbackLocale: 'en',
      translation_product_details_1Locale: 'nl',
      translation_product_details_1FallbackLocale: 'en',
    });
  });
});
