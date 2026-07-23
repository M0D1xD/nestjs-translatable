import type { LocalizedExpressionOptions } from '../types';
import type { TranslationQueryAdapter } from './translation-query.adapter';

export class MysqlTranslationQueryAdapter implements TranslationQueryAdapter {
  readonly driver = 'mysql';

  localizedExpression(
    options: Required<LocalizedExpressionOptions>,
    parameters: Record<string, unknown>,
    paramPrefix: string,
  ): string {
    const localeParam = `${paramPrefix}LocalePath`;
    const fallbackParam = `${paramPrefix}FallbackLocalePath`;
    parameters[localeParam] = `$.${options.locale}`;
    parameters[fallbackParam] = `$.${options.fallbackLocale}`;
    return `COALESCE(JSON_UNQUOTE(JSON_EXTRACT(${options.alias}.${options.property}, :${localeParam})), JSON_UNQUOTE(JSON_EXTRACT(${options.alias}.${options.property}, :${fallbackParam})))`;
  }
}
