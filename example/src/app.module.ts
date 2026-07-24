import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TranslatableModule } from 'nestjs-translatable';
import { postgresConfig } from './database.config';
import { ProductsModule } from './products.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(postgresConfig()),
    TranslatableModule.forRoot({
      defaultLocale: 'en',
      fallbackLocale: 'en',
      supportedLocales: ['en', 'nl', 'fr'],
      responseMode: 'localized',
      fallbackStrategy: 'first-available',
      registerInterceptor: false,
    }),
    ProductsModule,
  ],
})
export class AppModule {}
