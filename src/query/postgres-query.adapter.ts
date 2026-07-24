import type { LocalizedExpressionInput } from '../types';
import type { TranslationQueryAdapter } from './translation-query.adapter';

export class PostgresTranslationQueryAdapter implements TranslationQueryAdapter {
  readonly driver = 'postgres';

  localizedExpression(
    options: LocalizedExpressionInput,
    parameters: Record<string, unknown>,
    paramPrefix: string,
  ): string {
    const parts = options.locales.map((locale, index) => {
      const param = `${paramPrefix}Locale${index}`;
      parameters[param] = locale;
      return `${options.alias}.${options.property} ->> :${param}`;
    });
    return `COALESCE(${parts.join(', ')})`;
  }
}
