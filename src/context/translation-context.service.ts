import { Inject, Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { TRANSLATABLE_MODULE_OPTIONS } from '../constants';
import type {
  TranslatableModuleOptions,
  TranslationRequestContext,
  TranslationResponseMode,
} from '../types';

let lastConfiguredDefaultLocale: string | undefined;

/**
 * Fallback for code paths that need a default locale before any
 * TranslationContextService instance is reachable (e.g. a request that
 * never passed through TranslationContextMiddleware). Reflects the
 * defaultLocale of the most recently bootstrapped TranslatableModule.
 */
export function getConfiguredDefaultLocale(): string {
  return lastConfiguredDefaultLocale ?? 'en';
}

@Injectable()
export class TranslationContextService {
  private readonly storage = new AsyncLocalStorage<TranslationRequestContext>();

  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly options: TranslatableModuleOptions,
  ) {
    lastConfiguredDefaultLocale = options.defaultLocale;
  }

  run<T>(context: TranslationRequestContext, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  get locale(): string {
    return this.storage.getStore()?.locale ?? this.options.defaultLocale;
  }

  get fallbackLocale(): string {
    return (
      this.storage.getStore()?.fallbackLocale ??
      this.options.fallbackLocale ??
      this.options.defaultLocale
    );
  }

  get responseMode(): TranslationResponseMode {
    return (
      this.storage.getStore()?.responseMode ??
      this.options.responseMode ??
      'localized'
    );
  }
}
