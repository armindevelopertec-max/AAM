import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, QuoteStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SalesService } from '../sales/sales.service';
import { PdfService } from '../pdf/pdf.service';
import { FilesService } from '../files/files.service';
import { VentaService } from '../venta/venta.service';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { PENDING_STATUSES } from './quote-statuses';
import { generateDocumentCode } from '../common/document-code';
import { documentScope, type DocumentOwner } from '../common/document-owner';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require('sharp');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const XLSX = require('xlsx');

@Injectable()
export class QuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly salesService: SalesService,
    private readonly pdfService: PdfService,
    private readonly files: FilesService,
    private readonly venta: VentaService,
  ) {}

  async create(
    createQuoteDto: CreateQuoteDto,
    storeId: string,
    createdByName?: string,
    createdById?: string | null,
  ) {
    if (!createQuoteDto.items || createQuoteDto.items.length === 0) {
      throw new BadRequestException(
        'La cotización debe incluir al menos un producto',
      );
    }

    const discount = createQuoteDto.discount ?? 0;
    const validDays = createQuoteDto.validDays ?? 7;

    const items: Prisma.QuoteItemUncheckedCreateWithoutQuoteInput[] = [];
    let subtotal = 0;

    for (const item of createQuoteDto.items) {
      if (item.quantity <= 0) {
        throw new BadRequestException(`La cantidad debe ser mayor a cero`);
      }

      if (!item.fuente) {
        // Línea de servicio (no está en el catálogo maestro)
        if (item.precio == null) {
          throw new BadRequestException(
            'Las líneas de servicio deben incluir un precio',
          );
        }
        const unitPrice = item.precio;
        const lineSubtotal = unitPrice * item.quantity;
        subtotal += lineSubtotal;
        items.push({
          productId: null,
          fuente: null,
          name: item.nombre ?? 'Servicio',
          sku: item.sku ?? 'SERVICIO',
          quantity: item.quantity,
          unitPrice,
          originalPrice: unitPrice,
          precioProveedor: 0,
          subtotal: lineSubtotal,
        });
        continue;
      }

      if (item.productId == null) {
        throw new BadRequestException('Falta el código de producto');
      }
      const product = await this.venta.findSellableOrThrow(
        item.fuente,
        item.productId,
      );
      const d = product.datosCrudos;
      const catalogPrice = this.precioVentaDe(d);
      if (catalogPrice == null) {
        throw new BadRequestException(
          `El producto ${d.nombre} no tiene precio definido en el catálogo`,
        );
      }
      const unitPrice = item.precio != null ? item.precio : catalogPrice;
      const originalPrice =
        d.unidad === 'metro' &&
        typeof d.precioMetro === 'number' &&
        d.precioMetro > 0
          ? d.precioMetro
          : typeof d.precioRegular === 'number' && d.precioRegular > 0
            ? d.precioRegular
            : unitPrice;
      const lineSubtotal = unitPrice * item.quantity;
      subtotal += lineSubtotal;

      items.push({
        productId: d.idExterno,
        fuente: product.fuente,
        name: d.nombre,
        sku: d.sku,
        quantity: item.quantity,
        unitPrice,
        originalPrice,
        // Snapshot del precio de proveedor del catálogo al momento de cotizar
        precioProveedor:
          typeof d.precioProveedor === 'number' ? d.precioProveedor : 0,
        subtotal: lineSubtotal,
      });
    }

    if (discount < 0) {
      throw new BadRequestException('El descuento no puede ser negativo');
    }

    let clientName = 'Cliente general';
    if (createQuoteDto.clientId != null) {
      const client = await this.prisma.client.findFirst({
        where: { id: createQuoteDto.clientId, storeId },
      });
      if (client) {
        clientName = client.name;
      } else if (createQuoteDto.clientName) {
        clientName = createQuoteDto.clientName;
      }
    } else if (createQuoteDto.clientName) {
      clientName = createQuoteDto.clientName;
    }

    const seq = await this.prisma.sequence.upsert({
      where: { storeId_name: { storeId, name: 'quote' } },
      create: { storeId, name: 'quote', value: 1 },
      update: { value: { increment: 1 } },
    });
    const number = `C-${String(seq.value).padStart(4, '0')}`;

    const folioSeq = await this.prisma.sequence.upsert({
      where: { storeId_name: { storeId, name: 'folio' } },
      create: { storeId, name: 'folio', value: 100000 },
      update: { value: { increment: 1 } },
    });
    const followNumber = folioSeq.value;

    const createdAt = new Date();
    const expiresAt = new Date(createdAt);
    expiresAt.setDate(expiresAt.getDate() + validDays);

    // Código corto para el cliente. Se reintenta por si acaso colisiona.
    let code = generateDocumentCode();
    for (let i = 0; i < 5; i++) {
      const exists = await this.prisma.quote.findFirst({
        where: { storeId, code },
        select: { id: true },
      });
      if (!exists) break;
      code = generateDocumentCode();
    }

    const quote = await this.prisma.quote.create({
      data: {
        storeId,
        number,
        followNumber,
        code,
        clientId: createQuoteDto.clientId ?? null,
        clientName,
        createdBy: createdByName ?? null,
        createdById: createdById ?? null,
        subtotal,
        discount,
        total: subtotal,
        validDays,
        expiresAt,
        items: { create: items },
      },
      include: { items: true },
    });

    return this.withEffectiveStatus(quote);
  }

  async findAll(
    storeId: string,
    opts?: { page?: number; limit?: number; search?: string },
    owner?: DocumentOwner | null,
  ) {
    const page = opts?.page;
    const limit = opts?.limit;

    const search = opts?.search?.trim();
    const where: Prisma.QuoteWhereInput = {
      storeId,
      ...documentScope(owner),
    };
    if (search) {
      const folioNum = /^\d+$/.test(search) ? Number(search) : null;
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { number: { contains: search, mode: 'insensitive' } },
        { clientName: { contains: search, mode: 'insensitive' } },
        ...(folioNum != null ? [{ followNumber: folioNum }] : []),
      ];
    }

    if (page == null || limit == null) {
      const quotes = await this.prisma.quote.findMany({
        where,
        orderBy: { id: 'desc' },
        include: { items: true },
      });
      return quotes.map((quote) => this.withEffectiveStatus(quote));
    }

    const [total, quotes] = await Promise.all([
      this.prisma.quote.count({ where }),
      this.prisma.quote.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { items: true },
      }),
    ]);

    return {
      items: quotes.map((quote) => this.withEffectiveStatus(quote)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(
    id: string,
    storeId: string,
    owner?: DocumentOwner | null,
  ) {
    const quote = await this.prisma.quote.findFirst({
      where: { id, storeId, ...documentScope(owner) },
      include: { items: true },
    });
    if (!quote) {
      throw new NotFoundException(`Cotización ${id} no encontrada`);
    }
    return this.withEffectiveStatus(quote);
  }

  async updateStatus(
    id: string,
    status: QuoteStatus,
    storeId: string,
    owner?: DocumentOwner | null,
  ) {
    const quote = await this.findOne(id, storeId, owner);
    const updated = await this.prisma.quote.update({
      where: { id: quote.id },
      data: { status },
      include: { items: true },
    });
    return this.withEffectiveStatus(updated);
  }

  async convertToSale(
    id: string,
    storeId: string,
    createdByName?: string,
    owner?: DocumentOwner | null,
  ) {
    const quote = await this.findOne(id, storeId, owner);

    if (
      quote.status === 'aceptada' ||
      quote.status === 'vencida' ||
      quote.status === 'perdida'
    ) {
      throw new BadRequestException(
        `La cotización ${quote.number} no puede convertirse en venta (estado: ${quote.status})`,
      );
    }

    const sale = await this.salesService.create(
      {
        clientId: quote.clientId ?? undefined,
        discount: 0,
        items: quote.items.map((item) => ({
          productId: item.productId ?? undefined,
          fuente: item.fuente ?? undefined,
          quantity: item.quantity,
          precio: item.unitPrice,
          ...(item.fuente ? {} : { nombre: item.name, sku: item.sku }),
        })),
      },
      storeId,
      createdByName,
      owner?.id ?? null,
    );

    const updatedQuote = await this.prisma.quote.update({
      where: { id: quote.id },
      data: { status: 'aceptada' },
      include: { items: true },
    });

    return { sale, quote: this.withEffectiveStatus(updatedQuote) };
  }

  async generatePdf(
    id: string,
    storeId: string,
    theme?: "light" | "dark",
    owner?: DocumentOwner | null,
  ) {
    const quote = await this.findOne(id, storeId, owner);

    const imageDataCaches = new Map<string, string | null>();
    for (const item of quote.items) {
      if (item.productId == null) {
        imageDataCaches.set(`${item.fuente}:${item.productId}`, null);
        continue;
      }
      const key = `${item.fuente}:${item.productId}`;
      try {
        const product = await this.venta.findSellable(
          item.fuente ?? undefined,
          item.productId,
        );
        const imagen = product?.imagenesDescargadas?.[0];
        if (!product || !imagen) {
          imageDataCaches.set(key, null);
          continue;
        }
        const { body } = await this.files.getObject(imagen.key);
        let imageBuffer = body;
        try {
          imageBuffer = await sharp(body)
            .resize({ width: 144 })
            .png()
            .toBuffer();
        } catch {
          // si la conversión falla, se usa el buffer original
        }
        imageDataCaches.set(
          key,
          `data:image/png;base64,${imageBuffer.toString('base64')}`,
        );
      } catch {
        imageDataCaches.set(key, null);
      }
    }

    const pdfBuffer = await this.pdfService.generateQuotePdf({
      number: quote.number,
      followNumber: quote.followNumber,
      code: quote.code,
      clientId: quote.clientId,
      clientName: quote.clientName,
      createdBy: quote.createdBy,
      items: quote.items.map((item) => ({
        name: item.name,
        sku: item.sku,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        originalPrice: item.originalPrice,
        subtotal: item.subtotal,
        imageDataUri:
          imageDataCaches.get(`${item.fuente}:${item.productId}`) ?? null,
      })),
      subtotal: quote.subtotal,
      discount: quote.discount,
      total: quote.total,
      validDays: quote.validDays,
      expiresAt: quote.expiresAt,
      createdAt: quote.createdAt,
    }, theme ? { theme } : undefined);

    const key = await this.pdfService.uploadQuotePdf(quote.number, pdfBuffer);

    return { key, quoteNumber: quote.number };
  }

  async getQuotePdf(
    id: string,
    storeId: string,
    owner?: DocumentOwner | null,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const quote = await this.findOne(id, storeId, owner);
    const key = `pdfs/quotes/${quote.number}.pdf`;
    return this.pdfService.getQuotePdfBuffer(key);
  }

  async getQuoteImage(
    id: string,
    storeId: string,
    format: 'png' | 'jpeg' = 'jpeg',
    theme?: 'light' | 'dark',
    owner?: DocumentOwner | null,
  ): Promise<{ buffer: Buffer; contentType: string; number: string }> {
    const quote = await this.findOne(id, storeId, owner);
    const { buffer } = await this.getQuotePdf(id, storeId);
    const image = await this.pdfService.pdfToImage(buffer, { format });
    return { ...image, number: quote.number };
  }

  private withEffectiveStatus<
    T extends { status: QuoteStatus; expiresAt: Date },
  >(quote: T): T {
    const isPending = PENDING_STATUSES.includes(quote.status);
    if (isPending && quote.expiresAt.getTime() < Date.now()) {
      return { ...quote, status: 'vencida' };
    }
    return quote;
  }

  private precioVentaDe(d: {
    precioOferta?: number | null;
    precioRegular?: number | null;
    precioMetro?: number | null;
    unidad?: string | null;
  }): number | null {
    // Producto vendido por metro (cable/rollo): el precio es por metro.
    if (
      d.unidad === 'metro' &&
      typeof d.precioMetro === 'number' &&
      d.precioMetro > 0
    ) {
      return d.precioMetro;
    }
    if (typeof d.precioOferta === 'number' && d.precioOferta > 0) {
      return d.precioOferta;
    }
    if (typeof d.precioRegular === 'number') {
      return d.precioRegular;
    }
    return null;
  }

  async generateExcel(
    id: string,
    storeId: string,
    owner?: DocumentOwner | null,
  ): Promise<Buffer> {
    const quote = await this.findOne(id, storeId, owner);
    const data: any[] = [
      {
        '#': '',
        'SKU': 'Cotización N°',
        'Producto': quote.code ?? String(quote.followNumber ?? quote.number),
        'Cantidad': '',
        'P. Unitario': 'Cliente:',
        'Subtotal': quote.clientName,
      },
      ...quote.items.map((item, index) => ({
        '#': index + 1,
        'SKU': item.sku,
        'Producto': item.name,
        'Cantidad': item.quantity,
        'P. Unitario': item.unitPrice,
        'Subtotal': item.subtotal,
      })),
    ];

    data.push({ '#': '', 'SKU': '', 'Producto': '', 'Cantidad': '', 'P. Unitario': 'Subtotal:', 'Subtotal': quote.subtotal });
    if (quote.discount > 0) {
      data.push({ '#': '', 'SKU': '', 'Producto': '', 'Cantidad': '', 'P. Unitario': 'Descuento:', 'Subtotal': -quote.discount });
    }
    data.push({ '#': '', 'SKU': '', 'Producto': '', 'Cantidad': '', 'P. Unitario': 'Total:', 'Subtotal': quote.total });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Cotizacion');
    ws['!cols'] = [
      { wch: 5 }, { wch: 18 }, { wch: 40 }, { wch: 10 },
      { wch: 15 }, { wch: 15 },
    ];
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return buffer as Buffer;
  }

  async generateXml(
    id: string,
    storeId: string,
    owner?: DocumentOwner | null,
  ): Promise<string> {
    const quote = await this.findOne(id, storeId, owner);
    return this.generateXmlBase(quote);
  }

  private generateXmlBase(quote: Awaited<ReturnType<typeof this.findOne>>): string {
    let itemsXml = '';
    for (const item of quote.items) {
      itemsXml += `
      <item>
        <sku>${this.escapeXml(item.sku)}</sku>
        <name>${this.escapeXml(item.name)}</name>
        <quantity>${item.quantity}</quantity>
        <unitPrice>${item.unitPrice}</unitPrice>
        <subtotal>${item.subtotal}</subtotal>
      </item>`;
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<quote>
  <code>${this.escapeXml(quote.code ?? String(quote.followNumber ?? quote.number))}</code>
  <clientName>${this.escapeXml(quote.clientName)}</clientName>
  <createdBy>${this.escapeXml(quote.createdBy ?? '')}</createdBy>
  <createdAt>${quote.createdAt.toISOString()}</createdAt>
  <validDays>${quote.validDays}</validDays>
  <expiresAt>${quote.expiresAt.toISOString()}</expiresAt>
  <status>${quote.status}</status>
  <items>${itemsXml}
  </items>
  <subtotal>${quote.subtotal}</subtotal>
  <discount>${quote.discount}</discount>
  <total>${quote.total}</total>
</quote>`;
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
