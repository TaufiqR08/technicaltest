export class MenuResponseDto {
  id!: string;
  name!: string;
  description?: string;
  url?: string;
  icon?: string;
  order!: number;
  isActive!: boolean;
  depth!: number;
  parentId?: string;
  children?: MenuResponseDto[];
  createdAt!: Date;
  updatedAt!: Date;
}
