import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { KitsService } from '../kits/kits.service';
import { QuotesService } from '../quotes/quotes.service';
import type { SolicitudItem } from '../public/public.service';

@Injectable()
export class SolicitudesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kitsService: KitsService,
    private readonly quotesService: QuotesService,
  ) {}

  async findAll(
    storeId: string,
    opts?: { estado?: string; search?: string },
  ) {
    const where: Prisma.SolicitudWhereInput = { storeId };
    if (opts?.estado) {
      where.estado = opts.estado as Prisma.SolicitudWhereInput['estado'];
    }
    const search = opts?.search?.trim();
    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: 'insensitive' } },
        { telefono: { contains: search, mode: 'insensitive' } },
        { zona: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.solicitud.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async findOne(id: string, storeId: string) {
    const solicitud = await this.prisma.solicitud.findFirst({
      where: { id, storeId },
    });
    if (!solicitud) {
      throw new NotFoundException(`Solicitud ${id} no encontrada`);
    }
    return solicitud;
  }

  async update(
    id: string,
    storeId: string,
    data: { estado?: string; notas?: string },
  ) {
    const solicitud = await this.findOne(id, storeId);
    return this.prisma.solicitud.update({
      where: { id: solicitud.id },
      data: {
        ...(data.estado ? { estado: data.estado as never } : {}),
        ...(data.notas !== undefined ? { notas: data.notas } : {}),
      },
    });
  }

  /**
   * Convierte la solicitud del visitante en una cotización lista para editar:
   * los kits se expanden a sus productos y los equipos sueltos se resuelven
   * contra el catálogo maestro.
   */
  async createQuote(id: string, storeId: string, userName: string) {
    const solicitud = await this.findOne(id, storeId);
    const items = (solicitud.items ?? []) as unknown as SolicitudItem[];

    if (items.length === 0) {
      throw new BadRequestException(
        'La solicitud no tiene equipos seleccionados para cotizar',
      );
    }

    const quoteItems: Array<{
      productId?: number;
      fuente?: string;
      quantity: number;
      nombre?: string;
      sku?: string;
      precio?: number;
    }> = [];

    for (const item of items) {
      if (item.tipo === 'kit') {
        const kit = await this.kitsService.findOne(item.refId, storeId);
        for (const kitItem of kit.items) {
          quoteItems.push({
            productId: kitItem.productId ?? undefined,
            fuente: kitItem.fuente ?? undefined,
            quantity: kitItem.quantity * item.cantidad,
            nombre: kitItem.name,
            sku: kitItem.sku,
            precio: kitItem.unitPrice,
          });
        }
        continue;
      }

      if (!item.fuente || item.productId == null) {
        // Sin referencia al catálogo maestro: se cotiza como línea de servicio
        // con precio 0 para que el vendedor lo complete.
        quoteItems.push({
          quantity: item.cantidad,
          nombre: item.nombre,
          sku: item.sku ?? 'CONSULTA',
          precio: 0,
        });
        continue;
      }

      quoteItems.push({
        productId: item.productId,
        fuente: item.fuente,
        quantity: item.cantidad,
      });
    }

    if (quoteItems.length === 0) {
      throw new BadRequestException(
        'No se pudieron resolver los equipos de la solicitud',
      );
    }

    const quote = await this.quotesService.create(
      {
        clientName: solicitud.nombre,
        validDays: 7,
        items: quoteItems,
      },
      storeId,
      userName,
    );

    await this.prisma.solicitud.update({
      where: { id: solicitud.id },
      data: { estado: 'cotizada', quoteId: quote.id },
    });

    return quote;
  }
}
