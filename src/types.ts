import type { Type } from '@nestjs/common';
import type { ColumnOptions, DataSource } from 'typeorm';

export type TranslationMap<T = string> = Record<string, T | null | undefined>;

export type TranslationFallbackStrategy =
  'default-locale' | 'first-available' | 'null' | 'throw';

export type TranslationResponseMode = 'localized' | 'raw' | 'both';

export interface TranslationBehaviorOptions {
  fallbackLocale?: string;
  fallbackStrategy?: TranslationFallbackStrategy;
  /**
   * Locale that a pre-existing, not-yet-translatable scalar column's value
   * should be backfilled under when the migration generator converts it to
   * JSON. Defaults to the module's `defaultLocale` when omitted.
   */
  sourceLocale?: string;
}

export interface TranslatableColumnOptions {
  column?: ColumnOptions;
  translation?: TranslationBehaviorOptions;
}

export type TranslatableStorageType = 'jsonb' | 'json' | 'simple-json';

export interface TranslatableColumnMetadata extends TranslationBehaviorOptions {
  propertyKey: string | symbol;
}

export interface TranslationRequestContext {
  locale: string;
  fallbackLocale: string;
  responseMode: TranslationResponseMode;
}

export interface TranslationRouteOptions {
  skip?: boolean;
  locale?: string;
  mode?: TranslationResponseMode;
}

export interface LocaleResolverContext {
  query?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
}

export interface LocaleResolver {
  resolve(context: LocaleResolverContext): string | undefined;
}

export interface TranslatableModuleOptions {
  defaultLocale: string;
  fallbackLocale?: string;
  supportedLocales: string[];
  responseMode?: TranslationResponseMode;
  fallbackStrategy?: TranslationFallbackStrategy;
  queryParameter?: string;
  headerName?: string;
  strictLocales?: boolean;
  mutateResponses?: boolean;
  localeResolvers?: LocaleResolver[];
  /**
   * Whether to automatically register `TranslationInterceptor` as a global
   * `APP_INTERCEPTOR`. Defaults to true. Set to false to attach it yourself
   * (e.g. `app.useGlobalInterceptors(app.get(TranslationInterceptor))` in
   * `main.ts`) instead of having it wired up implicitly by this module.
   */
  registerInterceptor?: boolean;
}

export interface TranslatableModuleAsyncOptions {
  imports?: any[];
  inject?: Array<string | symbol | Type<unknown>>;
  useFactory: (
    ...args: unknown[]
  ) => Promise<TranslatableModuleOptions> | TranslatableModuleOptions;
}

export interface LocalizedExpressionOptions {
  alias: string;
  property: string;
  locale?: string;
  fallbackLocale?: string;
}

/** Input to dialect adapters after LocalePolicy expands locale fallbacks. */
export interface LocalizedExpressionInput {
  alias: string;
  property: string;
  locales: string[];
}

export interface TranslatableMigrationOptions {
  dataSource: DataSource;
  supportedLocales: string[];
  defaultLocale: string;
  /** Restrict generation to these entity classes. Defaults to every entity registered on the DataSource. */
  entities?: Type<unknown>[];
  /** Directory the migration file is written to. Defaults to './migrations'. */
  outputDir?: string;
  /** Base name used to build the migration class/file name. Defaults to 'TranslatableColumns'. */
  name?: string;
  /** Compute the plan without writing a migration file. Defaults to false. */
  dryRun?: boolean;
}

export type TranslatableMigrationAction = 'create' | 'convert' | 'skip';

export interface TranslatableMigrationColumnPlan {
  table: string;
  column: string;
  action: TranslatableMigrationAction;
  sourceLocale?: string;
  reason?: string;
}

export interface TranslatableMigrationPlan {
  className: string;
  fileName: string;
  filePath?: string;
  upStatements: string[];
  downStatements: string[];
  columns: TranslatableMigrationColumnPlan[];
  written: boolean;
}
