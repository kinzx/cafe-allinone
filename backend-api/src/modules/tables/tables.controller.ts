import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateTableDto, UpdateTableDto } from './dto/manage-table.dto';
import { UpdateTableStatusDto } from './dto/update-table-status.dto';
import { TablesService } from './tables.service';

@Controller('pos/tables')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TablesController {
  constructor(private readonly tablesService: TablesService) {}

  @Get()
  findAll() {
    return this.tablesService.findAllTables();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.tablesService.findById(id);
  }

  @Post()
  @Roles('owner', 'manager')
  create(@Body() dto: CreateTableDto) {
    return this.tablesService.createTable(dto);
  }

  @Patch(':id')
  @Roles('owner', 'manager')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateTableDto) {
    return this.tablesService.updateTable(id, dto);
  }

  @Delete(':id')
  @Roles('owner', 'manager')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.tablesService.removeTable(id);
  }

  @Patch(':id/status')
  @Roles('owner', 'manager', 'kasir', 'barista')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTableStatusDto,
  ) {
    return this.tablesService.updateStatus(id, dto.status);
  }

  @Post(':id/qr/regenerate')
  @Roles('owner', 'manager')
  regenerateQr(@Param('id', ParseUUIDPipe) id: string) {
    return this.tablesService.regenerateQrToken(id);
  }
}
