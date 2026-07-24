import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import { TranslationInterceptor } from 'nestjs-translatable';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalInterceptors(app.get(TranslationInterceptor));
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`Example backend listening on http://localhost:${port}`);
}

void bootstrap();
