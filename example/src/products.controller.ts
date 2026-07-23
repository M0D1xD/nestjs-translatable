import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  RawTranslations,
  SkipTranslation,
  TranslationsWithRaw,
} from '../../src';
import type { CreateProductInput } from './products.service';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(
    @Inject(ProductsService)
    private readonly products: ProductsService,
  ) {}

  @Get()
  findAll() {
    return this.products.findAll();
  }

  @Get('raw')
  @RawTranslations()
  findAllRaw() {
    return this.products.findAll();
  }

  @Get('with-raw')
  @TranslationsWithRaw()
  findAllWithRaw() {
    return this.products.findAll();
  }

  @Get('export')
  @SkipTranslation()
  export() {
    return this.products.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.products.findOne(id);
  }

  @Post()
  create(@Body() body: CreateProductInput) {
    return this.products.create(body);
  }

  @Put(':id/translations/:property/:locale')
  setTranslation(
    @Param('id') id: string,
    @Param('property') property: 'name' | 'details',
    @Param('locale') locale: string,
    @Body('value') value: string,
  ) {
    return this.products.setTranslation(id, property, locale, value);
  }
}
