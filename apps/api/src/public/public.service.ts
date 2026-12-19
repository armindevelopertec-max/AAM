import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PrismaService } from '../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { KitsService } from '../kits/kits.service';
import {
  isCodeOnlyName,
  nombrePresentable,
} from '../common/product-name';
import {
  ScrapedProduct,
  ScrapedProductDocument,
} from '../mongo/schemas/scraped-product.schema';
import {
  CATALOG_GROUPS,
  ORDEN_GRUPOS,
  grupoDeCategoria,
  nombrePublico,
  type CatalogGroup,
} from './catalog-groups';

export interface PublicStoreInfo {
  name: string;
  currency: string;
  phone?: string;
  email?: string;
  address?: string;
  description?: string;
  subtitle?: string;
  /** Número de WhatsApp (solo dígitos, con prefijo de país sin +). */
  whatsapp?: string;
}

export interface ContactFormInput {
  name: string;
  email: string;
  phone?: string;
  message: string;
  type: 'instalacion' | 'cotizacion' | 'otro';
}

/** Grupos del catálogo técnico público (los ve el visitante, sin precios). */
export { CATALOG_GROUPS, type CatalogGroup } from './catalog-groups';

export interface PublicCatalogItem {
  id: string;
  sku: string;
  nombre: string;
  descripcion: string | null;
  marca: string | null;
  imagenUrl: string | null;
  grupo: CatalogGroup;
  recomendado: boolean;
  beneficios: string[];
  /** Origen del catálogo maestro (para resolver el producto al cotizar) */
  fuente: string;
  /** idExterno del producto en el catálogo maestro */
  productId: number;
}

export interface PublicKitItem {
  tipo: 'kit';
  refId: string;
  nombre: string;
  sku: string;
  cantidad: number;
  imagenUrl: string | null;
}

export interface SolicitudItem {
  tipo: 'kit' | 'producto';
  refId: string;
  nombre: string;
  sku?: string;
  cantidad: number;
  fuente?: string;
  productId?: number;
  imagenUrl?: string;
}

export interface CreateSolicitudInput {
  nombre: string;
  telefono: string;
  email?: string;
  tipoLugar: string;
  tieneWifi?: boolean;
  zona: string;
  mensaje?: string;
  items: SolicitudItem[];
}

/**
 * Normaliza un teléfono a formato internacional para wa.me (sin +, solo
 * dígitos). Ej. "70123456" -> "59170123456".
 */
export function whatsappDe(telefono?: string | null): string | undefined {
  if (!telefono) return undefined;
  const digitos = telefono.replace(/\D/g, '');
  if (!digitos) return undefined;
  // Si ya trae prefijo internacional (591, 593, 55...) se respeta.
  if (digitos.length >= 11) return digitos;
  return `591${digitos}`;
}

/**
 * Beneficios para el visitante. Si el equipo no tiene beneficios cargados a
 * mano, se derivan de la descripción corta del catálogo (viene separada por
 * "|") para que la ficha nunca se vea vacía.
 */
