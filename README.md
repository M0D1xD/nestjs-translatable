# NestJS Translatable

Database-aware translatable JSON columns for NestJS and TypeORM, inspired by
Laravel Translatable.

## Features

- `@TranslatableColumn()` composes TypeORM's `@Column()`.
- PostgreSQL `jsonb`, MySQL `json`, and MongoDB embedded-object storage.
- Locale resolution from query, header, or `Accept-Language`.
- Request context powered by `AsyncLocalStorage`.
- Automatic response localization with route-level opt-out.
- Configurable locale fallback chain.
- Safe translation writes without replacing other locales.
- Parameterized PostgreSQL and MySQL query expressions.
- No required base entity.

## Installation

```bash
npm install nestjs-translatable
```

The package uses NestJS, TypeORM, RxJS, and reflect-metadata as peer dependencies.

## Configure the module

```ts
import { Module } from '@nestjs/common';
import { TranslatableModule } from 'nestjs-translatable';

@Module({
  imports: [
    TranslatableModule.forRoot({
      defaultLocale: 'en',
      fallbackLocale: 'en',
      supportedLocales: ['en', 'nl', 'fr'],
      responseMode: 'localized',
      fallbackStrategy: 'first-available',
    }),
  ],
})
export class AppModule {}
```

The default locale lookup order is:

1. `?lang=nl`
2. `x-language: nl`
3. `Accept-Language`
4. configured default locale

## Define an entity

### PostgreSQL

```ts
@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @TranslatableColumn({
    column: {
      type: 'jsonb',
      nullable: true,
    },
    translation: {
      fallbackLocale: 'en',
    },
  })
  details: TranslationMap;
}
```

Short form:

```ts
@TranslatableColumn('jsonb')
details: TranslationMap;
```

### MySQL

```ts
@TranslatableColumn('json')
details: TranslationMap;
```

### MongoDB

```ts
@TranslatableColumn()
details: TranslationMap;
```

The column type is explicit because decorators execute before Nest module
configuration is initialized.

## Store translations

```json
{
  "en": "Product details",
  "nl": "Productdetails",
  "fr": "Détails du produit"
}
```

## Read and write translations

```ts
@Injectable()
export class ProductsService {
  constructor(
    private readonly translations: TranslationService,
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
  ) {}

  async setDutchDetails(id: string, value: string) {
    const product = await this.products.findOneByOrFail({ id });
    this.translations.set(product, 'details', 'nl', value);
    return this.products.save(product);
  }
}
```

The service also provides `resolve`, `setMany`, and `remove`.

## Response formatting

An entity containing:

```json
{
  "id": "123",
  "details": {
    "en": "Details",
    "nl": "Beschrijving"
  }
}
```

is returned for `?lang=nl` as:

```json
{
  "id": "123",
  "details": "Beschrijving"
}
```

Use route decorators to control formatting:

```ts
@Get()
findAll() {}

@Get('admin')
@RawTranslations()
findForAdmin() {}

@Get('edit')
@TranslationsWithRaw()
findForEditor() {}

@Get('export')
@SkipTranslation()
exportData() {}
```

`TranslationsWithRaw()` produces both `details` and `detailsTranslations`.

## Query translated values

Normal entity reads are localized after hydration. Use
`TranslationQueryService` when sorting or selecting by a translation:

```ts
const query = this.products.createQueryBuilder('product');

this.translationQuery.addSelect(
  query,
  {
    alias: 'product',
    property: 'details',
  },
  'translated_details',
);

this.translationQuery.orderBy(query, {
  alias: 'product',
  property: 'details',
});

return query.getMany();
```

The PostgreSQL adapter generates a parameterized `COALESCE(column ->> locale,
column ->> fallback)` expression. The MySQL adapter uses `JSON_EXTRACT`.

MongoDB applications should use aggregation expressions such as `$ifNull`
because TypeORM's SQL `QueryBuilder` is not available for MongoDB.

## Publishing

1. Change the package scope and repository URLs in `package.json` if needed.
2. Create the npm package or organization matching the selected scope.
3. Add an `NPM_TOKEN` secret to the GitHub repository, or configure npm trusted
   publishing for the workflow.
4. Run `npm version patch`, `minor`, or `major`.
5. Push the version commit and tag.
6. Create a GitHub Release from that tag.

The release workflow validates and publishes the package with npm provenance.

## Security

- Supported locales are allow-listed by default.
- MongoDB-unsafe locale characters (`.` and `$`) are rejected on writes.
- SQL locale values are passed as parameters.
- Query aliases and column names are validated as SQL identifiers.
- The response transformer clones values by default to avoid saving localized
  strings over translation maps.
- `mutateResponses: true` returns the same entity instances it received, so
  translatable columns are overwritten in place with the localized value.
  Only enable it for entity instances that are freshly fetched per request
  and discarded afterwards; never for cached or reused instances.
  `TranslationService.set`/`remove` throw if a property no longer holds a
  translation map, which surfaces this kind of accidental corruption instead
  of silently discarding other locales.
- Every constructor dependency in this package is injected with an explicit
  `@Inject(Token)`, rather than relying on TypeScript's implicit type-based
  injection. Implicit injection depends on the consuming build emitting
  `design:paramtypes` metadata (`emitDecoratorMetadata`); esbuild- and
  SWC-based toolchains (Vite, Vitest, `@nestjs/cli --builder swc` without the
  metadata plugin) commonly don't, which silently drops later constructor
  parameters instead of throwing. Explicit tokens work regardless of the
  consumer's build tool.

## License

MIT
