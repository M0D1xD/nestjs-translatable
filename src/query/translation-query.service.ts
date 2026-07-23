import { Inject, Injectable } from '@nestjs/common';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { TranslationContextService } from '../context/translation-context.service';
import type { LocalizedExpressionOptions } from '../types';
import { MysqlTranslationQueryAdapter } from './mysql-query.adapter';
import { PostgresTranslationQueryAdapter } from './postgres-query.adapter';
import type { TranslationQueryAdapter } from './translation-query.adapter';

@Injectable()
export class TranslationQueryService {
  private readonly adapters: TranslationQueryAdapter[] = [
    new PostgresTranslationQueryAdapter(),
    new MysqlTranslationQueryAdapter(),
  ];
  private paramCounter = 0;

  constructor(
    @Inject(TranslationContextService)
    private readonly context: TranslationContextService,
  ) {}

  addSelect<Entity extends ObjectLiteral>(
    builder: SelectQueryBuilder<Entity>,
    options: LocalizedExpressionOptions,
    outputAlias: string,
  ): SelectQueryBuilder<Entity> {
    const parameters: Record<string, unknown> = {};
    const adapter = this.getAdapter(builder.connection.options.type);
    const expression = adapter.localizedExpression(
      this.withDefaults(options),
      parameters,
      this.nextParamPrefix(options),
    );
    return builder.addSelect(expression, outputAlias).setParameters(parameters);
  }

  orderBy<Entity extends ObjectLiteral>(
    builder: SelectQueryBuilder<Entity>,
    options: LocalizedExpressionOptions,
    direction: 'ASC' | 'DESC' = 'ASC',
  ): SelectQueryBuilder<Entity> {
    const parameters: Record<string, unknown> = {};
    const adapter = this.getAdapter(builder.connection.options.type);
    const expression = adapter.localizedExpression(
      this.withDefaults(options),
      parameters,
      this.nextParamPrefix(options),
    );
    return builder.addOrderBy(expression, direction).setParameters(parameters);
  }

  private nextParamPrefix(options: LocalizedExpressionOptions): string {
    return `translation_${options.alias}_${options.property}_${this.paramCounter++}`;
  }

  private withDefaults(
    options: LocalizedExpressionOptions,
  ): Required<LocalizedExpressionOptions> {
    this.assertIdentifier(options.alias);
    this.assertIdentifier(options.property);
    return {
      ...options,
      locale: options.locale ?? this.context.locale,
      fallbackLocale: options.fallbackLocale ?? this.context.fallbackLocale,
    };
  }

  private getAdapter(driver: string): TranslationQueryAdapter {
    const normalized = driver === 'mariadb' ? 'mysql' : driver;
    const adapter = this.adapters.find(
      candidate => candidate.driver === normalized,
    );
    if (!adapter) {
      throw new Error(
        `Translation SQL expressions are not supported for driver "${driver}".`,
      );
    }
    return adapter;
  }

  private assertIdentifier(identifier: string): void {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(identifier)) {
      throw new Error(`Unsafe SQL identifier "${identifier}".`);
    }
  }
}
