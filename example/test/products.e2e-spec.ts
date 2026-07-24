import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import 'reflect-metadata';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  LocalePolicy,
  TranslationInterceptor,
  TranslationQueryService,
} from '../../src';
import { AppModule } from '../src/app.module';
import { ProductEntity } from '../src/product.entity';
import { waitForDataSource } from './wait-for-database';

/**
 * Boots the real NestJS application (including TypeOrmModule and
 * TranslatableModule) against the PostgreSQL container started by
 * docker-compose, and exercises it over real HTTP requests. This proves
 * the interceptor, context middleware and query adapters behave correctly
 * end to end, not just against mocked collaborators.
 */
describe('Products API (PostgreSQL, requires docker compose up)', () => {
  let app: INestApplication;
  let dataSource: DataSource;

  beforeAll(async () => {
    // Fail fast with a clear message before Nest's own (noisier) retry/error
    // handling kicks in if the container isn't reachable yet.
    const probe = await waitForDataSource(
      new DataSource({
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5433),
        username: process.env.DB_USERNAME ?? 'translatable',
        password: process.env.DB_PASSWORD ?? 'translatable',
        database: process.env.DB_NAME ?? 'translatable',
      }),
    );
    await probe.destroy();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalInterceptors(app.get(TranslationInterceptor));
    await app.init();

    dataSource = moduleRef.get(DataSource);
    await dataSource.query('TRUNCATE TABLE "products"');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('stores translations and returns the localized value for the requested locale', async () => {
    const created = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: { en: 'Chair', nl: 'Stoel', fr: 'Chaise' },
        details: { en: 'A comfortable chair', nl: 'Een comfortabele stoel' },
        price: '49.99',
      })
      .expect(201);

    const id = created.body.id;
    expect(id).toBeTypeOf('string');

    const dutch = await request(app.getHttpServer())
      .get(`/products/${id}`)
      .query({ lang: 'nl' })
      .expect(200);
    expect(dutch.body.name).toBe('Stoel');
    expect(dutch.body.details).toBe('Een comfortabele stoel');

    const french = await request(app.getHttpServer())
      .get(`/products/${id}`)
      .query({ lang: 'fr' })
      .expect(200);
    expect(french.body.name).toBe('Chaise');
    // details has no French translation; falls back to "first-available".
    expect(french.body.details).toBe('A comfortable chair');
  });

  it('resolves locale from the x-language header and Accept-Language', async () => {
    const created = await request(app.getHttpServer())
      .post('/products')
      .send({ name: { en: 'Table', nl: 'Tafel' }, price: '99.00' })
      .expect(201);

    const byHeader = await request(app.getHttpServer())
      .get(`/products/${created.body.id}`)
      .set('x-language', 'nl')
      .expect(200);
    expect(byHeader.body.name).toBe('Tafel');

    const byAcceptLanguage = await request(app.getHttpServer())
      .get(`/products/${created.body.id}`)
      .set('Accept-Language', 'nl')
      .expect(200);
    expect(byAcceptLanguage.body.name).toBe('Tafel');
  });

  it('supports raw, both and skip response modes', async () => {
    const created = await request(app.getHttpServer())
      .post('/products')
      .send({ name: { en: 'Lamp', nl: 'Lamp' }, price: '19.99' })
      .expect(201);

    const raw = await request(app.getHttpServer())
      .get('/products/raw')
      .expect(200);
    const rawProduct = raw.body.find((p: any) => p.id === created.body.id);
    expect(rawProduct.name).toEqual({ en: 'Lamp', nl: 'Lamp' });

    const withRaw = await request(app.getHttpServer())
      .get('/products/with-raw')
      .query({ lang: 'nl' })
      .expect(200);
    const bothProduct = withRaw.body.find((p: any) => p.id === created.body.id);
    expect(bothProduct.name).toBe('Lamp');
    expect(bothProduct.nameTranslations).toEqual({ en: 'Lamp', nl: 'Lamp' });

    const exported = await request(app.getHttpServer())
      .get('/products/export')
      .query({ lang: 'nl' })
      .expect(200);
    const exportedProduct = exported.body.find(
      (p: any) => p.id === created.body.id,
    );
    expect(exportedProduct.name).toEqual({ en: 'Lamp', nl: 'Lamp' });
  });

  it('writes a single locale without discarding the others', async () => {
    const created = await request(app.getHttpServer())
      .post('/products')
      .send({ name: { en: 'Desk' }, price: '150.00' })
      .expect(201);

    await request(app.getHttpServer())
      .put(`/products/${created.body.id}/translations/name/nl`)
      .send({ value: 'Bureau' })
      .expect(200);

    const raw = await request(app.getHttpServer())
      .get('/products/raw')
      .expect(200);
    const product = raw.body.find((p: any) => p.id === created.body.id);
    expect(product.name).toEqual({ en: 'Desk', nl: 'Bureau' });
  });

  it('sorts and selects by a localized column using TranslationQueryService', async () => {
    await request(app.getHttpServer())
      .post('/products')
      .send({
        name: { en: 'Aardvark toy', fr: 'Zebre en peluche' },
        price: '5',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/products')
      .send({
        name: { en: 'Zebra toy', fr: 'Aardvark en peluche' },
        price: '5',
      })
      .expect(201);

    const translationQuery = new TranslationQueryService(
      // The service only needs `.locale`/`.fallbackLocale`; a minimal stub
      // is sufficient outside of an HTTP request context.
      { locale: 'fr', fallbackLocale: 'en' } as any,
      new LocalePolicy({
        defaultLocale: 'en',
        fallbackLocale: 'en',
        supportedLocales: ['en', 'nl', 'fr'],
      } as any),
    );

    const repository = dataSource.getRepository(ProductEntity);
    const builder = repository.createQueryBuilder('product');
    translationQuery.addSelect(
      builder,
      {
        alias: 'product',
        property: 'name',
        locale: 'fr',
        fallbackLocale: 'en',
      },
      'translated_name',
    );
    translationQuery.orderBy(builder, {
      alias: 'product',
      property: 'name',
      locale: 'fr',
      fallbackLocale: 'en',
    });

    const rows = await builder.getRawMany();
    const names = rows.map(row => row.translated_name);
    expect(names).toEqual([...names].sort());
    expect(names).toContain('Aardvark en peluche');
  });
});
