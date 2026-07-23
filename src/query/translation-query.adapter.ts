import type { LocalizedExpressionOptions } from '../types';

export interface TranslationQueryAdapter {
  readonly driver: string;
  localizedExpression(
    options: Required<LocalizedExpressionOptions>,
    parameters: Record<string, unknown>,
    paramPrefix: string,
  ): string;
}
