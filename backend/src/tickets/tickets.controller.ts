import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { AuthenticatedUser, JwtAuthGuard, SistemasAccessGuard } from '../auth/jwt-auth.guard';
import { TicketsService } from './tickets.service';
import { TicketNotificationsService } from './ticket-notifications.service';
import { CreateInternalTicketDto, CreatePublicTicketDto } from './dto/create-ticket.dto';
import {
  AddInternalMessageDto,
  AddPublicMessageDto,
  ConfirmOrReopenPublicDto,
  FilterTicketsDto,
  UpdateTicketGestionDto,
} from './dto/update-ticket.dto';

@ApiTags('Mesa de Ayuda y Solicitudes TI')
@Controller('tickets')
export class TicketsController {
  constructor(
    private readonly ticketsService: TicketsService,
    private readonly ticketNotifications: TicketNotificationsService,
    private readonly jwtService: JwtService,
  ) {}

  private async extractOptionalUser(req: any): Promise<AuthenticatedUser | null> {
    const authHeader: string | undefined = req?.headers?.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    try {
      const payload = await this.jwtService.verifyAsync(authHeader.slice(7).trim());
      return {
        id: payload.sub,
        correo: payload.correo,
        nombre: payload.nombre,
        rol: payload.rol,
        acceso_completo: Boolean(payload.acceso_completo),
        portal_rol: payload.portal_rol ?? null,
        area: payload.area ?? null,
      };
    } catch {
      return null;
    }
  }

  // ==================== RUTAS PÚBLICAS (PORTAL DE SOLICITUDES) ====================

  @Get('publico/sedes')
  getPublicSedes() {
    return this.ticketsService.getPublicSedes();
  }

  @Get('publico/activos')
  getActivosPorSede(@Query('sede_id') sedeId?: string) {
    return this.ticketsService.getActivosPorSede(sedeId ? parseInt(sedeId, 10) : 0);
  }

  @Post('publico')
  async createPublic(@Body() dto: CreatePublicTicketDto, @Req() req: any) {
    const actorUser = await this.extractOptionalUser(req);
    return this.ticketsService.createPublic(dto, actorUser);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('mis-solicitudes')
  getMisSolicitudes(@Req() req: any) {
    return this.ticketsService.getMisSolicitudes(req.user);
  }

  @Get('publico/consultar')
  searchPublic(@Query('q') q: string) {
    return this.ticketsService.searchPublicByContacto(q);
  }

  @Get('publico/seguimiento/:codigo')
  trackPublic(@Param('codigo') codigo: string) {
    return this.ticketsService.trackPublicByCodigo(codigo);
  }

  @Post('publico/seguimiento/:codigo/mensajes')
  addPublicMessage(@Param('codigo') codigo: string, @Body() dto: AddPublicMessageDto) {
    return this.ticketsService.addPublicMessage(codigo, dto);
  }

  @Post('publico/seguimiento/:codigo/confirmacion')
  confirmOrReopenPublic(
    @Param('codigo') codigo: string,
    @Body() dto: ConfirmOrReopenPublicDto,
  ) {
    return this.ticketsService.confirmOrReopenPublic(codigo, dto);
  }

  @Post('publico/seguimiento/:codigo/notificaciones/leer')
  markPublicNotificationsRead(@Param('codigo') codigo: string) {
    return this.ticketNotifications.markPortalRead(codigo);
  }

  // ==================== RUTAS INTERNAS SUITE TI (PROTEGIDAS JWT + SISTEMAS) ====================

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Get('kpis')
  getKpis(@Req() req: any) {
    return this.ticketsService.getKpis(req.user?.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Get('tecnicos')
  getTecnicos() {
    return this.ticketsService.getTecnicos();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Get('areas')
  getAreas() {
    return this.ticketsService.getAreas();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Get()
  findAll(@Query() filters: FilterTicketsDto, @Req() req: any) {
    return this.ticketsService.findAll(filters, req.user?.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Post()
  createInternal(@Body() dto: CreateInternalTicketDto, @Req() req: any) {
    return this.ticketsService.createInternal(dto, req.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ticketsService.findOneInternal(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Post(':id/asignarme')
  assignToMe(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.ticketsService.assignToMe(id, req.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Patch(':id/gestion')
  updateGestion(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTicketGestionDto,
    @Req() req: any,
  ) {
    return this.ticketsService.updateGestion(id, dto, req.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Post(':id/mensajes')
  addInternalMessage(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddInternalMessageDto,
    @Req() req: any,
  ) {
    return this.ticketsService.addInternalMessage(id, dto, req.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, SistemasAccessGuard)
  @Post(':id/notificaciones/:notifId/reenviar')
  async resendNotification(
    @Param('id', ParseIntPipe) id: number,
    @Param('notifId', ParseIntPipe) notifId: number,
    @Req() req: any,
  ) {
    await this.ticketNotifications.resendNotification(id, notifId, req.user);
    return this.ticketsService.findOneInternal(id);
  }
}
