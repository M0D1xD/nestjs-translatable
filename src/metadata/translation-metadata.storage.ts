import type { TranslatableColumnMetadata } from '../types';

const storage = new WeakMap<
  object,
  Map<string | symbol, TranslatableColumnMetadata>
>();

export function registerTranslatableColumn(
  target: object,
  metadata: TranslatableColumnMetadata,
): void {
  const fields =
    storage.get(target) ??
    new Map<string | symbol, TranslatableColumnMetadata>();
  fields.set(metadata.propertyKey, metadata);
  storage.set(target, fields);
}

export function getTranslatableColumns(
  target: object,
): TranslatableColumnMetadata[] {
  const merged = new Map<string | symbol, TranslatableColumnMetadata>();
  let current: object | null = target;

  while (current && current !== Function.prototype) {
    const fields = storage.get(current);
    fields?.forEach((value, key) => {
      if (!merged.has(key)) merged.set(key, value);
    });
    current = Object.getPrototypeOf(current) as object | null;
  }

  return [...merged.values()];
}

export function isTranslatableEntity(target: object): boolean {
  return getTranslatableColumns(target).length > 0;
}
