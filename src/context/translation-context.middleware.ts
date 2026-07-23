import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { TRANSLATABLE_MODULE_OPTIONS } from '../constants';
import type { TranslatableModuleOptions } from '../types';
import { TranslationContextService } from './translation-context.service';

@Injectable()
export class TranslationContextMiddleware implements NestMiddleware {
  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly options: TranslatableModuleOptions,
    @Inject(TranslationContextService)
    private readonly context: TranslationContextService,
  ) {}

  use(request: Request, _response: Response, next: NextFunction): void {
    const locale = this.resolveLocale(request);
    Object.assign(request, { translationContext: this.context });
    this.context.run(
      {
        locale,
        fallbackLocale:
          this.options.fallbackLocale ?? this.options.defaultLocale,
        responseMode: this.options.responseMode ?? 'localized',
      },
      next,
    );
  }

  private resolveLocale(request: Request): string {
    const custom = this.options.localeResolvers
      ?.map(resolver =>
        resolver.resolve({
          query: request.query,
          headers: request.headers,
        }),
      )
      .find(Boolean);

    const queryName = this.options.queryParameter ?? 'lang';
    const headerName = (this.options.headerName ?? 'x-language').toLowerCase();
    const queryLocale =
      typeof request.query[queryName] === 'string'
        ? request.query[queryName]
        : undefined;
    const headerValue = request.headers[headerName];
    const headerLocale =
      typeof headerValue === 'string' ? headerValue : undefined;
    const accepted = request.acceptsLanguages()?.[0];
    const acceptedLocale = accepted && accepted !== '*' ? accepted : undefined;
    const candidate = custom ?? queryLocale ?? headerLocale ?? acceptedLocale;

    return this.normalize(candidate);
  }

  private normalize(candidate?: string): string {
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
}
