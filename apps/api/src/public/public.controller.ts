import { Controller, Get, Post, Body, HttpCode, HttpStatus, Param, Query } from '@nestjs/common';
import { PublicService } from './public.service';
import { Public } from '../auth/jwt-auth.guard';
import type { ContactFormInput } from './public.service';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';

@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Public()
  @Get('store')
  async getStoreInfo() {
    return this.publicService.getStoreInfo();
  }

  @Public()
  @Get('kits')
  async getPublicKits() {
    return this.publicService.getPublicKits();
  }

  @Public()
  @Get('kits/:id')
  async getPublicKit(@Param('id') id: string) {
    return this.publicService.getPublicKit(id);
  }

  /** Catálogo técnico público (sin precios). */
  @Public()
  @Get('catalogo')
  async getPublicCatalog(@Query('grupo') grupo?: string) {
    return this.publicService.getPublicCatalog(grupo);
  }

  /** Carrito de cotización: guarda la solicitud estructurada. */
  @Public()
  @Post('solicitudes')
  @HttpCode(HttpStatus.OK)
  async createSolicitud(@Body() dto: CreateSolicitudDto) {
    return this.publicService.createSolicitud(dto);
  }

  @Public()
  @Post('contact')
  @HttpCode(HttpStatus.OK)
  async submitContact(@Body() input: ContactFormInput) {
    return this.publicService.submitContactForm(input);
  }
}
