import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { waitForDataSource } from './wait-for-database';

describe('database connectivity (requires docker compose up)', () => {
  describe('PostgreSQL', () => {
    let dataSource: DataSource;

    beforeAll(async () => {
      dataSource = await waitForDataSource(
        new DataSource({
          type: 'postgres',
          host: process.env.DB_HOST ?? 'localhost',
          port: Number(process.env.DB_PORT ?? 5433),
          username: process.env.DB_USERNAME ?? 'translatable',
          password: process.env.DB_PASSWORD ?? 'translatable',
          database: process.env.DB_NAME ?? 'translatable',
        }),
      );
    });

    afterAll(async () => {
      await dataSource?.destroy();
    });

    it('connects and executes a query', async () => {
      const result = await dataSource.query('SELECT 1 + 1 AS sum');
      expect(result[0].sum).toBe(2);
    });

    it('reports the expected database name', async () => {
      const result = await dataSource.query('SELECT current_database()');
      expect(result[0].current_database).toBe(
        process.env.DB_NAME ?? 'translatable',
      );
    });
  });

  describe('MySQL', () => {
    let dataSource: DataSource;

    beforeAll(async () => {
      dataSource = await waitForDataSource(
        new DataSource({
          type: 'mysql',
          host: process.env.MYSQL_HOST ?? 'localhost',
          port: Number(process.env.MYSQL_PORT ?? 3307),
          username: process.env.MYSQL_USERNAME ?? 'translatable',
          password: process.env.MYSQL_PASSWORD ?? 'translatable',
          database: process.env.MYSQL_DATABASE ?? 'translatable',
        }),
      );
    });

    afterAll(async () => {
      await dataSource?.destroy();
    });

    it('connects and executes a query', async () => {
      const result = await dataSource.query('SELECT 1 + 1 AS sum');
      // mysql2 returns computed integer expressions as strings.
      expect(Number(result[0].sum)).toBe(2);
    });

    it('reports the expected database name', async () => {
      const result = await dataSource.query('SELECT DATABASE() AS db');
      expect(result[0].db).toBe(process.env.MYSQL_DATABASE ?? 'translatable');
    });
  });
});
