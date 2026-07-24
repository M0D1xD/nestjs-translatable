export interface MigrationDialectAdapter {
  readonly driver: string;
  buildJsonExpression(columnRef: string, locale: string): string;
  extractJsonExpression(columnRef: string, locale: string): string;
  /**
   * Statement that enforces NOT NULL on an already-populated column. Must be
   * safe to run after the column has been backfilled — the two dialects use
   * incompatible syntax (Postgres: `ALTER COLUMN ... SET NOT NULL`, MySQL:
   * `MODIFY COLUMN ... <type> NOT NULL`).
   */
  setNotNullExpression(
    qualifiedTable: string,
    columnRef: string,
    columnType: string,
  ): string;
}
