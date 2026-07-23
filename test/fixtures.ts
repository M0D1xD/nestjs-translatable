import { TranslatableColumn } from '../src';

export class BaseFixture {
  @TranslatableColumn({ column: { type: 'jsonb', nullable: true } })
  name!: Record<string, string>;
}

export class ProductFixture extends BaseFixture {
  @TranslatableColumn({
    column: { type: 'jsonb', nullable: true },
    translation: { fallbackLocale: 'fr' },
  })
  details!: Record<string, string>;

  price = 10;
}