function beneficiosDe(
  beneficios: string[] | undefined,
  datos: { descripcionCorta?: string | null; nombre?: string | null } | undefined,
): string[] {
  const manual = (beneficios ?? []).map((b) => b.trim()).filter(Boolean);
  if (manual.length > 0) return manual.slice(0, 5);

  const desc = (datos?.descripcionCorta ?? '').trim();
  if (!desc) return [];

  return desc
    .split('|')
    .map((line) => line.trim())
    .filter((line) => line.length > 8 && line.length <= 90)
    .slice(0, 3);
}

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storesService: StoresService,
    private readonly kitsService: KitsService,
    @InjectModel(ScrapedProduct.name)
    private readonly scrapedModel: Model<ScrapedProductDocument>,
  ) {}

  async getStoreInfo(): Promise<PublicStoreInfo> {
    const store = await this.prisma.store.findFirst({
      orderBy: { createdAt: 'asc' },
      select: {
        name: true,
        currency: true,
      },
    });

    if (!store) {
      return {
        name: 'SEGTECAM',
        currency: 'BOB',
      };
    }

    return {
      name: store.name,
      currency: store.currency,
      phone: process.env.STORE_PHONE,
      email: process.env.STORE_EMAIL,
      address: process.env.STORE_ADDRESS,
      description: process.env.STORE_DESCRIPTION,
      subtitle: process.env.STORE_SUBTITLE,
      whatsapp: whatsappDe(process.env.STORE_WHATSAPP ?? process.env.STORE_PHONE),
    };
  }

  async getPublicKits() {
    return this.kitsService.findAllPublic();
  }

  async getPublicKit(id: string) {
    const store = await this.prisma.store.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (!store) {
      return null;
    }

    return this.kitsService.findOne(id, store.id);
  }

  /**
   * Catálogo técnico público: equipos sin precio, con especificación,
   * beneficios en lenguaje sencillo y etiqueta de recomendado.
   */
  async getPublicCatalog(
    grupo?: string,
  ): Promise<{ grupos: typeof CATALOG_GROUPS; items: PublicCatalogItem[] }> {
    // `descartado` puede no existir en los documentos viejos: se usa $ne
    // para no dejar fuera equipos que nunca se marcaron como descartados.
    const docs = await this.scrapedModel
      .find({ visibleEnWeb: true, descartado: { $ne: true } })
      .sort({ recomendado: -1, 'datosCrudos.nombre': 1 })
      .limit(400)
      .lean();

    const items: PublicCatalogItem[] = docs.map((doc) => {
      const imagen = doc.imagenesDescargadas?.[0];
      const nombreCrudo = doc.datosCrudos?.nombre ?? '';
      const nombrePresentableTexto = nombrePresentable({
        nombre: nombreCrudo,
        sku: doc.datosCrudos?.sku,
        marca: doc.datosCrudos?.marca,
        categoriaScrape: doc.categoriaScrape,
        descripcionCorta: doc.datosCrudos?.descripcionCorta,
      });
      return {
        id: String(doc._id),
        sku: doc.datosCrudos?.sku ?? '',
        nombre: nombrePublico(nombrePresentableTexto) || nombreCrudo,
        descripcion:
          doc.datosCrudos?.descripcionCorta ??
          doc.datosCrudos?.descripcionLarga ??
          null,
        marca: doc.datosCrudos?.marca ?? null,
        imagenUrl: imagen?.key
          ? `/scraping/images/${encodeURIComponent(imagen.key)}`
          : null,
        grupo: grupoDeCategoria(doc.categoriaScrape, nombreCrudo),
        recomendado: !!doc.recomendado,
        beneficios: beneficiosDe(doc.beneficios, doc.datosCrudos),
        fuente: doc.fuente,
        productId: doc.datosCrudos?.idExterno ?? 0,
      };
    });

    // Mismo equipo en dos tiendas: en la web pública aparece una sola vez
    // por SKU (gana el recomendado o, si no, el de nombre legible).
    const winnerBySku = new Map<string, number>();
    items.forEach((item, idx) => {
      const key = item.sku.trim().toUpperCase();
      if (key.length < 4 || !/[A-Z]/.test(key)) return;
      const prevIdx = winnerBySku.get(key);
      if (prevIdx === undefined) {
        winnerBySku.set(key, idx);
        return;
      }
      const prev = items[prevIdx];
      const gana =
        (item.recomendado && !prev.recomendado) ||
        (isCodeOnlyName(prev.nombre, prev.sku) &&
          !isCodeOnlyName(item.nombre, item.sku));
      if (gana) winnerBySku.set(key, idx);
    });
    const dedupedItems = items.filter((item, idx) => {
      const key = item.sku.trim().toUpperCase();
      return (
        key.length < 4 || !/[A-Z]/.test(key) || winnerBySku.get(key) === idx
      );
    });

    const filtradas = grupo
      ? dedupedItems.filter((item) => item.grupo === grupo)
      : dedupedItems;

    // Orden para el visitante: primero las cámaras (lo que más se vende),
    // después alarmas, control de acceso y por último los accesorios.
    filtradas.sort((a, b) => {
      const ga = ORDEN_GRUPOS.indexOf(a.grupo);
      const gb = ORDEN_GRUPOS.indexOf(b.grupo);
      if (ga !== gb) return ga - gb;
      if (a.recomendado !== b.recomendado) return a.recomendado ? -1 : 1;
      return a.nombre.localeCompare(b.nombre, 'es');
    });

    return { grupos: CATALOG_GROUPS, items: filtradas };
  }

  /** Guarda la solicitud del visitante tal como llegó desde la web pública. */
  async createSolicitud(input: CreateSolicitudInput) {
    const store = await this.prisma.store.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (!store) {
      throw new Error('No hay tienda configurada');
    }

    const items = (input.items ?? []).map((item) => ({
      tipo: item.tipo,
      refId: item.refId,
      nombre: item.nombre,
      sku: item.sku ?? null,
      cantidad: item.cantidad,
      fuente: item.fuente ?? null,
      productId: item.productId ?? null,
      imagenUrl: item.imagenUrl ?? null,
    }));

    const solicitud = await this.prisma.solicitud.create({
      data: {
        storeId: store.id,
        nombre: input.nombre.trim(),
        telefono: input.telefono.trim(),
        email: input.email?.trim() || null,
        tipoLugar: input.tipoLugar,
        tieneWifi: input.tieneWifi ?? null,
        zona: input.zona.trim(),
        mensaje: input.mensaje?.trim() || null,
        items: items as never,
      },
    });

    return {
      id: solicitud.id,
      message:
        '¡Listo! Recibimos tu solicitud de cotización. Te contactamos por WhatsApp en breve.',
    };
  }

  async submitContactForm(input: ContactFormInput): Promise<{ success: boolean; message: string }> {
    const store = await this.prisma.store.findFirst({
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    if (store) {
      await this.prisma.solicitud.create({
        data: {
          storeId: store.id,
          nombre: input.name,
          telefono: input.phone ?? '',
          email: input.email,
          tipoLugar: 'otro',
          zona: '',
          mensaje: input.message,
          items: [],
        },
      });
    }

    return {
      success: true,
      message: 'Gracias por contactarnos. Te responderemos a la brevedad.',
    };
  }
}
