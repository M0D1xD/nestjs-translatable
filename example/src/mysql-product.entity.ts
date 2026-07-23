import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { TranslatableColumn, type TranslationMap } from '../../src';

/**
 * Used only by the MySQL integration test to exercise the MySQL query
 * adapter against a real database. The main example app targets PostgreSQL.
 */
@Entity('mysql_products')
export class MysqlProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @TranslatableColumn('json')
  name!: TranslationMap;

  @TranslatableColumn({ column: { type: 'json', nullable: true } })
  details?: TranslationMap;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: string;
}
