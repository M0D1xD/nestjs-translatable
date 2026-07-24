import { describe, expect, it } from 'vitest';
import {
  MysqlTranslationQueryAdapter,
  PostgresTranslationQueryAdapter,
} from '../src';

const options = {
  alias: 'product',
  property: 'details',
  locales: ['nl', 'en'],
};

describe('query adapters', () => {
  it('creates a parameterized PostgreSQL expression over all locale candidates', () => {
    const parameters = {};
    const expression =
      new PostgresTranslationQueryAdapter().localizedExpression(
        options,
        parameters,
        'translation_product_details_0',
      );
    expect(expression).toBe(
      'COALESCE(product.details ->> :translation_product_details_0Locale0, product.details ->> :translation_product_details_0Locale1)',
    );
    expect(parameters).toEqual({
      translation_product_details_0Locale0: 'nl',
      translation_product_details_0Locale1: 'en',
    });
  });

  it('creates a parameterized MySQL expression over all locale candidates', () => {
    const parameters = {};
    const expression = new MysqlTranslationQueryAdapter().localizedExpression(
      options,
      parameters,
      'translation_product_details_0',
    );
    expect(expression).toContain('JSON_EXTRACT');
    expect(parameters).toEqual({
      translation_product_details_0LocalePath0: '$.nl',
      translation_product_details_0LocalePath1: '$.en',
    });
  });

  it('namespaces parameters so repeated calls do not collide', () => {
    const parameters: Record<string, unknown> = {};
    const adapter = new PostgresTranslationQueryAdapter();
    adapter.localizedExpression(
      { ...options, locales: ['fr', 'en'] },
      parameters,
      'translation_product_name_0',
    );
    adapter.localizedExpression(
      { ...options, locales: ['nl', 'en'] },
      parameters,
      'translation_product_details_1',
    );
    expect(parameters).toEqual({
      translation_product_name_0Locale0: 'fr',
      translation_product_name_0Locale1: 'en',
      translation_product_details_1Locale0: 'nl',
      translation_product_details_1Locale1: 'en',
    });
  });

  it('includes base-language candidates when provided', () => {
    const parameters = {};
    const expression =
      new PostgresTranslationQueryAdapter().localizedExpression(
        {
          alias: 'product',
          property: 'details',
          locales: ['nl-BE', 'nl', 'en'],
        },
        parameters,
        'translation_product_details_0',
      );
    expect(expression).toContain('Locale0');
    expect(expression).toContain('Locale1');
    expect(expression).toContain('Locale2');
    expect(parameters).toEqual({
      translation_product_details_0Locale0: 'nl-BE',
      translation_product_details_0Locale1: 'nl',
      translation_product_details_0Locale2: 'en',
    });
  });
});
