import 'reflect-metadata';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';
import {
  generateTranslatableMigrations,
  planTranslatableMigrations,
} from '../src';
import { LegacyFixture } from './fixtures';

interface FakeColumnMetadata {
  databaseName: string;
  isNullable: boolean;
  type: string;
}

function fakeEntityMetadata(
  target: object,
  tableName: string,
  columns: Record<string, FakeColumnMetadata>,
) {
  return {
    target,
    tableName,
    findColumnWithPropertyName: (name: string) => columns[name],
  };
}

function fakeTable(
  columns: Record<string, { type: string; isNullable: boolean }>,
) {
  return {
    findColumnByName: (name: string) =>
      columns[name] ? { name, ...columns[name] } : undefined,
  };
}

function fakeDataSource(options: {
  type: 'postgres' | 'mysql';
  entityMetadatas: unknown[];
  tables: Record<string, ReturnType<typeof fakeTable> | undefined>;
  defaultFor?: Record<string, string>;
}): DataSource {
  const quote = options.type === 'postgres' ? '"' : '`';
  return {
    isInitialized: true,
    options: { type: options.type },
    driver: {
      escape: (name: string) => `${quote}${name}${quote}`,
      normalizeType: (column: { type: string }) => column.type,
      normalizeDefault: (column: { databaseName: string }) =>
        options.defaultFor?.[column.databaseName],
      createFullType: (column: { type: string }) => column.type,
    },
    entityMetadatas: options.entityMetadatas,
    createQueryRunner: () => ({
      connect: () => Promise.resolve(),
      release: () => Promise.resolve(),
      getTable: (tableName: string) =>
        Promise.resolve(options.tables[tableName]),
    }),
  } as unknown as DataSource;
}

const columnDefs: Record<string, FakeColumnMetadata> = {
  name: { databaseName: 'name', isNullable: false, type: 'jsonb' },
  description: { databaseName: 'description', isNullable: true, type: 'jsonb' },
};

