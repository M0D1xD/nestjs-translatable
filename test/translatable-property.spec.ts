import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import {
  LocalePolicy,
  TranslatableProperty,
  TranslationContextService,
  TranslationResponseTransformer,
  TranslationService,
  getTranslatableColumns,
} from '../src';

const options = {
  defaultLocale: 'en',
  fallbackLocale: 'en',
  supportedLocales: ['en', 'nl', 'fr'],
  responseMode: 'localized',
} as const;

// Stands in for a nestjs-paginate / Swagger response DTO: a class distinct
// from the TypeORM entity, constructed by a mapper or class-transformer
// rather than hydrated by TypeORM.
class ProductResponseDto {
  id!: string;

  @TranslatableProperty({ fallbackLocale: 'fr' })
  name: any;

  price!: string;
}

class PaginatedDto {
  data!: ProductResponseDto[];
  meta!: unknown;
}

describe('TranslatableProperty', () => {
  it('registers metadata without requiring a TypeORM column', () => {
    const fields = getTranslatableColumns(ProductResponseDto);
    expect(fields.map(field => field.propertyKey)).toEqual(['name']);
    expect(fields[0]?.fallbackLocale).toBe('fr');
  });

  it('lets the transformer localize DTO instances nested inside a paginated wrapper', () => {
    const context = new TranslationContextService(options as any);
    const service = new TranslationService(
      options as any,
      context,
      new LocalePolicy(options as any),
    );
    const transformer = new TranslationResponseTransformer(
      options as any,
      context,
      service,
    );

    const dto = new ProductResponseDto();
    dto.id = '1';
    dto.name = { en: 'Chair', nl: 'Stoel' };
    dto.price = '49.99';

    const wrapper = Object.assign(new PaginatedDto(), {
      data: [dto],
      meta: { totalItems: 1 },
    });

    const result = transformer.transform(wrapper, 'localized', 'nl') as any;

    expect(result.data[0].name).toBe('Stoel');
    expect(result.meta).toEqual({ totalItems: 1 });
    // The entity-shaped source object is untouched.
    expect(dto.name).toEqual({ en: 'Chair', nl: 'Stoel' });
  });
});
