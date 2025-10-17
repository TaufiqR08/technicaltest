import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TreeRepository, Repository, IsNull, Not } from 'typeorm';
import { Menu } from './entities/menu.entity';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MenuResponseDto } from './dto/menu-response.dto';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(Menu)
    private readonly menuTreeRepository: TreeRepository<Menu>,
    @InjectRepository(Menu)
    private readonly menuRepository: Repository<Menu>,
  ) {}

  async create(createMenuDto: CreateMenuDto): Promise<MenuResponseDto> {
    const { parentId, ...menuData } = createMenuDto;

    let parent: Menu | null = null;
    let depth = 0;

    if (parentId) {
      parent = await this.menuRepository.findOne({
        where: { id: parentId },
      });

      if (!parent) {
        throw new NotFoundException(
          `Parent menu with ID ${parentId} not found`,
        );
      }

      depth = parent.depth + 1;
    }

    // Check for duplicate names at the same level
    const whereCondition = parent
      ? { name: menuData.name, parent: { id: parentId } }
      : { name: menuData.name, parent: IsNull() };

    const existingMenu = await this.menuRepository.findOne({
      where: whereCondition,
    });

    if (existingMenu) {
      throw new ConflictException(
        'A menu with this name already exists at this level',
      );
    }

    const menu = this.menuRepository.create({
      ...menuData,
      parent,
      depth,
      order: menuData.order || 0,
      isActive: menuData.isActive !== undefined ? menuData.isActive : true,
    });

    const savedMenu = await this.menuRepository.save(menu);
    return this.mapToResponseDto(savedMenu);
  }

  async findAll(): Promise<MenuResponseDto[]> {
    const trees = await this.menuTreeRepository.findTrees();
    // Sort trees alphabetically by name
    const sortedTrees = this.sortMenusByName(trees);
    return sortedTrees.map((tree) => this.mapTreeToResponseDto(tree));
  }

  async findOne(id: string): Promise<MenuResponseDto> {
    const menuEntity = await this.menuRepository.findOne({ where: { id } });

    if (!menuEntity) {
      throw new NotFoundException(`Menu with ID ${id} not found`);
    }

    const menu = await this.menuTreeRepository.findDescendantsTree(menuEntity);

    return this.mapTreeToResponseDto(menu);
  }

  async findRoots(): Promise<MenuResponseDto[]> {
    const roots = await this.menuRepository.find({
      where: { parent: IsNull() },
      order: { order: 'ASC', name: 'ASC' },
    });

    return roots.map((root) => this.mapToResponseDto(root));
  }

  async findChildren(parentId: string): Promise<MenuResponseDto[]> {
    const parent = await this.menuRepository.findOne({
      where: { id: parentId },
    });

    if (!parent) {
      throw new NotFoundException(`Parent menu with ID ${parentId} not found`);
    }

    const children = await this.menuRepository.find({
      where: { parent: { id: parentId } },
      order: { order: 'ASC', name: 'ASC' },
    });

    return children.map((child) => this.mapToResponseDto(child));
  }

  async update(
    id: string,
    updateMenuDto: UpdateMenuDto,
  ): Promise<MenuResponseDto> {
    const menu = await this.menuRepository.findOne({
      where: { id },
      relations: ['parent'],
    });

    if (!menu) {
      throw new NotFoundException(`Menu with ID ${id} not found`);
    }

    const { parentId, ...updateData } = updateMenuDto;

    // Handle parent change
    if (parentId !== undefined) {
      if (parentId === id) {
        throw new BadRequestException('A menu cannot be its own parent');
      }

      let newParent: Menu | null = null;
      let newDepth = 0;

      if (parentId) {
        newParent = await this.menuRepository.findOne({
          where: { id: parentId },
        });

        if (!newParent) {
          throw new NotFoundException(
            `Parent menu with ID ${parentId} not found`,
          );
        }

        // Check if the new parent would create a circular reference
        const isCircular = await this.wouldCreateCircularReference(
          id,
          parentId,
        );
        if (isCircular) {
          throw new BadRequestException(
            'Moving this menu would create a circular reference',
          );
        }

        newDepth = newParent.depth + 1;
      }

      menu.parent = newParent;
      menu.depth = newDepth;

      // Update depth of all descendants
      await this.updateDescendantDepths(menu);
    }

    // Check for duplicate names at the same level (excluding current menu)
    if (updateData.name) {
      const whereCondition = menu.parent
        ? { name: updateData.name, parent: { id: menu.parent.id }, id: Not(id) }
        : { name: updateData.name, parent: IsNull(), id: Not(id) };

      const existingMenu = await this.menuRepository.findOne({
        where: whereCondition,
      });

      if (existingMenu) {
        throw new ConflictException(
          'A menu with this name already exists at this level',
        );
      }
    }

    Object.assign(menu, updateData);
    const updatedMenu = await this.menuRepository.save(menu);

    return this.mapToResponseDto(updatedMenu);
  }

  async remove(id: string): Promise<void> {
    const menu = await this.menuRepository.findOne({
      where: { id },
      relations: ['children'],
    });

    if (!menu) {
      throw new NotFoundException(`Menu with ID ${id} not found`);
    }

    // Check if menu has children
    if (menu.children && menu.children.length > 0) {
      throw new BadRequestException(
        'Cannot delete a menu that has children. Delete children first or move them to another parent.',
      );
    }

    await this.menuRepository.remove(menu);
  }

  private async wouldCreateCircularReference(
    menuId: string,
    newParentId: string,
  ): Promise<boolean> {
    const menuEntity = await this.menuRepository.findOne({
      where: { id: menuId },
    });

    if (!menuEntity) {
      return false;
    }

    const descendants =
      await this.menuTreeRepository.findDescendants(menuEntity);

    return descendants.some((descendant) => descendant.id === newParentId);
  }

  private async updateDescendantDepths(menu: Menu): Promise<void> {
    const descendants = await this.menuTreeRepository.findDescendants(menu);

    for (const descendant of descendants) {
      if (descendant.id !== menu.id) {
        // Calculate new depth based on the path from root
        const ancestors =
          await this.menuTreeRepository.findAncestors(descendant);
        descendant.depth = ancestors.length - 1; // Subtract 1 because ancestors include the node itself
        await this.menuRepository.save(descendant);
      }
    }
  }

  private mapToResponseDto(menu: Menu): MenuResponseDto {
    return {
      id: menu.id,
      name: menu.name,
      description: menu.description,
      url: menu.url,
      icon: menu.icon,
      order: menu.order,
      isActive: menu.isActive,
      depth: menu.depth,
      parentId: menu.parent?.id,
      createdAt: menu.createdAt,
      updatedAt: menu.updatedAt,
    };
  }

  private mapTreeToResponseDto(menu: Menu): MenuResponseDto {
    const dto = this.mapToResponseDto(menu);
    if (menu.children && menu.children.length > 0) {
      // Sort children alphabetically by name
      const sortedChildren = this.sortMenusByName(menu.children);
      dto.children = sortedChildren.map((child) =>
        this.mapTreeToResponseDto(child),
      );
    }
    return dto;
  }

  private sortMenusByName(menus: Menu[]): Menu[] {
    return menus.sort((a, b) => {
      // First sort by order field, then by name alphabetically
      if (a.order !== b.order) {
        return a.order - b.order;
      }
      return a.name.localeCompare(b.name, undefined, {
        sensitivity: 'base',
        numeric: true,
      });
    });
  }
}
