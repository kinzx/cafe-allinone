import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateMenuDto } from './dto/create-menu.dto';
import { ImportMenusDto } from './dto/import-menus.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { MenusService } from './menus.service';

@Controller('menus')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get('categories')
  findAllCategories(@Query('includeInactive') includeInactive?: string) {
    return this.menusService.findAllCategories(includeInactive === 'true');
  }

  @Post('categories')
  @Roles('owner', 'manager')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.menusService.createCategory(dto);
  }

  @Post('import')
  @Roles('owner', 'manager')
  importMenus(@Body() dto: ImportMenusDto) {
    return this.menusService.importMenus(dto);
  }

  @Get()
  findAllMenus(@Query('includeInactive') includeInactive?: string) {
    return this.menusService.findAllMenus(includeInactive === 'true');
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.menusService.findMenuById(id);
  }

  @Post()
  @Roles('owner', 'manager')
  createMenu(@Body() dto: CreateMenuDto) {
    return this.menusService.createMenu(dto);
  }

  @Patch(':id')
  @Roles('owner', 'manager')
  updateMenu(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMenuDto,
  ) {
    return this.menusService.updateMenu(id, dto);
  }
}
