import { Column } from 'typeorm';
import { registerTranslatableColumn } from '../metadata/translation-metadata.storage';
import type {
  TranslatableColumnOptions,
  TranslatableStorageType,
} from '../types';

export function TranslatableColumn(
  type: TranslatableStorageType,
): PropertyDecorator;
export function TranslatableColumn(
  options?: TranslatableColumnOptions,
): PropertyDecorator;
export function TranslatableColumn(
  input: TranslatableStorageType | TranslatableColumnOptions = {},
): PropertyDecorator {
  const options: TranslatableColumnOptions =
    typeof input === 'string' ? { column: { type: input } } : input;

  return (target, propertyKey) => {
    const columnDecorator = options.column ? Column(options.column) : Column();
    columnDecorator(target, propertyKey);
    registerTranslatableColumn(target.constructor, {
      propertyKey,
      ...options.translation,
    });
  };
}
