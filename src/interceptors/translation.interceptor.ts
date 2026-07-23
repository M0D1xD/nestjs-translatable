import {
  Inject,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';
import { TRANSLATION_ROUTE_OPTIONS } from '../constants';
import { TranslationContextService } from '../context/translation-context.service';
import { TranslationResponseTransformer } from '../transformers/translation-response.transformer';
import type { TranslationRouteOptions } from '../types';

@Injectable()
export class TranslationInterceptor implements NestInterceptor {
  constructor(
    @Inject(Reflector)
    private readonly reflector: Reflector,
    @Inject(TranslationResponseTransformer)
    private readonly transformer: TranslationResponseTransformer,
    @Inject(TranslationContextService)
    private readonly context: TranslationContextService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const route = this.reflector.getAllAndOverride<TranslationRouteOptions>(
      TRANSLATION_ROUTE_OPTIONS,
      [context.getHandler(), context.getClass()],
    );
    if (route?.skip) return next.handle();

    return next
      .handle()
      .pipe(
        map((value: unknown): unknown =>
          this.transformer.transform(
            value,
            route?.mode ?? this.context.responseMode,
            route?.locale ?? this.context.locale,
          ),
        ),
      );
  }
}
