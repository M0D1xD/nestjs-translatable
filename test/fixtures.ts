import { TranslatableColumn, type TranslationMap } from '../src';

export class BaseFixture {
  @TranslatableColumn({ column: { type: 'jsonb', nullable: true } })
  name!: TranslationMap;
}

export class ProductFixture extends BaseFixture {
  @TranslatableColumn({
    column: { type: 'jsonb', nullable: true },
    translation: { fallbackLocale: 'fr' },
  })
  details!: TranslationMap;

  price = 10;
}

export class LegacyFixture {
  @TranslatableColumn({ column: { type: 'jsonb', nullable: false } })
  name!: TranslationMap;

  @TranslatableColumn({
    column: { type: 'jsonb', nullable: true },
    translation: { sourceLocale: 'de' },
  })
  description!: TranslationMap;
}
