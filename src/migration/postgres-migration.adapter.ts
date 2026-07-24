import type { MigrationDialectAdapter } from './migration-dialect.adapter';

export class PostgresMigrationDialectAdapter implements MigrationDialectAdapter {
  readonly driver = 'postgres';

  buildJsonExpression(columnRef: string, locale: string): string {
    return `jsonb_build_object('${escapeLiteral(locale)}', ${columnRef})`;
  }

  extractJsonExpression(columnRef: string, locale: string): string {
    return `${columnRef} ->> '${escapeLiteral(locale)}'`;
  }

  setNotNullExpression(qualifiedTable: string, columnRef: string): string {
    return `ALTER TABLE ${qualifiedTable} ALTER COLUMN ${columnRef} SET NOT NULL`;
  }
}

function escapeLiteral(value: string): string {
  return value.replace(/'/g, "''");
}
