import 'reflect-metadata';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import {
  LocalePolicy,
  TranslationContextService,
  TranslationInterceptor,
  TranslationResponseTransformer,
  TranslationService,
} from '../src';
import { ProductFixture } from './fixtures';

const options = {
  defaultLocale: 'en',
  fallbackLocale: 'en',
  supportedLocales: ['en', 'nl', 'fr'],
  responseMode: 'localized',
} as const;

describe('TranslationInterceptor', () => {
  it('honors a per-route locale override from @TranslationResponse()', () => {
    const context = new TranslationContextService(options as any);
    const service = new TranslationService(
      options as any,
      context,
      new LocalePolicy(options as any),
    );
    const transformer = new TranslationResponseTransformer(
      options as any,
      context,
      service,
    );
    const reflector = { getAllAndOverride: () => ({ locale: 'fr' }) } as any;
    const interceptor = new TranslationInterceptor(
      reflector,
      transformer,
      context,
    );

    const product = new ProductFixture();
    product.name = { en: 'Chair', fr: 'Chaise' };
    product.details = { en: 'Details' };

    const executionContext = {
      getHandler: () => undefined,
      getClass: () => undefined,
    } as any;
    const callHandler = { handle: () => of(product) } as any;

    let result: any;
    interceptor
      .intercept(executionContext, callHandler)
      .subscribe(value => (result = value));

    expect(result.name).toBe('Chaise');
  });
});
