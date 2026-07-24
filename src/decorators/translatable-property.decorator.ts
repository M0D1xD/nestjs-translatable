import { registerTranslatableColumn } from '../metadata/translation-metadata.storage';
import type { TranslationBehaviorOptions } from '../types';

/**
 * Marks a property as translatable without composing TypeORM's `@Column()`.
 *
 * `@TranslatableColumn()` is for entity classes backed by a real database
 * column. Use `@TranslatableProperty()` on plain DTO/response classes —
 * e.g. a `nestjs-paginate` Swagger response type, or anything produced by
 * `class-transformer`'s `plainToInstance()` — that carry a `TranslationMap`
 * value but aren't the original entity, so `TranslationResponseTransformer`
 * still recognizes and localizes them even though the entity's own
 * `@TranslatableColumn()` metadata doesn't apply to that class.
 */
export function TranslatableProperty(
  options: TranslationBehaviorOptions = {},
): PropertyDecorator {
  return (target, propertyKey) => {
    registerTranslatableColumn(target.constructor, {
      propertyKey,
      ...options,
    });
  };
}
