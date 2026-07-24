import type { MigrationDialectAdapter } from './migration-dialect.adapter';

export class MysqlMigrationDialectAdapter implements MigrationDialectAdapter {
  readonly driver = 'mysql';

  buildJsonExpression(columnRef: string, locale: string): string {
    return `JSON_OBJECT('${escapeLiteral(locale)}', ${columnRef})`;
  }

  extractJsonExpression(columnRef: string, locale: string): string {
    return `JSON_UNQUOTE(JSON_EXTRACT(${columnRef}, '$.${escapeLiteral(locale)}'))`;
  }

  setNotNullExpression(
    qualifiedTable: string,
    columnRef: string,
    columnType: string,
  ): string {
    return `ALTER TABLE ${qualifiedTable} MODIFY COLUMN ${columnRef} ${columnType} NOT NULL`;
  }
}

function escapeLiteral(value: string): string {
  return value.replace(/'/g, "''");
}
