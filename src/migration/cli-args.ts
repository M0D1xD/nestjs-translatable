import { parseArgs } from 'node:util';

export class CliUsageError extends Error {}

export interface ParsedCliArgs {
  command: string;
  dataSourcePath: string;
  supportedLocales: string[];
  defaultLocale: string;
  outputDir: string;
  name: string;
  dryRun: boolean;
}

export function parseCliArgs(argv: string[]): ParsedCliArgs {
  const [command, ...rest] = argv;
  if (command !== 'migration:generate') {
    throw new CliUsageError(
      `Unknown command "${command ?? ''}". Expected "migration:generate".`,
    );
  }

  const { values } = parseArgs({
    args: rest,
    options: {
      'data-source': { type: 'string', short: 'd' },
      locales: { type: 'string', short: 'l' },
      'default-locale': { type: 'string' },
      output: { type: 'string', short: 'o', default: './migrations' },
      name: { type: 'string', short: 'n', default: 'TranslatableColumns' },
      'dry-run': { type: 'boolean', default: false },
    },
  });

  if (!values['data-source'])
    throw new CliUsageError('--data-source is required.');
  if (!values.locales) throw new CliUsageError('--locales is required.');
  if (!values['default-locale'])
    throw new CliUsageError('--default-locale is required.');

  return {
    command,
    dataSourcePath: values['data-source'],
    supportedLocales: values.locales
      .split(',')
      .map(locale => locale.trim())
      .filter(Boolean),
    defaultLocale: values['default-locale'],
    outputDir: values.output,
    name: values.name,
    dryRun: Boolean(values['dry-run']),
  };
}
