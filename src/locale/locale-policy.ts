import { Inject, Injectable } from '@nestjs/common';
import { TRANSLATABLE_MODULE_OPTIONS } from '../constants';
import type {
  TranslatableModuleOptions,
  TranslationFallbackStrategy,
  TranslationMap,
} from '../types';

@Injectable()
export class LocalePolicy {
  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly options: TranslatableModuleOptions,
  ) {}

  /** Request candidate → canonical locale stored on the request context. */
  normalize(candidate?: string): string {
    if (!candidate) return this.options.defaultLocale;

    const exact = this.options.supportedLocales.find(
      locale => locale.toLowerCase() === candidate.toLowerCase(),
    );
    if (exact) return exact;

    const base = candidate.split('-')[0];
    const baseMatch = this.options.supportedLocales.find(
      locale => locale.toLowerCase() === base?.toLowerCase(),
    );
    if (baseMatch) return baseMatch;

    return this.options.strictLocales === false
      ? candidate
      : this.options.defaultLocale;
  }

  /**
   * Ordered keys to try when reading a TranslationMap or building SQL COALESCE.
   * Deduped, order preserved. Does not apply fallbackStrategy.
   */
  resolutionCandidates(locale: string, fallbackLocale?: string): string[] {
    const baseLocale = locale.split('-')[0];
    const candidates = [
      locale,
      baseLocale !== locale ? baseLocale : undefined,
      fallbackLocale,
      this.options.defaultLocale,
    ].filter((item): item is string => Boolean(item));

    return [...new Set(candidates)];
  }

  /**
   * Walk a TranslationMap with resolutionCandidates, then apply strategy on miss.
   */
  resolveValue<T>(
    value: TranslationMap<T> | T | null | undefined,
    locale: string,
    fallbackLocale?: string,
    strategy: TranslationFallbackStrategy = this.options.fallbackStrategy ??
      'default-locale',
  ): T | null {
    if (value == null) return null;
    if (typeof value !== 'object' || Array.isArray(value)) return value;

    const translations = value as TranslationMap<T>;
    for (const candidate of this.resolutionCandidates(locale, fallbackLocale)) {
      const translated = translations[candidate];
      if (translated != null) return translated;
    }

    return this.handleMissing(translations, strategy, locale);
  }

  private handleMissing<T>(
    translations: TranslationMap<T>,
    strategy: TranslationFallbackStrategy,
    locale: string,
  ): T | null {
    if (strategy === 'first-available') {
      return Object.values(translations).find(item => item != null) ?? null;
    }
    if (strategy === 'throw') {
      throw new Error(`No translation is available for locale "${locale}".`);
    }
    return null;
  }
}
