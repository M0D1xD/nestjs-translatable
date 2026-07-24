import type { FactoryProvider } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import 'reflect-metadata';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { TranslatableModule, type TranslationInterceptor } from '../src';
import { ProductFixture } from './fixtures';

const options = {
  defaultLocale: 'en',
  fallbackLocale: 'en',
  supportedLocales: ['en', 'nl', 'fr'],
  responseMode: 'localized',
} as const;

type InterceptorFactory = (
  resolvedOptions: typeof options & { registerInterceptor?: boolean },
  interceptor: TranslationInterceptor,
) => TranslationInterceptor;

function getInterceptorFactory(): InterceptorFactory {
  const dynamicModule = TranslatableModule.forRoot(options as any);
  const provider = dynamicModule.providers?.find(
    (candidate): candidate is FactoryProvider =>
      typeof candidate === 'object' &&
      candidate !== null &&
      'provide' in candidate &&
      candidate.provide === APP_INTERCEPTOR,
  );
  if (!provider) throw new Error('APP_INTERCEPTOR provider not found');
  return provider.useFactory as InterceptorFactory;
}

describe('TranslatableModule interceptor registration', () => {
  it('resolves the real TranslationInterceptor by default', () => {
    const factory = getInterceptorFactory();
    const interceptor = {
      intercept: () => 'real',
    } as unknown as TranslationInterceptor;

    expect(factory(options, interceptor)).toBe(interceptor);
  });

  it('resolves a pass-through no-op when registerInterceptor is false', () => {
    const factory = getInterceptorFactory();
    const interceptor = {
      intercept: () => 'real',
    } as unknown as TranslationInterceptor;
    const resolved = factory(
      { ...options, registerInterceptor: false },
      interceptor,
    );

    expect(resolved).not.toBe(interceptor);

    const product = new ProductFixture();
    product.name = { en: 'Chair', fr: 'Chaise' };
    const callHandler = { handle: () => of(product) } as any;

    let output: unknown;
    resolved
      .intercept({} as any, callHandler)
      .subscribe(value => (output = value));

    expect(output).toBe(product);
    expect((output as ProductFixture).name).toEqual({
      en: 'Chair',
      fr: 'Chaise',
    });
  });
});
