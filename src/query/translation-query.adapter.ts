import type { LocalizedExpressionInput } from '../types';

export interface TranslationQueryAdapter {
  readonly driver: string;
  localizedExpression(
    options: LocalizedExpressionInput,
    parameters: Record<string, unknown>,
    paramPrefix: string,
  ): string;
}
