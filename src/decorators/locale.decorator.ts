import type { ExecutionContext } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common';
import {
  getConfiguredDefaultLocale,
  type TranslationContextService,
} from '../context/translation-context.service';

export const Locale = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<{
      translationContext?: TranslationContextService;
    }>();
    return request.translationContext?.locale ?? getConfiguredDefaultLocale();
  },
);

