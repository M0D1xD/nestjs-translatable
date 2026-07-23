import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { TranslationService, type TranslationMap } from '../../src';
import { ProductEntity } from './product.entity';

export interface CreateProductInput {
  name: TranslationMap;
  details?: TranslationMap;
  price: string;
}

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
    @Inject(TranslationService)
    private readonly translations: TranslationService,
  ) {}

  findAll(): Promise<ProductEntity[]> {
    return this.products.find();
  }

  findOne(id: string): Promise<ProductEntity> {
    return this.products.findOneByOrFail({ id });
  }

  create(data: CreateProductInput): Promise<ProductEntity> {
    const product = this.products.create(data);
    return this.products.save(product);
  }

  async setTranslation(
    id: string,
    property: 'name' | 'details',
    locale: string,
    value: string,
  ): Promise<ProductEntity> {
    const product = await this.findOne(id);
    this.translations.set(product, property, locale, value);
    return this.products.save(product);
  }

  createQueryBuilder(alias: string) {
    return this.products.createQueryBuilder(alias);
  }
}
