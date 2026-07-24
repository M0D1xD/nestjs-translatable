import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { DataSource, EntityMetadata } from 'typeorm';
import { getTranslatableColumns } from '../metadata/translation-metadata.storage';
import type {
  TranslatableColumnMetadata,
  TranslatableMigrationColumnPlan,
  TranslatableMigrationOptions,
  TranslatableMigrationPlan,
} from '../types';
import type { MigrationDialectAdapter } from './migration-dialect.adapter';
import { MysqlMigrationDialectAdapter } from './mysql-migration.adapter';
import { PostgresMigrationDialectAdapter } from './postgres-migration.adapter';
import { renderMigrationFile } from './migration-template';

const adapters: MigrationDialectAdapter[] = [
  new PostgresMigrationDialectAdapter(),
  new MysqlMigrationDialectAdapter(),
];

/**
 * Diffs entities decorated with `@TranslatableColumn()` against the real
 * database schema and computes the migration needed to bring the two in
 * sync without losing data. Read-only: performs no writes to the database
 * or the filesystem.
 */
export async function planTranslatableMigrations(
  options: TranslatableMigrationOptions,
): Promise<TranslatableMigrationPlan> {
  const { dataSource } = options;
  const adapter = getAdapter(normalizeDriverType(dataSource.options.type));

  const initializedByUs = !dataSource.isInitialized;
  if (initializedByUs) await dataSource.initialize();

  const queryRunner = dataSource.createQueryRunner();
  await queryRunner.connect();

  try {
    const entityMetadatas = resolveEntityMetadatas(
      dataSource,
      options.entities,
    );
    const columns: TranslatableMigrationColumnPlan[] = [];
    const upStatements: string[] = [];
    const downStatements: string[] = [];

    for (const entityMetadata of sortByTableName(entityMetadatas)) {
      if (typeof entityMetadata.target === 'string') continue;

      const translatableColumns = sortByPropertyKey(
        getTranslatableColumns(entityMetadata.target),
      );
      if (translatableColumns.length === 0) continue;

      const table = await queryRunner.getTable(entityMetadata.tableName);
      if (!table) {
        for (const columnMeta of translatableColumns) {
          columns.push({
            table: entityMetadata.tableName,
            column: String(columnMeta.propertyKey),
            action: 'skip',
            reason: 'table does not exist yet',
          });
        }
        continue;
      }

      const qualifiedTable = dataSource.driver.escape(entityMetadata.tableName);

      for (const columnMeta of translatableColumns) {
        const propertyName = String(columnMeta.propertyKey);
        const entityColumn =
          entityMetadata.findColumnWithPropertyName(propertyName);
        if (!entityColumn) continue;

        const dbColumnName = entityColumn.databaseName;
        const columnRef = dataSource.driver.escape(dbColumnName);
        const declaredType = dataSource.driver.normalizeType(entityColumn);
        const existingColumn = table.findColumnByName(dbColumnName);

        if (!existingColumn) {
          // Adding a NOT NULL column outright fails on Postgres/MySQL when the
          // table already has rows, unless a DEFAULT lets existing rows be
          // backfilled automatically. So the column is always added nullable
          // first, and NOT NULL is only enforced afterwards when a default
          // guarantees every row already has a value.
          const defaultExpr = dataSource.driver.normalizeDefault(entityColumn);
          const defaultClause =
            defaultExpr !== undefined ? ` DEFAULT ${defaultExpr}` : '';
          const canEnforceNotNull =
            !entityColumn.isNullable && defaultExpr !== undefined;

          upStatements.push(
            `ALTER TABLE ${qualifiedTable} ADD ${columnRef} ${declaredType}${defaultClause}`,
          );
          if (canEnforceNotNull) {
            upStatements.push(
              adapter.setNotNullExpression(
                qualifiedTable,
                columnRef,
                declaredType,
              ),
            );
          }
          downStatements.push(
            `ALTER TABLE ${qualifiedTable} DROP COLUMN ${columnRef}`,
          );
          columns.push({
            table: entityMetadata.tableName,
            column: dbColumnName,
            action: 'create',
            ...(!entityColumn.isNullable && !canEnforceNotNull
              ? {
                  reason:
                    'added as nullable: declaring NOT NULL without a column default cannot be enforced safely on a table that may already have rows',
                }
              : {}),
          });
          continue;
        }

        if (existingColumn.type.toLowerCase() === declaredType.toLowerCase()) {
          columns.push({
            table: entityMetadata.tableName,
            column: dbColumnName,
            action: 'skip',
            reason: 'already the declared JSON type',
          });
          continue;
        }

        const sourceLocale = columnMeta.sourceLocale ?? options.defaultLocale;
        const tmpColumnRef = dataSource.driver.escape(
          `${dbColumnName}__translatable_tmp`,
        );
        const originalFullType =
          dataSource.driver.createFullType(existingColumn);

        // The temp column is always added nullable, backfilled, then (if the
        // declared/original column is NOT NULL) locked down afterwards -- an
        // ALTER ... ADD COLUMN ... NOT NULL fails outright on a non-empty
        // table without a default.
        upStatements.push(
          `ALTER TABLE ${qualifiedTable} ADD ${tmpColumnRef} ${declaredType}`,
          `UPDATE ${qualifiedTable} SET ${tmpColumnRef} = ${adapter.buildJsonExpression(columnRef, sourceLocale)}`,
        );
        if (!entityColumn.isNullable) {
          upStatements.push(
            adapter.setNotNullExpression(
              qualifiedTable,
              tmpColumnRef,
              declaredType,
            ),
          );
        }
        upStatements.push(
          `ALTER TABLE ${qualifiedTable} DROP COLUMN ${columnRef}`,
          `ALTER TABLE ${qualifiedTable} RENAME COLUMN ${tmpColumnRef} TO ${columnRef}`,
        );

        downStatements.push(
          `ALTER TABLE ${qualifiedTable} ADD ${tmpColumnRef} ${originalFullType}`,
          `UPDATE ${qualifiedTable} SET ${tmpColumnRef} = ${adapter.extractJsonExpression(columnRef, sourceLocale)}`,
        );
        if (!existingColumn.isNullable) {
          downStatements.push(
            adapter.setNotNullExpression(
              qualifiedTable,
              tmpColumnRef,
              originalFullType,
            ),
          );
        }
        downStatements.push(
          `ALTER TABLE ${qualifiedTable} DROP COLUMN ${columnRef}`,
          `ALTER TABLE ${qualifiedTable} RENAME COLUMN ${tmpColumnRef} TO ${columnRef}`,
        );
        columns.push({
          table: entityMetadata.tableName,
          column: dbColumnName,
          action: 'convert',
          sourceLocale,
        });
      }
    }

    const timestamp = Date.now();
    const baseName = options.name ?? 'TranslatableColumns';

    return {
      className: `${baseName}${timestamp}`,
      fileName: `${timestamp}-${baseName}.ts`,
      upStatements,
      downStatements,
      columns,
      written: false,
    };
  } finally {
    await queryRunner.release();
    if (initializedByUs) await dataSource.destroy();
  }
}

