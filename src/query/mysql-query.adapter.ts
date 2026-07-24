import type { LocalizedExpressionInput } from '../types';
import type { TranslationQueryAdapter } from './translation-query.adapter';

export class MysqlTranslationQueryAdapter implements TranslationQueryAdapter {
  readonly driver = 'mysql';

  localizedExpression(
    options: LocalizedExpressionInput,
    parameters: Record<string, unknown>,
    paramPrefix: string,
  ): string {
    const parts = options.locales.map((locale, index) => {
      const param = `${paramPrefix}LocalePath${index}`;
      parameters[param] = `$.${locale}`;
      return `JSON_UNQUOTE(JSON_EXTRACT(${options.alias}.${options.property}, :${param}))`;
    });
    return `COALESCE(${parts.join(', ')})`;
  }
}
