import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as vm from 'vm';
import type {
  TDocumentDefinitions,
  Content,
  TableCell,
} from 'pdfmake/interfaces.js';
import { FilesService } from '../files/files.service';
import { INSTALL_WRENCH_PNG } from './install-wrench';
import { BRAND_ICONO_SVG, BRAND_NOMBRE_SVG } from './brand-logos';
import sharp from 'sharp';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfMake = require('pdfmake') as {
  virtualfs: {
    writeFileSync: (path: string, data: Buffer) => void;
  };
  setFonts: (fonts: Record<string, unknown>) => void;
  createPdf: (
    doc: TDocumentDefinitions,
    options?: Record<string, unknown>,
  ) => {
    getBuffer(): Promise<ArrayBuffer>;
  };
};

/**
 * Variante del header del PDF.
 *
 * El header se invierte según el tema de la web desde la que se descargó:
 * - tema oscuro -> franja negra con texto claro (diseño original)
 * - tema claro  -> fondo blanco con texto oscuro y el logo en negro
 *
 * El resto del documento (cuerpo, tabla, importes) es igual en ambos casos.
 */
@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);

  constructor(private readonly files: FilesService) {
    this.initFonts();
  }

  private brandCache: {
    whiteLockup: string;
    darkLockup: string;
  } | null = null;

  /**
   * Rasteriza los logos de marca (SVG) a PNG data-uri listos para pdfmake.
   *
   * El ícono y el wordmark se componen en una sola imagen ("lockup") para
   * garantizar un espaciado consistente entre ambos, igual que en la web.
   */
  private async brandAssets(): Promise<{
    whiteLockup: string;
    darkLockup: string;
  }> {
    if (this.brandCache) return this.brandCache;

    const alto = 240;
    const gap = 260;

    const buildLockup = async (color: string): Promise<string> => {
      // .trim() quita el padding transparente del viewBox para que el
      // espaciado entre ícono y wordmark sea uniforme.
      const nombre = await sharp(
        Buffer.from(BRAND_NOMBRE_SVG.replace(/currentColor/g, color)),
        { density: 400 },
      )
        .trim()
        .resize({ height: alto })
        .png()
        .toBuffer();
      const icono = await sharp(
        Buffer.from(BRAND_ICONO_SVG.replace(/currentColor/g, color)),
        { density: 400 },
      )
        .trim()
        .resize({ height: alto })
        .png()
        .toBuffer();

      const nMeta = await sharp(nombre).metadata();
      const iMeta = await sharp(icono).metadata();
      const wNombre = nMeta.width ?? alto * 6;
      const wIcono = iMeta.width ?? alto;
      const width = wIcono + gap + wNombre;

      const composed = await sharp({
        create: {
          width,
          height: alto,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .composite([
          { input: icono, left: 0, top: 0 },
          { input: nombre, left: wIcono + gap, top: 0 },
        ])
        .png()
        .toBuffer();

      return `data:image/png;base64,${composed.toString('base64')}`;
    };

    const [whiteLockup, darkLockup] = await Promise.all([
      buildLockup('#ffffff'),
      buildLockup('#111111'),
    ]);

    this.brandCache = { whiteLockup, darkLockup };
    return this.brandCache;
  }

  private initFonts() {
    const fontPath = require.resolve('pdfmake/build/vfs_fonts');
    const fontContent = fs.readFileSync(fontPath, 'utf8');
    const sandbox: Record<string, unknown> = {};
    vm.runInNewContext(fontContent, sandbox);

    const vfs = sandbox.vfs as Record<string, string>;
    Object.entries(vfs).forEach(([name, data]) => {
      pdfMake.virtualfs.writeFileSync('/' + name, Buffer.from(data, 'base64'));
    });

    pdfMake.setFonts({
      Roboto: {
        normal: '/Roboto-Regular.ttf',
        bold: '/Roboto-Medium.ttf',
        italics: '/Roboto-Italic.ttf',
        bolditalics: '/Roboto-MediumItalic.ttf',
      },
    });

    this.logger.log('PDF fonts loaded');
  }

  async generateQuotePdf(
    quote: {
      number: string;
      /** Folio secuencial por tienda (100000, 100001, ...). */
      followNumber?: number | null;
      /** Código corto alfanumérico que ve el cliente (ej: "xcvg45"). */
      code?: string | null;
      clientId: string | null;
      clientName: string;
      createdBy: string | null;
      items: Array<{
        name: string;
        sku: string;
        quantity: number;
        unitPrice: number;
        originalPrice: number;
        subtotal: number;
        imageDataUri?: string | null;
      }>;
      subtotal: number;
      discount: number;
      total: number;
      validDays: number;
      expiresAt: Date;
      createdAt: Date;
    },
    opts?: {
      label?: string;
      footerNote?: string;
      showExpiry?: boolean;
      /** Tema de la web: "dark" (franja negra) o "light" (header claro). */
      theme?: "light" | "dark";
    },
  ): Promise<Buffer> {
    const storeName = process.env.STORE_NAME ?? 'SEGTECAM';
    const storeSubtitle =
      process.env.STORE_SUBTITLE ?? 'Distribuidor Autorizado';
    const storePhone = process.env.STORE_PHONE ?? '';

    const hasInstall = quote.items.some(
      (i) => i.sku === 'SERVICIO' || i.name.toLowerCase().includes('instalaci'),
    );
    const installItem = quote.items.find(
      (i) => i.sku === 'SERVICIO' || i.name.toLowerCase().includes('instalaci'),
    );

    // Código corto y estable que el cliente puede dictar (ej: "xcvg45").
    // Antes se generaba un número aleatorio en cada render, lo que hacía que
    // el "N° del PDF" cambiara cada vez y no se pudiera referenciar.
    const displayedCode = quote.code ?? quote.followNumber ?? quote.number;

    const accent = '#141414';
    const ink = '#111111';
    const inkSoft = '#555555';
    const labelGray = '#8f8f8f';
    const hairline = '#e4e4e4';

    // Paleta del header según el tema de la web (solo cambia el header).
    const useDarkHeader = (opts?.theme ?? "dark") === "dark";
    const palette = useDarkHeader
      ? {
          bg: "#141414",
          text: "#ffffff",
          muted: "#a5a5a5",
          faint: "#8f8f8f",
          rule: "#141414",
          logo: "light" as const,
        }
      : {
          bg: "#ffffff",
          text: "#111111",
          muted: "#555555",
          faint: "#8f8f8f",
          rule: "#111111",
          logo: "dark" as const,
        };

    const brand = await this.brandAssets();
    // Si el nombre configurado es SEGTECAM se usa el logo real (ícono + wordmark),
    // para cualquier otro nombre de tienda se mantiene el texto.
    const useBrandLogo = storeName.trim().toUpperCase() === 'SEGTECAM';
    const brandLogo =
      palette.logo === 'light' ? brand.whiteLockup : brand.darkLockup;

    const headerContent: Content[] = [
      {
        table: {
          widths: ['*', 'auto'],
          body: [
            [
              {
                stack: [
                  useBrandLogo
                    ? {
                        image: brandLogo,
                        width: 118,
                      }
                    : {
                        text: storeName.toUpperCase(),
                        fontSize: 17,
                        bold: true,
                        color: palette.text,
                        characterSpacing: 4,
                      },
                  {
                    text: storeSubtitle.toUpperCase(),
                    fontSize: 8,
                    color: palette.muted,
                    characterSpacing: 2,
                    margin: [0, 6, 0, 0] as [number, number, number, number],
                  },
                  ...(storePhone
                    ? [
                        {
                          text: 'TEL. ' + storePhone.toUpperCase(),
                          fontSize: 7.5,
                          color: palette.faint,
                          characterSpacing: 1.5,
                          margin: [0, 3, 0, 0] as [number, number, number, number],
                        },
                      ]
                    : []),
                ],
                alignment: 'left',
              },
              {
                text: [
                  {
                    text: opts?.label ?? 'COTIZACIÓN',
                    fontSize: 12,
                    bold: true,
                    color: palette.text,
                    characterSpacing: 3,
                    alignment: 'right',
                  },
                  {
                    text: '\nCode : ' + displayedCode,
                    fontSize: 8,
                    color: palette.muted,
                    characterSpacing: 2,
                    alignment: 'right',
                  },
                ],
                alignment: 'right',
              },
            ],
          ],
        },
        layout: {
          fillColor: () => palette.bg,
          paddingLeft: () => 20,
          paddingRight: () => 20,
          paddingTop: () => 16,
          paddingBottom: () => 16,
          // Con header claro se necesita una línea que lo separe del cuerpo.
          hLineWidth: (i: number, node: any) =>
            !useDarkHeader && i === node.table.body.length ? 1 : 0,
          hLineColor: () => palette.rule,
          vLineWidth: () => 0,
        },
        margin: [0, 0, 0, 18] as [number, number, number, number],
      },
    ];

    const infoRows: TableCell[][] = [];

    const hasRegisteredClient =
      quote.clientId != null &&
      (quote.clientName ?? '') !== '' &&
      (quote.clientName ?? '') !== 'Cliente general';

    if (hasRegisteredClient) {
      infoRows.push([
        {
          text: [
            {
              text: 'CLIENTE'.toUpperCase(),
              fontSize: 7.5,
              bold: true,
              color: labelGray,
              characterSpacing: 2,
            },
            {
              text: '   ' + (quote.clientName || '—'),
              fontSize: 10,
              color: ink,
            },
          ],
          colSpan: 2,
        },
        {},
      ]);
    }

    if (hasInstall && installItem && hasRegisteredClient) {
      const cleanName = String(installItem.name).replace(
        /\s*\(\d+\s*punto[s]?\)\s*$/i,
        '',
      );
      infoRows.push([
        {
          text: [
            {
              text: 'SERVICIO: '.toUpperCase(),
              fontSize: 7.5,
              bold: true,
              color: labelGray,
              characterSpacing: 2,
            },
            { text: cleanName, fontSize: 9, color: inkSoft },
            {
              text: `  ·  ${installItem.quantity} ${
                installItem.quantity === 1 ? 'punto' : 'puntos'
              }`,
              fontSize: 9,
              bold: true,
              color: ink,
            },
          ],
          colSpan: 2,
        },
        {},
      ]);
    }

    // Los bloques de EMISIÓN / VÁLIDA HASTA se eliminaron por pedido: el
    // bloque de información solo conserva CLIENTE y SERVICIO.
    const infoContent: Content[] =
      infoRows.length > 0
        ? [
            {
              table: {
                widths: ['*', 'auto'],
                body: infoRows,
              },
              layout: 'noBorders',
              margin: [0, 0, 0, 14] as [number, number, number, number],
            },
          ]
        : [];

    const headerRow: TableCell[] = [
      { text: 'IMAGEN', style: 'tableHeader', alignment: 'center' },
      { text: 'PRODUCTO', style: 'tableHeader' },
      { text: 'SKU', style: 'tableHeader' },
      { text: 'CANT.', style: 'tableHeader', alignment: 'center' },
      { text: 'P. UNITARIO', style: 'tableHeader', alignment: 'right' },
      { text: 'SUBTOTAL', style: 'tableHeader', alignment: 'right' },
    ];

    const bodyRows: TableCell[][] = [headerRow];
    quote.items.forEach((item) => {
      const isInstall =
        item.sku === 'SERVICIO' ||
        item.name.toLowerCase().includes('instalaci');
      const imageCell: TableCell = item.imageDataUri
        ? {
            image: item.imageDataUri,
            fit: [34, 34],
            alignment: 'center',
          }
        : isInstall
          ? {
              image: INSTALL_WRENCH_PNG,
              fit: [26, 26],
              alignment: 'center',
            }
          : { text: '', alignment: 'center' };
      bodyRows.push([
        imageCell,
        {
          text: item.name,
          fontSize: 9.5,
          color: isInstall ? inkSoft : ink,
          ...(isInstall ? { italics: true } : {}),
        },
        { text: item.sku ?? '', fontSize: 8, color: '#666666' },
        { text: String(item.quantity), fontSize: 9, alignment: 'center' },
        {
          text: this.formatMoney(item.unitPrice),
          fontSize: 9,
          alignment: 'right',
        },
        {
          text: this.formatMoney(item.subtotal),
          fontSize: 9.5,
          alignment: 'right',
          bold: true,
          color: ink,
        },
      ]);
    });

    const tableContent: Content[] = [
      {
        table: {
          headerRows: 1,
          widths: [46, '*', 60, 30, 64, 66],
          body: bodyRows,
        },
        layout: {
          hLineWidth: (i: number, node: any) =>
            i === 1 ? 1.2 : i > 1 && i < node.table.body.length ? 0.5 : 0,
          hLineColor: (i: number) => (i === 1 ? ink : hairline),
          vLineWidth: () => 0,
          paddingLeft: () => 4,
          paddingRight: () => 4,
          paddingTop: () => 6,
          paddingBottom: () => 6,
        },
        margin: [0, 0, 0, 16] as [number, number, number, number],
      },
    ];

    const summaryRows: TableCell[][] = [];

    summaryRows.push([
      {
        text: [
          {
            text: 'TOTAL  ',
            fontSize: 11,
            bold: true,
            color: ink,
            characterSpacing: 2,
          },
          {
            text: this.formatMoney(quote.total),
            fontSize: 15,
            bold: true,
            color: ink,
          },
        ],
        alignment: 'right',
        colSpan: 2,
      },
      {},
    ]);

    const summaryContent: Content[] = [
      {
        columns: [
          { width: '*', text: '' },
          {
            width: 'auto',
            table: { widths: ['auto', 'auto'], body: summaryRows },
            layout: 'noBorders',
          },
        ],
      },
      { text: '', margin: [0, 12, 0, 0] as [number, number, number, number] },
      // Nota al pie opcional (solo ventas). La nota de validez de la
      // cotización y la línea divisoria se eliminaron por pedido.
      ...(opts?.footerNote
        ? [
            {
              text: opts.footerNote,
              fontSize: 8,
              color: '#9c9c9c',
              alignment: 'center' as const,
              margin: [0, 8, 0, 0] as [number, number, number, number],
            },
          ]
        : []),
    ];

    const docDefinition: TDocumentDefinitions = {
      content: [
        ...headerContent,
        ...infoContent,
        ...tableContent,
        ...summaryContent,
      ],
      styles: {
        tableHeader: {
          fontSize: 7.5,
          bold: true,
          color: labelGray,
          characterSpacing: 1,
        },
      },
      defaultStyle: { fontSize: 10, color: ink },
      pageMargins: [30, 30, 30, 30] as [number, number, number, number],
    };

    const pdfDoc = pdfMake.createPdf(docDefinition);
    const buffer = await pdfDoc.getBuffer();
    return Buffer.from(buffer);
  }

  async generateSalePdf(sale: {
    number: string;
    /** Folio secuencial por tienda (100000, 100001, ...). */
    followNumber?: number | null;
    /** Código corto alfanumérico que ve el cliente (ej: "xcvg45"). */
    code?: string | null;
    clientId: string | null;
    clientName: string;
    createdBy: string | null;
    items: Array<{
      name: string;
      sku: string;
      quantity: number;
      unitPrice: number;
      originalPrice: number;
      subtotal: number;
      imageDataUri?: string | null;
    }>;
    subtotal: number;
    discount: number;
    total: number;
    createdAt: Date;
  }, theme?: "light" | "dark"): Promise<Buffer> {
    return this.generateQuotePdf(
      {
        ...sale,
        validDays: 0,
        expiresAt: sale.createdAt,
      },
      {
        label: 'RECIBO DE VENTA',
        showExpiry: false,
        footerNote:
          '¡Gracias por su compra! Esta es su constancia de venta realizada.',
        ...(theme ? { theme } : {}),
      },
    );
  }

  /**
   * Convierte un PDF (buffer) a una imagen PNG/JPEG.
   * Si el PDF tiene varias páginas, se apilan verticalmente en una sola imagen.
   */
  async pdfToImage(
    pdfBuffer: Buffer,
    opts?: {
      format?: 'png' | 'jpeg';
      scale?: number;
      maxWidth?: number;
    },
  ): Promise<{ buffer: Buffer; contentType: string; pages: number }> {
    const format = opts?.format ?? 'jpeg';
    const scale = Math.min(Math.max(opts?.scale ?? 2, 0.5), 4);
    const maxWidth = opts?.maxWidth ?? 1654; // ~A4 a 200 DPI

    // pdf-to-img es ESM puro: se carga de forma dinámica
    const { pdf } = (await import('pdf-to-img')) as {
      pdf: (
        input: Buffer,
        options?: Record<string, unknown>,
      ) => Promise<AsyncIterable<Buffer> & { length: number }>;
    };

    const pages: Buffer[] = [];
    const doc = await pdf(pdfBuffer, { scale });
    for await (const page of doc) {
      pages.push(page);
    }

    if (pages.length === 0) {
      throw new Error('El PDF no contiene páginas');
    }

    const buffers = await Promise.all(
      pages.map((p) =>
        sharp(p)
          .resize({ width: maxWidth, withoutEnlargement: true })
          .toBuffer(),
      ),
    );

    const meta = await sharp(buffers[0]).metadata();
    const width = meta.width ?? maxWidth;
    const gap = 20;
    const heights: number[] = [];
    for (const b of buffers) {
      const m = await sharp(b).metadata();
      heights.push(m.height ?? 0);
    }
    const height = heights.reduce((a, b) => a + b, 0) + gap * (buffers.length - 1);

    const composited = buffers.length === 1 ? buffers[0] : await sharp({
      create: {
        width,
        height,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .composite(
        buffers.map((b, i) => ({
          input: b,
          top: heights.slice(0, i).reduce((a, c) => a + c, 0) + gap * i,
          left: 0,
        })),
      )
      .png()
      .toBuffer();

    if (format === 'png') {
      return {
        buffer: await sharp(composited).png().toBuffer(),
        contentType: 'image/png',
        pages: buffers.length,
      };
    }

    return {
      buffer: await sharp(composited)
        .flatten({ background: { r: 255, g: 255, b: 255 } })
        .jpeg({ quality: 90 })
        .toBuffer(),
      contentType: 'image/jpeg',
      pages: buffers.length,
    };
  }

  async uploadQuotePdf(
    quoteNumber: string,
    pdfBuffer: Buffer,
  ): Promise<string> {
    const key = `pdfs/quotes/${quoteNumber}.pdf`;
    await this.files.uploadObject(key, pdfBuffer, 'application/pdf');
    return key;
  }

  async getQuotePdfUrl(key: string): Promise<string> {
    return this.files.getSignedUrl(key, 3600);
  }

  async getQuotePdfBuffer(
    key: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const data = await this.files.getObject(key);
    return { buffer: data.body, contentType: data.contentType };
  }

  private formatMoney(value: number): string {
    // Sin centavos cuando el importe es entero (Bs 200 en vez de Bs 200,00),
    // pero mostrando siempre los centavos cuando sí los hay (Bs 30,50).
    return new Intl.NumberFormat('es-BO', {
      style: 'currency',
      currency: 'BOB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }

  private formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('es-BO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }
}
