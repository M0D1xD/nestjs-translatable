import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ProductEntity } from './product.entity';

export function postgresConfig(): TypeOrmModuleOptions {
  return {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5433),
    username: process.env.DB_USERNAME ?? 'translatable',
    password: process.env.DB_PASSWORD ?? 'translatable',
    database: process.env.DB_NAME ?? 'translatable',
    entities: [ProductEntity],
    synchronize: true,
  };
}
