import { Inject, Injectable } from '@nestjs/common';
import { TRANSLATABLE_MODULE_OPTIONS } from '../constants';
import { TranslationContextService } from '../context/translation-context.service';
import { getTranslatableColumns } from '../metadata/translation-metadata.storage';
import { TranslationService } from '../services/translation.service';
import type {
  TranslatableModuleOptions,
  TranslationResponseMode,
} from '../types';

@Injectable()
export class TranslationResponseTransformer {
  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly options: TranslatableModuleOptions,
    @Inject(TranslationContextService)
    private readonly context: TranslationContextService,
    @Inject(TranslationService)
    private readonly translations: TranslationService,
  ) {}

  transform<T>(
    value: T,
    mode = this.context.responseMode,
    locale = this.context.locale,
  ): T {
    return this.visit(value, mode, locale, new WeakMap()) as T;
  }

  private visit(
    value: unknown,
    mode: TranslationResponseMode,
    locale: string,
    seen: WeakMap<object, unknown>,
  ): unknown {
    if (value == null || typeof value !== 'object') return value;
    if (
      value instanceof Date ||
      Buffer.isBuffer(value) ||
      value instanceof Promise
    ) {
      return value;
    }
    if (seen.has(value)) return seen.get(value);

    if (Array.isArray(value)) {
      const output: unknown[] = [];
      seen.set(value, output);
      value.forEach(item => output.push(this.visit(item, mode, locale, seen)));
      return output;
    }

    const source = value as Record<string, unknown>;
    const output = this.options.mutateResponses ? source : {};
    seen.set(value, output);

    const columns = getTranslatableColumns(value.constructor);
    const columnKeys = new Set(
      columns.map(column => String(column.propertyKey)),
    );

    for (const [key, item] of Object.entries(source)) {
      if (columnKeys.has(key)) continue;
      output[key] = this.visit(item, mode, locale, seen);
    }

    for (const column of columns) {
      const key = String(column.propertyKey);
      const raw = source[key];
      if (mode === 'raw') {
        output[key] = this.visit(raw, mode, locale, seen);
        continue;
      }
      const localized = this.translations.resolve(
        raw,
        locale,
        column.fallbackLocale ?? this.context.fallbackLocale,
        column.fallbackStrategy ?? this.options.fallbackStrategy,
      );
      if (mode === 'both') {
        output[`${key}Translations`] = this.visit(raw, mode, locale, seen);
      }
      output[key] = localized;
    }

    return output;
  }
}
