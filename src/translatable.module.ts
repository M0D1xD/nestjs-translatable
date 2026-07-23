import {
  DynamicModule,
  Inject,
  MiddlewareConsumer,
  Module,
  NestModule,
  type Provider,
} from '@nestjs/common';
import { APP_INTERCEPTOR, Reflector } from '@nestjs/core';
import { TRANSLATABLE_MODULE_OPTIONS } from './constants';
import { TranslationContextMiddleware } from './context/translation-context.middleware';
import { TranslationContextService } from './context/translation-context.service';
import { TranslationInterceptor } from './interceptors/translation.interceptor';
import { TranslationQueryService } from './query/translation-query.service';
import { TranslationService } from './services/translation.service';
import { TranslationResponseTransformer } from './transformers/translation-response.transformer';
import type {
  TranslatableModuleAsyncOptions,
  TranslatableModuleOptions,
} from './types';

const coreProviders: Provider[] = [
  Reflector,
  TranslationContextService,
  TranslationContextMiddleware,
  TranslationService,
  TranslationResponseTransformer,
  TranslationQueryService,
  {
    provide: APP_INTERCEPTOR,
    useClass: TranslationInterceptor,
  },
];

@Module({})
export class TranslatableModule implements NestModule {
  constructor(
    @Inject(TRANSLATABLE_MODULE_OPTIONS)
    private readonly _options: TranslatableModuleOptions,
  ) {}

  static forRoot(options: TranslatableModuleOptions): DynamicModule {
    TranslatableModule.validate(options);
    return {
      global: true,
      module: TranslatableModule,
      providers: [
        { provide: TRANSLATABLE_MODULE_OPTIONS, useValue: options },
        ...coreProviders,
      ],
      exports: [
        TRANSLATABLE_MODULE_OPTIONS,
        TranslationContextService,
        TranslationService,
        TranslationResponseTransformer,
        TranslationQueryService,
      ],
    };
  }

  static forRootAsync(options: TranslatableModuleAsyncOptions): DynamicModule {
    return {
      global: true,
      module: TranslatableModule,
      imports: options.imports ?? [],
      providers: [
        {
          provide: TRANSLATABLE_MODULE_OPTIONS,
          inject: options.inject ?? [],
          useFactory: async (...args: unknown[]) => {
            const value = await options.useFactory(...args);
            TranslatableModule.validate(value);
            return value;
          },
        },
        ...coreProviders,
      ],
      exports: [
        TRANSLATABLE_MODULE_OPTIONS,
        TranslationContextService,
        TranslationService,
        TranslationResponseTransformer,
        TranslationQueryService,
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TranslationContextMiddleware).forRoutes('*');
  }

  private static validate(options: TranslatableModuleOptions): void {
    if (!options.defaultLocale) throw new Error('defaultLocale is required.');
    if (!options.supportedLocales.includes(options.defaultLocale)) {
      throw new Error('supportedLocales must contain defaultLocale.');
    }
    if (
      options.fallbackLocale &&
      !options.supportedLocales.includes(options.fallbackLocale)
    ) {
      throw new Error('supportedLocales must contain fallbackLocale.');
    }
  }
}
