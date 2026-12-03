import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import {
  ScrapedProduct,
  ScrapedProductDocument,
} from '../mongo/schemas/scraped-product.schema';
import {
  ScrapingRun,
  ScrapingRunDocument,
} from '../mongo/schemas/scraping-run.schema';
import { FilesService } from '../files/files.service';
import { optimizeImage } from '../files/image-optimizer';
import { ImportToPostgresDto } from './dto/import-to-postgres.dto';
import { PatchPublicoDto } from './dto/patch-publico.dto';
import { PatchPrecioDto } from './dto/patch-precio.dto';
import { PatchProductoDto } from './dto/patch-product.dto';
import { CreateManualProductDto } from './dto/create-manual-product.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ScrapingService {
  private readonly logger = new Logger(ScrapingService.name);

  constructor(
    @InjectModel(ScrapedProduct.name)
    private readonly scrapedProductModel: Model<ScrapedProductDocument>,
    @InjectModel(ScrapingRun.name)
    private readonly scrapingRunModel: Model<ScrapingRunDocument>,
    private readonly files: FilesService,
    private readonly prisma: PrismaService,
  ) {}

  async saveScrapedProducts(input: {
    fuente: string;
    categoria: string;
    productos: Array<{
      id: number;
      url?: string;
      nombre: string;
      sku: string;
      precio_regular: number;
      precio_oferta: number;
      precio_metro?: number;
      unidad?: string;
      metros?: number;
      moneda: string;
      en_stock: boolean;
      stock_cantidad: number;
      stock_texto: string;
      marca: string;
      categorias: string[];
      tags: string[];
      descripcion_corta: string;
      descripcion_larga: string;
      imagenes: string[];
    }>;
  }) {
    const run = await this.scrapingRunModel.create({
      fuente: input.fuente,
      categoria: input.categoria,
      status: 'running',
      totalEncontrados: input.productos.length,
    });

    let nuevosGuardados = 0;
    let imagenesDescargadas = 0;

    for (const prod of input.productos) {
      const existing = await this.scrapedProductModel.findOne({
        'datosCrudos.idExterno': prod.id,
        fuente: input.fuente,
      });

      const historialEntry = {
        fecha: new Date(),
        precioRegular: prod.precio_regular,
        precioOferta: prod.precio_oferta,
      };

      if (existing) {
        existing.datosCrudos = {
          idExterno: prod.id,
          // si el usuario editó el nombre, se conserva al re-scrapear
          nombre: existing.datosCrudos.nombreEditado
            ? existing.datosCrudos.nombre
            : prod.nombre,
          nombreEditado: existing.datosCrudos.nombreEditado ?? false,
          sku: prod.sku,
          precioRegular: prod.precio_regular,
          precioOferta: prod.precio_oferta,
          // precioProveedor lo define el usuario, se conserva al re-scrapear
          precioProveedor: existing.datosCrudos.precioProveedor ?? 0,
          precioMetro: prod.precio_metro,
          unidad: prod.unidad,
          metros: prod.metros,
          moneda: prod.moneda,
          enStock: prod.en_stock,
          stockCantidad: prod.stock_cantidad,
          stockTexto: prod.stock_texto,
          marca: prod.marca,
          categorias: prod.categorias,
          tags: prod.tags,
          descripcionCorta: prod.descripcion_corta,
          descripcionLarga: prod.descripcion_larga,
        };
        existing.fechaScrape = new Date();
        existing.historialPrecios.push(historialEntry);
        await existing.save();
      } else {
        const downloadedImages = await this.downloadImages(
          prod.imagenes,
          input.fuente,
          prod.sku,
        );
        imagenesDescargadas += downloadedImages.length;

        await this.scrapedProductModel.create({
          fuente: input.fuente,
          categoriaScrape: input.categoria,
          fechaScrape: new Date(),
          urlOriginal: prod.url ?? '',
          datosCrudos: {
            idExterno: prod.id,
            nombre: prod.nombre,
            sku: prod.sku,
            precioRegular: prod.precio_regular,
            precioOferta: prod.precio_oferta,
            precioMetro: prod.precio_metro,
            unidad: prod.unidad,
            metros: prod.metros,
            moneda: prod.moneda,
            enStock: prod.en_stock,
            stockCantidad: prod.stock_cantidad,
            stockTexto: prod.stock_texto,
            marca: prod.marca,
            categorias: prod.categorias,
            tags: prod.tags,
            descripcionCorta: prod.descripcion_corta,
            descripcionLarga: prod.descripcion_larga,
          },
          imagenesDescargadas: downloadedImages,
          historialPrecios: [historialEntry],
        });
        nuevosGuardados++;
      }
    }

    await this.scrapingRunModel.findByIdAndUpdate(run._id, {
      status: 'completed',
      nuevosGuardados,
      imagenesDescargadas,
      finEn: new Date(),
    });

    return {
      runId: run.id,
      totalEncontrados: input.productos.length,
      nuevosGuardados,
      imagenesDescargadas,
    };
  }

  private async downloadImages(
    urls: string[],
    fuente: string,
    sku: string,
  ): Promise<{ key: string; originalUrl: string }[]> {
    const results: { key: string; originalUrl: string }[] = [];
    for (const url of urls) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const contentType = res.headers.get('content-type') ?? 'image/jpeg';
        const buffer = Buffer.from(await res.arrayBuffer());
        const optimized = await optimizeImage(buffer, contentType);
        const ext = optimized.ext;
        const key = `scraping/${fuente}/${sku}/${randomUUID()}.${ext}`;
        await this.files.uploadObject(
          key,
          optimized.buffer,
          optimized.contentType,
        );
        results.push({ key, originalUrl: url });
      } catch {
        this.logger.warn(`No se pudo descargar imagen: ${url}`);
      }
    }
    return results;
  }

  async findAll(query: {
    fuente?: string;
    categoria?: string;
    importado?: string;
    descartado?: string;
    conStock?: string;
    buscar?: string;
    page?: string;
    limit?: string;
  }) {
    const filter: Record<string, unknown> = {};

    if (query.conStock === 'true') {
      filter['datosCrudos.stockCantidad'] = { $type: 'number', $gt: 0 };
    }

    if (query.fuente) filter.fuente = query.fuente;
    if (query.categoria) filter.categoriaScrape = query.categoria;
    if (query.importado === 'true') filter.importadoAPostgres = true;
    if (query.importado === 'false') filter.importadoAPostgres = false;
    if (query.descartado === 'true') filter.descartado = true;
    if (query.descartado === 'false') filter.descartado = false;

    if (query.buscar) {
      filter.$or = [
        { 'datosCrudos.nombre': { $regex: query.buscar, $options: 'i' } },
        { 'datosCrudos.sku': { $regex: query.buscar, $options: 'i' } },
        { 'datosCrudos.marca': { $regex: query.buscar, $options: 'i' } },
      ];
    }

    const page = Math.max(1, parseInt(query.page ?? '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? '20', 10)));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.scrapedProductModel
        .find(filter)
        .sort({ 'datosCrudos.enStock': -1, fechaScrape: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.scrapedProductModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createManual(dto: CreateManualProductDto) {
    const nombre = dto.nombre.trim();
    const categoria = dto.categoria?.trim() || 'General';
    const marca = dto.marca?.trim() || '';
    const moneda = dto.moneda?.trim() || 'BOB';
    const unidad = dto.unidad?.trim() || 'unidad';
    const stock = dto.stockCantidad ?? 0;
    const precioOferta = dto.precioOferta ?? 0;
    const precioRegular = dto.precioRegular ?? 0;
    const precioProveedor = dto.precioProveedor ?? 0;
    const esPorMetro = unidad === 'metro';
    const sku = dto.sku?.trim() || `MANUAL-${Date.now()}`;

    const last = await this.scrapedProductModel
      .findOne({}, { 'datosCrudos.idExterno': 1 })
      .sort({ 'datosCrudos.idExterno': -1 })
      .lean();
    const prevId = (last?.datosCrudos as { idExterno?: number } | undefined)
      ?.idExterno;
    const idExterno = (typeof prevId === 'number' ? prevId : 0) + 1;

    return this.scrapedProductModel.create({
      fuente: 'manual',
      categoriaScrape: categoria,
      fechaScrape: new Date(),
      urlOriginal: `manual://${sku}`,
      datosCrudos: {
        idExterno,
        nombre,
        sku,
        precioRegular,
        precioOferta,
        precioProveedor,
        ...(esPorMetro
          ? {
              precioMetro: dto.precioMetro ?? 0,
              metros: dto.metros ?? 0,
            }
          : {}),
        unidad,
        moneda,
        enStock: stock > 0,
        stockCantidad: stock,
        stockTexto: stock > 0 ? `Stock: ${stock}` : 'Sin stock',
        marca,
        categorias: categoria !== 'General' ? [categoria] : [],
        tags: [],
        descripcionCorta: dto.descripcionCorta?.trim() ?? '',
        descripcionLarga: '',
      },
      imagenesDescargadas: [],
      historialPrecios: [
        {
          fecha: new Date(),
          precioRegular,
          precioOferta,
        },
      ],
    });
  }

  async findOne(id: string) {
    const product = await this.scrapedProductModel.findById(id).lean();
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    return product;
  }

  async importToPostgres(
    id: string,
    dto: ImportToPostgresDto,
    storeId: string,
  ) {
    const product = await this.scrapedProductModel.findById(id);
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    if (product.importadoAPostgres)
      throw new BadRequestException('Ya fue importado');

    const created = await this.prisma.product.create({
      data: {
        storeId,
        name: dto.name ?? product.datosCrudos.nombre,
        sku:
          dto.sku ??
          product.datosCrudos.sku ??
          `SCRAP-${product.datosCrudos.idExterno}`,
        category: dto.category ?? product.categoriaScrape ?? 'General',
        costPrice: dto.costPrice ?? product.datosCrudos.precioRegular ?? 0,
        regularPrice:
          dto.regularPrice ??
          product.datosCrudos.precioRegular ??
          product.datosCrudos.precioOferta ??
          0,
        price:
          dto.price ??
          product.datosCrudos.precioOferta ??
          product.datosCrudos.precioRegular ??
          0,
        precioProveedor:
          dto.precioProveedor ??
          ((product.datosCrudos.precioProveedor ?? 0) > 0
            ? product.datosCrudos.precioProveedor
            : product.datosCrudos.precioRegular ?? 0),
        stock: dto.stock ?? product.datosCrudos.stockCantidad ?? 0,
        imageKey: product.imagenesDescargadas[0]?.key ?? null,
      },
    });

    product.importadoAPostgres = true;
    product.postgresProductId = created.id;
    await product.save();

    return { postgresProduct: created, scrapedProduct: product };
  }

  async markDiscarded(id: string, descartado: boolean) {
    const product = await this.scrapedProductModel.findByIdAndUpdate(
      id,
      { descartado },
      { new: true },
    );
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    return product;
  }

  async addNotes(id: string, notas: string) {
    const product = await this.scrapedProductModel.findByIdAndUpdate(
      id,
      { notas },
      { new: true },
    );
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    return product;
  }

  /**
   * Campos de presentación en la web pública (catálogo técnico).
   * No incluye precios: el visitante solo ve equipo, especificación y beneficios.
   */
  async updatePublico(id: string, dto: PatchPublicoDto) {
    const existing = await this.scrapedProductModel.findById(id);
    if (!existing)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);

    const set: Record<string, unknown> = {};
    if (dto.visibleEnWeb !== undefined) set['visibleEnWeb'] = dto.visibleEnWeb;
    if (dto.recomendado !== undefined) set['recomendado'] = dto.recomendado;
    if (dto.beneficios !== undefined) {
      set['beneficios'] = dto.beneficios
        .map((b) => b.trim())
        .filter((b) => b.length > 0)
        .slice(0, 5);
    }

    const product = await this.scrapedProductModel.findByIdAndUpdate(
      id,
      { $set: set },
      { new: true },
    );
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    return product;
  }

  async updateProducto(id: string, dto: PatchProductoDto) {
    const existing = await this.scrapedProductModel.findById(id);
    if (!existing)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);

    const set: Record<string, unknown> = {};
    if (dto.nombre !== undefined) {
      const nombre = dto.nombre.trim();
      if (!nombre) {
        throw new BadRequestException('El nombre no puede estar vacío');
      }
      set['datosCrudos.nombre'] = nombre;
      // marca el nombre como editado para conservarlo al re-scrapear
      set['datosCrudos.nombreEditado'] = true;
    }

    const product = await this.scrapedProductModel.findByIdAndUpdate(
      id,
      { $set: set },
      { new: true },
    );
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    return product;
  }

  async updatePrecios(id: string, dto: PatchPrecioDto) {
    const existing = await this.scrapedProductModel.findById(id);
    if (!existing)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);

    const set: Record<string, unknown> = {};
    if (typeof dto.precioOferta === 'number') {
      set['datosCrudos.precioOferta'] = dto.precioOferta;
    }
    if (typeof dto.precioRegular === 'number') {
      set['datosCrudos.precioRegular'] = dto.precioRegular;
    }
    if (typeof dto.precioProveedor === 'number') {
      set['datosCrudos.precioProveedor'] = dto.precioProveedor;
    }
    if (typeof dto.stockCantidad === 'number') {
      set['datosCrudos.stockCantidad'] = dto.stockCantidad;
      set['datosCrudos.enStock'] = dto.stockCantidad > 0;
    }
    if (typeof dto.precioMetro === 'number') {
      set['datosCrudos.precioMetro'] = dto.precioMetro;
    }

    const product = await this.scrapedProductModel.findByIdAndUpdate(
      id,
      {
        ...(Object.keys(set).length > 0 ? { $set: set } : {}),
        $push: {
          historialPrecios: {
            fecha: new Date(),
            precioRegular:
              dto.precioRegular ?? existing.datosCrudos.precioRegular,
            precioOferta: dto.precioOferta ?? existing.datosCrudos.precioOferta,
          },
        },
      },
      { new: true },
    );
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    return product;
  }

  async uploadImages(id: string, files: Express.Multer.File[]) {
    if (files.length === 0) {
      throw new BadRequestException('Debes enviar al menos un archivo');
    }

    const product = await this.scrapedProductModel.findById(id);
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);

    const sku =
      product.datosCrudos.sku?.trim() || `producto-${product._id.toString()}`;
    const uploaded: Array<{ key: string; originalUrl: string }> = [];
    const uploadedKeys: string[] = [];

    try {
      for (const file of files) {
        const optimized = await optimizeImage(file.buffer, file.mimetype);
        const ext =
          optimized.ext ||
          (file.originalname.split('.').pop() ?? 'bin')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');
        const key = `scraping/manual/${sku}/${randomUUID()}.${ext || 'bin'}`;
        await this.files.uploadObject(
          key,
          optimized.buffer,
          optimized.contentType,
        );
        uploadedKeys.push(key);
        uploaded.push({ key, originalUrl: `manual://${sku}` });
      }
    } catch (err) {
      for (const key of uploadedKeys) {
        try {
          await this.files.deleteObject(key);
        } catch {
          // best-effort cleanup
        }
      }
      throw err;
    }

    product.imagenesDescargadas = [
      ...(product.imagenesDescargadas ?? []),
      ...uploaded,
    ];
    await product.save();
    return product;
  }

  async removeImage(id: string, key: string) {
    const product = await this.scrapedProductModel.findById(id);
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);

    const images = product.imagenesDescargadas ?? [];
    const next = images.filter((img) => img.key !== key);
    if (next.length === images.length) {
      throw new NotFoundException(
        `Imagen ${key} no encontrada en el producto ${id}`,
      );
    }

    try {
      await this.files.deleteObject(key);
    } catch {
      // object may not exist
    }

    product.imagenesDescargadas = next;
    await product.save();
    return product;
  }

  async deleteProduct(id: string) {
    const product = await this.scrapedProductModel.findByIdAndDelete(id);
    if (!product)
      throw new NotFoundException(`Producto scrapeado ${id} no encontrado`);
    for (const img of product.imagenesDescargadas) {
      try {
        await this.files.deleteObject(img.key);
      } catch {
        // best-effort cleanup
      }
    }
  }

  async getRuns() {
    return this.scrapingRunModel.find().sort({ inicioEn: -1 }).limit(50).lean();
  }

  async getStats() {
    const [total, importados, descartados, porFuente] = await Promise.all([
      this.scrapedProductModel.countDocuments(),
      this.scrapedProductModel.countDocuments({ importadoAPostgres: true }),
      this.scrapedProductModel.countDocuments({ descartado: true }),
      this.scrapedProductModel.aggregate([
        { $group: { _id: '$fuente', count: { $sum: 1 } } },
      ]),
    ]);

    return {
      total,
      importados,
      descartados,
      pendientes: total - importados - descartados,
      porFuente,
    };
  }
}
