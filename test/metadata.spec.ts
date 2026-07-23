import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { getTranslatableColumns, isTranslatableEntity } from '../src';
import { ProductFixture } from './fixtures';

describe('translation metadata', () => {
  it('collects own and inherited translatable columns', () => {
    const fields = getTranslatableColumns(ProductFixture);
    expect(fields.map(field => field.propertyKey)).toEqual(['details', 'name']);
    expect(isTranslatableEntity(ProductFixture)).toBe(true);
  });
});
