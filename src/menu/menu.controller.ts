import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  ValidationPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateMenuDto } from './dto/create-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MenuResponseDto } from './dto/menu-response.dto';

@Controller('menus')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body(ValidationPipe) createMenuDto: CreateMenuDto,
  ): Promise<MenuResponseDto> {
    return this.menuService.create(createMenuDto);
  }

  @Get()
  async findAll(): Promise<MenuResponseDto[]> {
    return this.menuService.findAll();
  }

  @Get('roots')
  async findRoots(): Promise<MenuResponseDto[]> {
    return this.menuService.findRoots();
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MenuResponseDto> {
    return this.menuService.findOne(id);
  }

  @Get(':id/children')
  async findChildren(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MenuResponseDto[]> {
    return this.menuService.findChildren(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) updateMenuDto: UpdateMenuDto,
  ): Promise<MenuResponseDto> {
    return this.menuService.update(id, updateMenuDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.menuService.remove(id);
  }
}