describe('planTranslatableMigrations', () => {
  it('plans a create when the column does not exist yet', async () => {
    const dataSource = fakeDataSource({
      type: 'postgres',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: { legacies: fakeTable({}) },
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    expect(plan.columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          table: 'legacies',
          column: 'name',
          action: 'create',
          reason: expect.stringContaining('NOT NULL'),
        }),
      ]),
    );
    // Added nullable (no default is available to satisfy NOT NULL on
    // existing rows), never with NOT NULL inline.
    expect(plan.upStatements).toEqual(
      expect.arrayContaining([expect.stringContaining('ADD "name" jsonb')]),
    );
    expect(plan.upStatements.some(s => s.includes('SET NOT NULL'))).toBe(false);
    expect(plan.downStatements).toEqual(
      expect.arrayContaining([expect.stringContaining('DROP COLUMN "name"')]),
    );
  });

  it('enforces NOT NULL after create when a column default is available', async () => {
    const dataSource = fakeDataSource({
      type: 'postgres',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: { legacies: fakeTable({}) },
      defaultFor: { name: "'{}'" },
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    const nameResult = plan.columns.find(c => c.column === 'name');
    expect(nameResult).toEqual({
      table: 'legacies',
      column: 'name',
      action: 'create',
    });
    expect(
      plan.upStatements.some(s =>
        s.includes('ADD "name" jsonb DEFAULT \'{}\''),
      ),
    ).toBe(true);
    expect(
      plan.upStatements.some(s =>
        s.includes('ALTER COLUMN "name" SET NOT NULL'),
      ),
    ).toBe(true);
  });

  it('skips a column already stored as the declared type', async () => {
    const dataSource = fakeDataSource({
      type: 'postgres',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: {
        legacies: fakeTable({
          name: { type: 'jsonb', isNullable: false },
          description: { type: 'jsonb', isNullable: true },
        }),
      },
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    expect(plan.columns).toEqual([
      {
        table: 'legacies',
        column: 'description',
        action: 'skip',
        reason: 'already the declared JSON type',
      },
      {
        table: 'legacies',
        column: 'name',
        action: 'skip',
        reason: 'already the declared JSON type',
      },
    ]);
    expect(plan.upStatements).toEqual([]);
  });

  it('converts an existing scalar column, backfilling under the default locale', async () => {
    const dataSource = fakeDataSource({
      type: 'postgres',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: {
        legacies: fakeTable({
          name: { type: 'character varying', isNullable: false },
        }),
      },
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    const nameResult = plan.columns.find(c => c.column === 'name');
    expect(nameResult).toEqual({
      table: 'legacies',
      column: 'name',
      action: 'convert',
      sourceLocale: 'en',
    });
    expect(
      plan.upStatements.some(s =>
        s.includes('jsonb_build_object(\'en\', "name")'),
      ),
    ).toBe(true);
    expect(plan.downStatements.some(s => s.includes('"name" ->> \'en\''))).toBe(
      true,
    );
  });

  it('honors a per-column sourceLocale override', async () => {
    const dataSource = fakeDataSource({
      type: 'postgres',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: {
        legacies: fakeTable({
          description: { type: 'text', isNullable: true },
        }),
      },
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    const descriptionResult = plan.columns.find(
      c => c.column === 'description',
    );
    expect(descriptionResult?.sourceLocale).toBe('de');
    expect(
      plan.upStatements.some(s =>
        s.includes('jsonb_build_object(\'de\', "description")'),
      ),
    ).toBe(true);
  });

  it('uses the MySQL dialect adapter', async () => {
    const dataSource = fakeDataSource({
      type: 'mysql',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: {
        legacies: fakeTable({ name: { type: 'varchar', isNullable: false } }),
      },
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    expect(
      plan.upStatements.some(s => s.includes("JSON_OBJECT('en', `name`)")),
    ).toBe(true);
    expect(
      plan.downStatements.some(s =>
        s.includes('JSON_UNQUOTE(JSON_EXTRACT(`name`'),
      ),
    ).toBe(true);
    // MySQL has no `ALTER COLUMN ... SET NOT NULL` syntax; NOT NULL must be
    // enforced via a full MODIFY COLUMN instead.
    expect(
      plan.upStatements.some(s =>
        s.includes('MODIFY COLUMN `name__translatable_tmp` jsonb NOT NULL'),
      ),
    ).toBe(true);
  });

  it('marks columns as skipped when the table does not exist yet', async () => {
    const dataSource = fakeDataSource({
      type: 'postgres',
      entityMetadatas: [
        fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
      ],
      tables: {},
    });

    const plan = await planTranslatableMigrations({
      dataSource,
      supportedLocales: ['en', 'de'],
      defaultLocale: 'en',
    });

    expect(plan.columns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          table: 'legacies',
          action: 'skip',
          reason: 'table does not exist yet',
        }),
      ]),
    );
    expect(plan.upStatements).toEqual([]);
  });
});

describe('generateTranslatableMigrations', () => {
  it('writes a migration file to disk when there is something to migrate', async () => {
    const outputDir = fs.mkdtempSync(
      path.join(os.tmpdir(), 'translatable-migrations-'),
    );
    try {
      const dataSource = fakeDataSource({
        type: 'postgres',
        entityMetadatas: [
          fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
        ],
        tables: { legacies: fakeTable({}) },
      });

      const plan = await generateTranslatableMigrations({
        dataSource,
        supportedLocales: ['en', 'de'],
        defaultLocale: 'en',
        outputDir,
      });

      expect(plan.written).toBe(true);
      expect(plan.filePath).toBeDefined();
      const contents = fs.readFileSync(plan.filePath!, 'utf8');
      expect(contents).toContain(`export class ${plan.className}`);
      expect(contents).toContain('MigrationInterface');
    } finally {
      fs.rmSync(outputDir, { recursive: true, force: true });
    }
  });

  it('does not write a file in dry-run mode', async () => {
    const outputDir = fs.mkdtempSync(
      path.join(os.tmpdir(), 'translatable-migrations-'),
    );
    try {
      const dataSource = fakeDataSource({
        type: 'postgres',
        entityMetadatas: [
          fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
        ],
        tables: { legacies: fakeTable({}) },
      });

      const plan = await generateTranslatableMigrations({
        dataSource,
        supportedLocales: ['en', 'de'],
        defaultLocale: 'en',
        outputDir,
        dryRun: true,
      });

      expect(plan.written).toBe(false);
      expect(fs.readdirSync(outputDir)).toEqual([]);
    } finally {
      fs.rmSync(outputDir, { recursive: true, force: true });
    }
  });

  it('does not write a file when there is nothing to migrate', async () => {
    const outputDir = fs.mkdtempSync(
      path.join(os.tmpdir(), 'translatable-migrations-'),
    );
    try {
      const dataSource = fakeDataSource({
        type: 'postgres',
        entityMetadatas: [
          fakeEntityMetadata(LegacyFixture, 'legacies', columnDefs),
        ],
        tables: {
          legacies: fakeTable({
            name: { type: 'jsonb', isNullable: false },
            description: { type: 'jsonb', isNullable: true },
          }),
        },
      });

      const plan = await generateTranslatableMigrations({
        dataSource,
        supportedLocales: ['en', 'de'],
        defaultLocale: 'en',
        outputDir,
      });

      expect(plan.written).toBe(false);
      expect(fs.existsSync(outputDir) ? fs.readdirSync(outputDir) : []).toEqual(
        [],
      );
    } finally {
      fs.rmSync(outputDir, { recursive: true, force: true });
    }
  });
});
