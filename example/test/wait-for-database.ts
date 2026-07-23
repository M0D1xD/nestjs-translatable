import type { DataSource } from 'typeorm';

/**
 * docker-compose healthchecks mean the container accepts TCP connections
 * before the database is actually ready to authenticate, so the first few
 * connection attempts right after `docker compose up` commonly fail. Retry
 * instead of failing the suite on a cold start.
 */
export async function waitForDataSource(
  dataSource: DataSource,
  { retries = 20, delayMs = 1000 } = {},
): Promise<DataSource> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      return await dataSource.initialize();
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(
    `Could not connect to the database after ${retries} attempts. ` +
      'Run "docker compose up -d" from the repository root before running these tests.\n' +
      `Last error: ${String(lastError)}`,
  );
}
