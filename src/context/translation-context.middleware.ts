import { Inject, Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { TRANSLATABLE_MODULE_OPTIONS } from '../constants';
import { LocalePolicy } from '../locale/locale-policy';
import type { TranslatableModuleOptions } from '../types';
import { TranslationContextService } from './translation-context.service';

@Injectable()
export class TranslationContextMiddleware implements NestMiddleware {
  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly options: TranslatableModuleOptions,
    @Inject(TranslationContextService)
    private readonly context: TranslationContextService,
    @Inject(LocalePolicy)
    private readonly localePolicy: LocalePolicy,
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

    return this.localePolicy.normalize(candidate);
  }
}
