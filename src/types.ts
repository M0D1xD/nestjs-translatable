import type { Type } from '@nestjs/common';
import type { ColumnOptions } from 'typeorm';

export type TranslationMap<T = string> = Record<string, T | null | undefined>;

export type TranslationFallbackStrategy =
  'default-locale' | 'first-available' | 'null' | 'throw';

export type TranslationResponseMode = 'localized' | 'raw' | 'both';

export interface TranslationBehaviorOptions {
  fallbackLocale?: string;
  fallbackStrategy?: TranslationFallbackStrategy;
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
