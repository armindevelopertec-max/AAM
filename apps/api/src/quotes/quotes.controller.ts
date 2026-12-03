import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { User } from '@prisma/client';
import { QuotesService } from './quotes.service';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { UpdateQuoteStatusDto } from './dto/update-quote-status.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuditService } from '../audit/audit.service';

@Controller('quotes')
@UseGuards(JwtAuthGuard)
export class QuotesController {
  constructor(
    private readonly quotesService: QuotesService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  async create(
    @Body() createQuoteDto: CreateQuoteDto,
    @CurrentUser() user: User,
  ) {
    const quote = await this.quotesService.create(
      createQuoteDto,
      user.storeId,
      user.name,
      user.id,
    );
    await this.audit.log({
      storeId: user.storeId,
      actorId: user.id,
      actorName: user.name,
      action: 'cotizacion.creada',
      entity: 'Quote',
      entityId: quote.id,
      details: { numero: quote.number, total: quote.total },
    });
    return quote;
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
    return this.quotesService.findAll(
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
    return this.quotesService.findOne(id, user.storeId, user);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() updateQuoteStatusDto: UpdateQuoteStatusDto,
    @CurrentUser() user: User,
  ) {
    return this.quotesService.updateStatus(
      id,
      updateQuoteStatusDto.status,
      user.storeId,
      user,
    );
  }

  @Post(':id/convert')
  async convertToSale(@Param('id') id: string, @CurrentUser() user: User) {
    const result = await this.quotesService.convertToSale(
      id,
      user.storeId,
      user.name,
      user,
    );
    await this.audit.log({
      storeId: user.storeId,
      actorId: user.id,
      actorName: user.name,
      action: 'cotizacion.convertida',
      entity: 'Quote',
      entityId: id,
      details: {
        ventaId: result.sale.id,
        numeroVenta: result.sale.number,
        total: result.sale.total,
      },
    });
    return result;
  }

  @Post(':id/pdf')
  generatePdf(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('theme') theme?: string,
  ) {
    return this.quotesService.generatePdf(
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
      await this.quotesService.generatePdf(id, user.storeId, t, user);
      const { buffer, contentType } = await this.quotesService.getQuotePdf(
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
      await this.quotesService.generatePdf(id, user.storeId, t, user);
      const image = await this.quotesService.getQuoteImage(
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
      const buffer = await this.quotesService.generateExcel(
        id,
        user.storeId,
        user,
      );
      const quote = await this.quotesService.findOne(id, user.storeId);
      res.set({
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${quote.number}.xlsx"`,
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
      const quote = await this.quotesService.findOne(id, user.storeId, user);
      const xml = await this.quotesService.generateXml(id, user.storeId, user);
      res.set({
        'Content-Type': 'application/xml',
        'Content-Disposition': `attachment; filename="${quote.number}.xml"`,
        'Cache-Control': 'no-store',
      });
      res.end(xml);
    } catch (err) {
      res.status(404).json({ error: 'XML no encontrado' });
    }
  }
}
