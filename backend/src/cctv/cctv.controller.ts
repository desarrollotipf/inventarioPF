import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, SistemasAccessGuard } from '../auth/jwt-auth.guard';
import { CctvService } from './cctv.service';

@UseGuards(JwtAuthGuard, SistemasAccessGuard)
@Controller('cctv')
export class CctvController {
  constructor(private readonly cctvService: CctvService) {}

  @Get('canales')
  getCanales(
    @Query('sedeTipo') sedeTipo?: string,
    @Query('sedeId') sedeId?: string,
    @Query('search') search?: string,
  ) {
    return this.cctvService.getCanales(
      sedeTipo,
      sedeId ? parseInt(sedeId, 10) : undefined,
      search,
    );
  }

  @Post('canales')
  createCanal(@Body() dto: any) {
    return this.cctvService.createCanal(dto);
  }

  @Put('canales/:id')
  updateCanal(@Param('id') id: string, @Body() dto: any) {
    return this.cctvService.updateCanal(parseInt(id, 10), dto);
  }

  @Delete('canales/:id')
  deleteCanalDirect(@Param('id') id: string) {
    return this.cctvService.deleteCanal(parseInt(id, 10));
  }

  @Get('sede/:sedeId')
  getCircuitoBySede(@Param('sedeId') sedeId: string) {
    return this.cctvService.getCircuitoBySede(parseInt(sedeId, 10));
  }

  @Post('sede/:sedeId/canal')
  createOrUpdateCanal(@Param('sedeId') sedeId: string, @Body() dto: any) {
    return this.cctvService.createOrUpdateCanal(parseInt(sedeId, 10), dto);
  }

  @Delete('canal/:id')
  deleteCanal(@Param('id') id: string) {
    return this.cctvService.deleteCanal(parseInt(id, 10));
  }
}

