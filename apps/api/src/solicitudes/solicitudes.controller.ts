import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { User } from '@prisma/client';
import { SolicitudesService } from './solicitudes.service';
import { UpdateSolicitudDto } from './dto/update-solicitud.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuditService } from '../audit/audit.service';

/** Solo el rol root puede ver y gestionar las solicitudes. */
function assertRoot(user: User) {
  if (user.role !== 'root') {
    throw new ForbiddenException(
      'Solo el rol root puede ver las solicitudes',
    );
  }
}

@Controller('solicitudes')
@UseGuards(JwtAuthGuard)
export class SolicitudesController {
  constructor(
    private readonly solicitudesService: SolicitudesService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Query('estado') estado?: string,
    @Query('search') search?: string,
  ) {
    assertRoot(user);
    return this.solicitudesService.findAll(user.storeId, { estado, search });
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    assertRoot(user);
    return this.solicitudesService.findOne(id, user.storeId);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSolicitudDto,
    @CurrentUser() user: User,
  ) {
    assertRoot(user);
    const solicitud = await this.solicitudesService.update(
      id,
      user.storeId,
      dto,
    );
    await this.audit.log({
      storeId: user.storeId,
      actorId: user.id,
      actorName: user.name,
      action: 'solicitud.actualizada',
      entity: 'Solicitud',
      entityId: id,
      details: { estado: solicitud.estado },
    });
    return solicitud;
  }

  @Post(':id/cotizacion')
  async createQuote(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    assertRoot(user);
    const quote = await this.solicitudesService.createQuote(
      id,
      user.storeId,
      user.name,
    );
    await this.audit.log({
      storeId: user.storeId,
      actorId: user.id,
      actorName: user.name,
      action: 'solicitud.cotizada',
      entity: 'Solicitud',
      entityId: id,
      details: { numero: quote.number, total: quote.total },
    });
    return quote;
  }
}