/**
 * Plans the migration (see {@link planTranslatableMigrations}) and, unless
 * `dryRun` is set or there is nothing to migrate, writes it to a TypeORM
 * migration file under `outputDir`.
 */
export async function generateTranslatableMigrations(
  options: TranslatableMigrationOptions,
): Promise<TranslatableMigrationPlan> {
  const plan = await planTranslatableMigrations(options);
  if (options.dryRun || plan.upStatements.length === 0) return plan;

  const driverType = normalizeDriverType(options.dataSource.options.type);
  const outputDir = options.outputDir ?? './migrations';
  const filePath = path.join(outputDir, plan.fileName);
  const contents = renderMigrationFile(
    plan.className,
    plan.upStatements,
    plan.downStatements,
    driverType,
  );

  await fs.mkdir(outputDir, { recursive: true });
  await fs.writeFile(filePath, contents, 'utf8');

  return { ...plan, filePath, written: true };
}

function resolveEntityMetadatas(
  dataSource: DataSource,
  entities: TranslatableMigrationOptions['entities'],
): EntityMetadata[] {
  if (!entities) return dataSource.entityMetadatas;
  const targets = new Set<unknown>(entities);
  return dataSource.entityMetadatas.filter(metadata =>
    targets.has(metadata.target),
  );
}

function sortByTableName(entityMetadatas: EntityMetadata[]): EntityMetadata[] {
  return [...entityMetadatas].sort((a, b) =>
    a.tableName.localeCompare(b.tableName),
  );
}

function sortByPropertyKey(
  columns: TranslatableColumnMetadata[],
): TranslatableColumnMetadata[] {
  return [...columns].sort((a, b) =>
    String(a.propertyKey).localeCompare(String(b.propertyKey)),
  );
}

function normalizeDriverType(type: string): string {
  return type === 'mariadb' ? 'mysql' : type;
}

function getAdapter(driver: string): MigrationDialectAdapter {
  const adapter = adapters.find(candidate => candidate.driver === driver);
  if (!adapter) {
    throw new Error(
      `Translatable migration generation is not supported for driver "${driver}".`,
    );
  }
  return adapter;
}
