import { describe, expect, it } from 'vitest';
import { renderMigrationFile } from '../src';

describe('renderMigrationFile', () => {
  it('renders a MigrationInterface class with up/down statements', () => {
    const contents = renderMigrationFile(
      'TranslatableColumns1700000000000',
      ['ALTER TABLE "products" ADD "name" jsonb'],
      ['ALTER TABLE "products" DROP COLUMN "name"'],
      'postgres',
    );

    expect(contents).toContain(
      "import { MigrationInterface, QueryRunner } from 'typeorm';",
    );
    expect(contents).toContain(
      'export class TranslatableColumns1700000000000 implements MigrationInterface',
    );
    expect(contents).toContain("name = 'TranslatableColumns1700000000000';");
    expect(contents).toContain(
      'public async up(queryRunner: QueryRunner): Promise<void> {',
    );
    expect(contents).toContain(
      'await queryRunner.query(`ALTER TABLE "products" ADD "name" jsonb`);',
    );
    expect(contents).toContain(
      'public async down(queryRunner: QueryRunner): Promise<void> {',
    );
    expect(contents).toContain(
      'await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "name"`);',
    );
    expect(contents).not.toContain('not transactional');
  });

  it('adds a non-transactional DDL warning for MySQL', () => {
    const contents = renderMigrationFile(
      'TranslatableColumns1700000000000',
      [],
      [],
      'mysql',
    );
    expect(contents).toContain('MySQL DDL statements are not transactional');
  });

  it('escapes backticks and template interpolation markers in embedded SQL', () => {
    const contents = renderMigrationFile(
      'TranslatableColumns1700000000000',
      ['UPDATE "t" SET "c" = \'a`b${c}\''],
      [],
    );
    expect(contents).toContain("'a\\`b\\${c}'");
  });
});
