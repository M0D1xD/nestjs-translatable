import { Inject, Injectable } from '@nestjs/common';
import { TRANSLATABLE_MODULE_OPTIONS } from '../constants';
import { TranslationContextService } from '../context/translation-context.service';
import { LocalePolicy } from '../locale/locale-policy';
import { getTranslatableColumns } from '../metadata/translation-metadata.storage';
import type {
  TranslatableModuleOptions,
  TranslationFallbackStrategy,
  TranslationMap,
} from '../types';

@Injectable()
export class TranslationService {
  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly options: TranslatableModuleOptions,
    @Inject(TranslationContextService)
    private readonly context: TranslationContextService,
    @Inject(LocalePolicy)
    private readonly localePolicy: LocalePolicy,
  ) {}

  resolve<T>(
    value: TranslationMap<T> | T | null | undefined,
    locale = this.context.locale,
    fallbackLocale = this.context.fallbackLocale,
    strategy: TranslationFallbackStrategy = this.options.fallbackStrategy ??
      'default-locale',
  ): T | null {
    return this.localePolicy.resolveValue(
      value,
      locale,
      fallbackLocale,
      strategy,
    );
  }

  set<T extends object, V>(
    entity: T,
    property: keyof T,
    locale: string,
    value: V | null,
  ): T {
    this.assertSupportedLocale(locale);
    this.assertTranslatable(entity, property);
    const existing = this.assertTranslationMap(entity, property);
    const translations = existing ? { ...existing } : {};
    Object.assign(translations, { [locale]: value });
    entity[property] = translations as T[keyof T];
    return entity;
  }

  setMany<T extends object, V>(
    entity: T,
    property: keyof T,
    values: TranslationMap<V>,
  ): T {
    for (const [locale, value] of Object.entries(values)) {
      this.set(entity, property, locale, value as V | null);
    }
    return entity;
  }

  remove<T extends object>(entity: T, property: keyof T, locale: string): T {
    this.assertTranslatable(entity, property);
    const current = this.assertTranslationMap(entity, property);
    if (current) {
      const copy = { ...current };
      delete copy[locale];
      entity[property] = copy as T[keyof T];
    }
    return entity;
  }

  private assertSupportedLocale(locale: string): void {
    if (
      this.options.strictLocales !== false &&
      !this.options.supportedLocales.includes(locale)
    ) {
      throw new Error(`Unsupported locale "${locale}".`);
    }
    if (locale.includes('.') || locale.includes('$')) {
      throw new Error(
        `Locale "${locale}" contains unsafe database path characters.`,
      );
    }
  }

  private assertTranslatable<T extends object>(
    entity: T,
    property: keyof T,
  ): void {
    const fields = getTranslatableColumns(entity.constructor);
    if (!fields.some(field => field.propertyKey === property)) {
      throw new Error(`Property "${String(property)}" is not translatable.`);
    }
  }

  private assertTranslationMap<T extends object>(
    entity: T,
    property: keyof T,
  ): Record<string, unknown> | undefined {
    const existing = entity[property];
    if (existing == null) return undefined;
    if (typeof existing === 'object' && !Array.isArray(existing)) {
      return existing as Record<string, unknown>;
    }
    throw new Error(
      `Property "${String(property)}" no longer holds a translation map (found a ` +
        `${typeof existing}). This usually means the entity was already localized ` +
        '(for example by TranslationResponseTransformer with mutateResponses enabled) ' +
        'before being reused; re-fetch the entity before calling set/remove.',
    );
  }
}
