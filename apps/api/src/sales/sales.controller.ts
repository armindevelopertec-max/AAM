import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { User } from '@prisma/client';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuditService } from '../audit/audit.service';

@Controller('sales')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(
    private readonly salesService: SalesService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  async create(
    @Body() createSaleDto: CreateSaleDto,
    @CurrentUser() user: User,
  ) {
    const sale = await this.salesService.create(
      createSaleDto,
      user.storeId,
      user.name,
      user.id,
    );
    await this.audit.log({
      storeId: user.storeId,
      actorId: user.id,
      actorName: user.name,
      action: 'venta.creada',
      entity: 'Sale',
      entityId: sale.id,
      details: { numero: sale.number, total: sale.total },
    });
    return sale;
  }

  @Get()
  findAll(
    @CurrentUser() user: User,
    @Query() query: { page?: string; limit?: string; search?: string },
  ) {
    const page =
      query.page != null
        ? Math.max(1, parseInt(query.page, 10) || 1)
        : undefined;
    const limitRaw =
      query.limit != null ? parseInt(query.limit, 10) || 10 : undefined;
    const limit =
      limitRaw != null ? Math.min(100, Math.max(1, limitRaw)) : undefined;
    return this.salesService.findAll(
      user.storeId,
      {
        ...(page != null ? { page } : {}),
        ...(page != null && limit != null ? { limit } : {}),
        search: query.search,
      },
      user,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.salesService.findOne(id, user.storeId, user);
  }

  @Post(':id/pdf')
  generatePdf(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('theme') theme?: string,
  ) {
    return this.salesService.generatePdf(
      id,
      user.storeId,
      theme === 'light' ? 'light' : 'dark',
      user,
    );
  }

  @Get(':id/pdf')
  async downloadPdf(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('theme') theme: string | undefined,
    @Res() res: Response,
  ) {
    try {
      const t = theme === 'light' ? 'light' : 'dark';
      await this.salesService.generatePdf(id, user.storeId, t, user);
      const { buffer, contentType } = await this.salesService.getSalePdf(
        id,
        user.storeId,
        user,
      );
      res.set({
        'Content-Type': contentType,
        'Content-Disposition': 'inline',
        'Cache-Control': 'no-store',
      });
      res.end(buffer);
    } catch (err) {
      res.status(404).json({ error: 'PDF no encontrado' });
    }
  }

  @Get(':id/image')
  async downloadImage(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('format') format: string | undefined,
    @Query('theme') theme: string | undefined,
    @Res() res: Response,
  ) {
    try {
      const t = theme === 'light' ? 'light' : 'dark';
      await this.salesService.generatePdf(id, user.storeId, t, user);
      const image = await this.salesService.getSaleImage(
        id,
        user.storeId,
        format === 'png' ? 'png' : 'jpeg',
        t,
        user,
      );
      const ext = image.contentType === 'image/png' ? 'png' : 'jpg';
      res.set({
        'Content-Type': image.contentType,
        'Content-Disposition': `attachment; filename="${image.number}.${ext}"`,
        'Cache-Control': 'no-store',
      });
      res.end(image.buffer);
    } catch (err) {
      res.status(404).json({ error: 'Imagen no generada' });
    }
  }

  @Get(':id/excel')
  async downloadExcel(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Res() res: Response,
  ) {
    try {
      const buffer = await this.salesService.generateExcel(
        id,
        user.storeId,
        user,
      );
      const sale = await this.salesService.findOne(id, user.storeId);
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${sale.number}.xlsx"`,
        'Cache-Control': 'no-store',
      });
      res.end(buffer);
    } catch (err) {
      res.status(404).json({ error: 'Excel no encontrado' });
    }
  }

  @Get(':id/xml')
  async downloadXml(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Res() res: Response,
  ) {
    try {
      const sale = await this.salesService.findOne(id, user.storeId, user);
      const xml = await this.salesService.generateXml(id, user.storeId, user);
      res.set({
        'Content-Type': 'application/xml',
        'Content-Disposition': `attachment; filename="${sale.number}.xml"`,
        'Cache-Control': 'no-store',
      });
      res.end(xml);
    } catch (err) {
      res.status(404).json({ error: 'XML no encontrado' });
    }
  }
}
