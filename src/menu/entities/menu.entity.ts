import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Tree,
  TreeChildren,
  TreeParent,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('menus')
@Tree('closure-table')
export class Menu {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ nullable: true, length: 500 })
  description?: string;

  @Column({ nullable: true })
  url?: string;

  @Column({ nullable: true })
  icon?: string;

  @Column({ default: 0 })
  order!: number;

  @Column({ default: true })
  isActive!: boolean;

  @TreeParent()
  parent!: Menu | null;

  @TreeChildren()
  children!: Menu[];

  @Column({ default: 0 })
  depth!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
