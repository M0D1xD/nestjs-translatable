import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LocalePolicy, TranslationQueryService } from '../../src';
import { MysqlProductEntity } from '../src/mysql-product.entity';
import { waitForDataSource } from './wait-for-database';

/**
 * Exercises translatable columns and the MySQL query adapter against a real
 * MySQL container (docker-compose's `mysql` service), independently of the
 * PostgreSQL-backed example app.
 */
describe('MySQL translatable columns (requires docker compose up)', () => {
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
        entities: [MysqlProductEntity],
        synchronize: true,
      }),
    );
    await dataSource.query('TRUNCATE TABLE `mysql_products`');
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('round-trips a translation map through JSON columns', async () => {
    const repository = dataSource.getRepository(MysqlProductEntity);
    const saved = await repository.save(
      repository.create({
        name: { en: 'Mug', nl: 'Mok', fr: 'Tasse' },
        details: { en: 'Ceramic mug' },
        price: '12.50',
      }),
    );

    const reloaded = await repository.findOneByOrFail({ id: saved.id });
    expect(reloaded.name).toEqual({ en: 'Mug', nl: 'Mok', fr: 'Tasse' });
  });

  it('selects a localized value using the MySQL query adapter', async () => {
    const repository = dataSource.getRepository(MysqlProductEntity);
    await repository.save(
      repository.create({
        name: { en: 'Plate', nl: 'Bord' },
        price: '8.00',
      }),
    );

    const translationQuery = new TranslationQueryService(
      {
        locale: 'nl',
        fallbackLocale: 'en',
      } as any,
      new LocalePolicy({
        defaultLocale: 'en',
        fallbackLocale: 'en',
        supportedLocales: ['en', 'nl'],
      } as any),
    );
    const builder = repository.createQueryBuilder('product');
    translationQuery.addSelect(
      builder,
      {
        alias: 'product',
        property: 'name',
        locale: 'nl',
        fallbackLocale: 'en',
      },
      'translated_name',
    );

    const rows = await builder.getRawMany();
    expect(rows.map(row => row.translated_name)).toContain('Bord');
  });
});
