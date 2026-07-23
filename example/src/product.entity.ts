import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { TranslatableColumn, type TranslationMap } from 'nestjs-translatable';

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @TranslatableColumn({
    column: { type: 'jsonb', nullable: false },
    translation: { fallbackLocale: 'en' },
  })
  name!: TranslationMap;

  @TranslatableColumn({
    column: { type: 'jsonb', nullable: true },
  })
  details!: TranslationMap;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: string;
}
