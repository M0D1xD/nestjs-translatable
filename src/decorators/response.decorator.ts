import { SetMetadata } from '@nestjs/common';
import { TRANSLATION_ROUTE_OPTIONS } from '../constants';
import type { TranslationRouteOptions } from '../types';

export const TranslationResponse = (options: TranslationRouteOptions) =>
  SetMetadata(TRANSLATION_ROUTE_OPTIONS, options);

export const SkipTranslation = () => TranslationResponse({ skip: true });
export const RawTranslations = () => TranslationResponse({ mode: 'raw' });
export const LocalizedTranslations = () =>
  TranslationResponse({ mode: 'localized' });
export const TranslationsWithRaw = () => TranslationResponse({ mode: 'both' });
