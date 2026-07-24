import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { LocalePolicy, TranslationContextService } from '../src';
import { TranslationContextMiddleware } from '../src/context/translation-context.middleware';

const options = {
  defaultLocale: 'en',
  supportedLocales: ['en', 'nl'],
  strictLocales: false,
} as const;

describe('TranslationContextMiddleware', () => {
  it('falls back to defaultLocale when only a wildcard Accept-Language is present', () => {
    const context = new TranslationContextService(options as any);
    const middleware = new TranslationContextMiddleware(
      options as any,
      context,
      new LocalePolicy(options as any),
    );
    const request = {
      query: {},
      headers: {},
      acceptsLanguages: () => ['*'],
    } as any;

    let resolvedLocale: string | undefined;
    middleware.use(request, {} as any, () => {
      resolvedLocale = context.locale;
    });

    expect(resolvedLocale).toBe('en');
  });
});
