#!/usr/bin/env node
import * as path from 'node:path';
import { DataSource } from 'typeorm';
import { CliUsageError, parseCliArgs } from './cli-args';
import { generateTranslatableMigrations } from './translatable-migration.generator';

const USAGE = `
Usage: nestjs-translatable migration:generate --data-source <path> --locales <csv> --default-locale <locale> [options]

Options:
  -d, --data-source <path>     Path to a compiled module exporting a TypeORM DataSource (required)
  -l, --locales <csv>          Comma-separated list of supported locales (required)
      --default-locale <code>  Default locale used to backfill existing scalar values (required)
  -o, --output <dir>           Output directory for the migration file (default: ./migrations)
  -n, --name <name>            Base name for the migration class/file (default: TranslatableColumns)
      --dry-run                Compute the plan without writing a file
`;

async function main(): Promise<void> {
  const args = parseCliArgs(process.argv.slice(2));
  const dataSource = loadDataSource(args.dataSourcePath);

  const plan = await generateTranslatableMigrations({
    dataSource,
    supportedLocales: args.supportedLocales,
    defaultLocale: args.defaultLocale,
    outputDir: args.outputDir,
    name: args.name,
    dryRun: args.dryRun,
  });

  for (const column of plan.columns) {
    const detail = column.reason
      ? ` (${column.reason})`
      : column.sourceLocale
        ? ` (source locale: ${column.sourceLocale})`
        : '';
    console.log(
      `  ${column.action.padEnd(7)} ${column.table}.${column.column}${detail}`,
    );
  }

  if (plan.upStatements.length === 0) {
    console.log('Nothing to migrate.');
    return;
  }

  console.log(
    plan.written
      ? `Migration written to ${plan.filePath}`
      : `Dry run: would write ${plan.fileName}`,
  );
}

function loadDataSource(modulePath: string): DataSource {
  const resolved = path.resolve(process.cwd(), modulePath);
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- dynamically loading the user's own compiled data-source module
  const loaded = require(resolved) as Record<string, unknown>;
  const candidate =
    loaded.default ??
    loaded.dataSource ??
    Object.values(loaded).find(value => value instanceof DataSource);

  if (!(candidate instanceof DataSource)) {
    throw new Error(
      `Could not find a DataSource export in "${modulePath}". Export it as ` +
        '`export default dataSource` or `export const dataSource = ...`.',
    );
  }
  return candidate;
}

main().catch((error: unknown) => {
  if (error instanceof CliUsageError) {
    console.error(error.message);
    console.error(USAGE);
  } else {
    console.error(error instanceof Error ? error.message : error);
  }
  process.exitCode = 1;
});
