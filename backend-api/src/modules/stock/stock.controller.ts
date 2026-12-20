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
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  CreateIngredientDto,
  RecordStockMovementDto,
  UpdateIngredientDto,
  UpsertRecipeDto,
} from './dto/stock.dto';
import { StockService } from './stock.service';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get('ingredients')
  findAllIngredients(@Query('includeInactive') includeInactive?: string) {
    return this.stockService.findAllIngredients(includeInactive === 'true');
  }

  @Post('ingredients')
  @Roles('owner', 'manager')
  createIngredient(@Body() dto: CreateIngredientDto) {
    return this.stockService.createIngredient(dto);
  }

  @Patch('ingredients/:id')
  @Roles('owner', 'manager')
  updateIngredient(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIngredientDto,
  ) {
    return this.stockService.updateIngredient(id, dto);
  }

  @Post('ingredients/:id/movements')
  @Roles('owner', 'manager', 'barista')
  recordMovement(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordStockMovementDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.stockService.recordMovement(id, dto, user.id);
  }

  @Get('stock/alerts')
  findLowStockAlerts() {
    return this.stockService.findLowStockAlerts();
  }

  @Get('recipes/:menuId')
  findRecipesByMenu(@Param('menuId', ParseUUIDPipe) menuId: string) {
    return this.stockService.findRecipesByMenu(menuId);
  }

  @Post('recipes')
  @Roles('owner', 'manager')
  upsertRecipe(@Body() dto: UpsertRecipeDto) {
    return this.stockService.upsertRecipe(dto);
  }
}
