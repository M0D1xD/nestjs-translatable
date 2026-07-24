import { describe, expect, it } from 'vitest';
import { CliUsageError, parseCliArgs } from '../src';

describe('parseCliArgs', () => {
  it('parses required and optional flags', () => {
    const args = parseCliArgs([
      'migration:generate',
      '--data-source',
      './data-source.js',
      '--locales',
      'en, nl , fr',
      '--default-locale',
      'en',
      '--output',
      './out',
      '--name',
      'Custom',
      '--dry-run',
    ]);

    expect(args).toEqual({
      command: 'migration:generate',
      dataSourcePath: './data-source.js',
      supportedLocales: ['en', 'nl', 'fr'],
      defaultLocale: 'en',
      outputDir: './out',
      name: 'Custom',
      dryRun: true,
    });
  });

  it('applies defaults for output, name, and dry-run', () => {
    const args = parseCliArgs([
      'migration:generate',
      '-d',
      './data-source.js',
      '-l',
      'en',
      '--default-locale',
      'en',
    ]);

    expect(args.outputDir).toBe('./migrations');
    expect(args.name).toBe('TranslatableColumns');
    expect(args.dryRun).toBe(false);
  });

  it('rejects an unknown command', () => {
    expect(() => parseCliArgs(['migration:run'])).toThrow(CliUsageError);
  });

  it('requires --data-source', () => {
    expect(() =>
      parseCliArgs([
        'migration:generate',
        '--locales',
        'en',
        '--default-locale',
        'en',
      ]),
    ).toThrow(/--data-source is required/);
  });

  it('requires --locales', () => {
    expect(() =>
      parseCliArgs([
        'migration:generate',
        '--data-source',
        './data-source.js',
        '--default-locale',
        'en',
      ]),
    ).toThrow(/--locales is required/);
  });

  it('requires --default-locale', () => {
    expect(() =>
      parseCliArgs([
        'migration:generate',
        '--data-source',
        './data-source.js',
        '--locales',
        'en',
      ]),
    ).toThrow(/--default-locale is required/);
  });
});
