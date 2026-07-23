import type { LocalizedExpressionOptions } from '../types';
import type { TranslationQueryAdapter } from './translation-query.adapter';

export class PostgresTranslationQueryAdapter implements TranslationQueryAdapter {
  readonly driver = 'postgres';

  localizedExpression(
    options: Required<LocalizedExpressionOptions>,
    parameters: Record<string, unknown>,
    paramPrefix: string,
  ): string {
    const localeParam = `${paramPrefix}Locale`;
    const fallbackParam = `${paramPrefix}FallbackLocale`;
    parameters[localeParam] = options.locale;
    parameters[fallbackParam] = options.fallbackLocale;
    return `COALESCE(${options.alias}.${options.property} ->> :${localeParam}, ${options.alias}.${options.property} ->> :${fallbackParam})`;
  }
}
