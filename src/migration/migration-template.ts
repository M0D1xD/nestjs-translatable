export function renderMigrationFile(
  className: string,
  upStatements: string[],
  downStatements: string[],
  driver?: string,
): string {
  const mysqlWarning =
    driver === 'mysql'
      ? '// Note: MySQL DDL statements are not transactional. If this migration fails partway through, verify the table/column state manually before re-running.\n'
      : '';

  return `import { MigrationInterface, QueryRunner } from 'typeorm';

${mysqlWarning}export class ${className} implements MigrationInterface {
  name = '${className}';

  public async up(queryRunner: QueryRunner): Promise<void> {
${renderStatements(upStatements)}
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
${renderStatements(downStatements)}
  }
}
`;
}

function renderStatements(statements: string[]): string {
  if (statements.length === 0) return '';
  return statements
    .map(
      statement =>
        `    await queryRunner.query(\`${escapeForTemplateLiteral(statement)}\`);`,
    )
    .join('\n');
}

function escapeForTemplateLiteral(sql: string): string {
  return sql
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${');
}
