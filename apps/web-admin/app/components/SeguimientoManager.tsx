"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "./CartStore";
import type { CartLine } from "./CartDrawer";
import {
  FileTextIcon,
  PdfIcon,
  CartIcon,
  ConvertIcon,
  KitIcon,
  SendIcon,
  XIcon,
  ExcelIcon,
  XmlIcon,
  ImageIcon,
  EyeIcon,
  UserIcon,
  CalendarIcon,
  SearchIcon,
} from "./ui/icons";
import Pagination from "./ui/Pagination";
import SearchField from "./ui/SearchField";
import { formatDateTime } from "../lib/format";
import { usePagedList } from "../lib/usePagedList";
import {
  formatMoney,
  generateQuotePdf,
  downloadQuotePdf,
  downloadQuoteExcel,
  downloadQuoteXml,
  downloadQuoteImage,
  downloadSaleImage,
  downloadBlobAsFile,
  generateSalePdf,
  downloadSalePdf,
  downloadSaleExcel,
  downloadSaleXml,
  updateQuoteStatus,
  convertQuoteToSale,
  getProductImage,
  getQuotesPage,
  getSalesPage,
  type Client,
  type Paginated,
  type Quote,
  type QuoteStatus,
  type Sale,
} from "../lib/api";

const PAGE_SIZE = 5;

const STATUS_LABELS: Record<QuoteStatus, string> = {
  borrador: "Borrador",
  enviada: "Enviada",
  aceptada: "Aceptada",
  perdida: "Perdida",
  vencida: "Vencida",
};

const STATUS_CLASSES: Record<QuoteStatus, string> = {
  borrador: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  enviada: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
  aceptada: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
  perdida: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",
  vencida: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
};

const STATUS_DOT: Record<QuoteStatus, string> = {
  borrador: "bg-neutral-400",
  enviada: "bg-blue-500",
  aceptada: "bg-green-500",
  perdida: "bg-red-500",
  vencida: "bg-amber-500",
};

function StatusPill({ status }: { status: QuoteStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}


export default function SeguimientoManager({
  initialQuotes,
  initialSales,
  clients,
}: {
  initialQuotes: Paginated<Quote>;
  initialSales: Paginated<Sale>;
  clients: Client[];
}) {
  const [tab, setTab] = useState<"cotizaciones" | "ventas">("cotizaciones");
  const [expandedSaleId, setExpandedSaleId] = useState<string | null>(null);
  const [expandedQuoteId, setExpandedQuoteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { loadLinesToCart } = useCartStore();
  const router = useRouter();

  // Listas paginadas con buscador (hook compartido usePagedList + initial del page).
  const quotes = usePagedList<Quote>(
    (page, search) =>
      getQuotesPage({ page, limit: PAGE_SIZE, search: search || undefined }),
    {
      debounceMs: 350,
      initial: {
        items: initialQuotes.items,
        total: initialQuotes.total,
        totalPages: initialQuotes.totalPages,
      },
    },
  );
  const sales = usePagedList<Sale>(
    (page, search) =>
      getSalesPage({ page, limit: PAGE_SIZE, search: search || undefined }),
    {
      debounceMs: 350,
      initial: {
        items: initialSales.items,
        total: initialSales.total,
        totalPages: initialSales.totalPages,
      },
    },
  );

  // Corrección si la página quedó fuera de rango tras filtrar/eliminar
  useEffect(() => {
    if (quotes.totalPages > 0 && quotes.page > quotes.totalPages)
      quotes.goToPage(quotes.totalPages);
  }, [quotes.page, quotes.totalPages, quotes.goToPage]);
  useEffect(() => {
    if (sales.totalPages > 0 && sales.page > sales.totalPages)
      sales.goToPage(sales.totalPages);
  }, [sales.page, sales.totalPages, sales.goToPage]);

  const refreshQuotes = quotes.reload;
  const refreshSales = sales.reload;

  // Cuando se crea una cotización o una venta desde el drawer (POS /
  // cotización) o se convierte una en venta, las listas se recargan solas.
  const { documentsRevision } = useCartStore();
  useEffect(() => {
    if (documentsRevision === 0) return;
    refreshQuotes();
    refreshSales();
  }, [documentsRevision, refreshQuotes, refreshSales]);

  async function resolveImages(lines: CartLine[]): Promise<CartLine[]> {
    if (lines.length === 0) return lines;
    const resolved = await Promise.all(
      lines.map(async (line) => {
        if (line.imageUrl) return line;
        try {
          const { imageUrl } = await getProductImage(line.fuente, line.productId);
          return imageUrl ? { ...line, imageUrl } : line;
        } catch {
          return line;
        }
      }),
    );
    return resolved;
  }

  function loadDocumentToCart(
    kind: "pos" | "quote",
    items: Array<{
      productId: number | null;
      fuente?: string | null;
      name: string;
      sku: string;
      quantity: number;
      unitPrice: number;
      originalPrice?: number;
      precioProveedor?: number;
    }>,
  ) {
    const lines: CartLine[] = items.flatMap((item) =>
      item.productId == null
        ? []
        : [
            {
              productId: item.productId,
              fuente: item.fuente ?? "",
              moneda: "BOB",
              name: item.name,
              sku: item.sku,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              originalPrice: item.originalPrice ?? item.unitPrice,
              costPrice: 0,
              precioProveedor: item.precioProveedor ?? 0,
              imageUrl: null,
            },
          ],
    );
    void (async () => {
      const resolved = await resolveImages(lines);
      loadLinesToCart(kind, resolved);
    })();
  }

  function loadQuoteToCart(quote: Quote) {
    loadDocumentToCart("quote", quote.items);
  }

  function loadSaleToPosCart(sale: Sale) {
    loadDocumentToCart("pos", sale.items);
  }

  async function handleGeneratePdf(quoteId: string) {
    setError(null);
    try {
      await generateQuotePdf(quoteId);
      const blobUrl = await downloadQuotePdf(quoteId);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar PDF");
    }
  }

  async function handleStatus(quoteId: string, status: QuoteStatus) {
    setError(null);
    try {
      await updateQuoteStatus(quoteId, status);
      refreshQuotes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar");
    }
  }

  async function handleSalePdf(saleId: string) {
    setError(null);
    try {
      await generateSalePdf(saleId);
      const blobUrl = await downloadSalePdf(saleId);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar PDF");
    }
  }

  async function handleQuoteImage(quoteId: string, format: "jpg" | "png") {
    setError(null);
    try {
      const { url, filename } = await downloadQuoteImage(quoteId, format);
      downloadBlobAsFile(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar la imagen");
    }
  }

  async function handleSaleImage(saleId: string, format: "jpg" | "png") {
    setError(null);
    try {
      const { url, filename } = await downloadSaleImage(saleId, format);
      downloadBlobAsFile(url, filename);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar la imagen");
    }
  }

  async function handleQuoteExcel(quoteId: string) {
    setError(null);
    try {
      const blobUrl = await downloadQuoteExcel(quoteId);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al exportar Excel");
    }
  }

  async function handleQuoteXml(quoteId: string) {
    setError(null);
    try {
      const blobUrl = await downloadQuoteXml(quoteId);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al exportar XML");
    }
  }

  async function handleSaleExcel(saleId: string) {
    setError(null);
    try {
      const blobUrl = await downloadSaleExcel(saleId);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al exportar Excel");
    }
  }

  async function handleSaleXml(saleId: string) {
    setError(null);
    try {
      const blobUrl = await downloadSaleXml(saleId);
      window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al exportar XML");
    }
  }

  async function handleConvert(quoteId: string) {
    setError(null);
    try {
      await convertQuoteToSale(quoteId);
      // La venta recién creada también debe aparecer en la lista de ventas.
      refreshQuotes();
      refreshSales();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al convertir");
    }
  }

  function clientNameForSale(sale: Sale): string {
    if (sale.clientId == null) return "Cliente general";
    return clients.find((c) => c.id === sale.clientId)?.name ?? "Cliente general";
  }

  return (
    <div className="flex w-full flex-col gap-6">
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
          {error}
        </p>
      )}

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-700 dark:bg-neutral-800">
        <button
          onClick={() => setTab("cotizaciones")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            tab === "cotizaciones"
              ? "bg-white text-blue-600 shadow dark:bg-neutral-900 dark:text-blue-400"
              : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200"
          }`}
        >
          <FileTextIcon className="h-4 w-4" />
          Cotizaciones
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              tab === "cotizaciones"
                ? "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
                : "bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300"
            }`}
          >
            {quotes.total}
          </span>
        </button>
        <button
          onClick={() => setTab("ventas")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
            tab === "ventas"
              ? "bg-white text-gold-700 shadow dark:bg-neutral-900 dark:text-gold-400"
              : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200"
          }`}
        >
          <CartIcon className="h-4 w-4" />
          Ventas
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              tab === "ventas"
                ? "bg-gold-50 text-gold-700 dark:bg-gold-950 dark:text-gold-400"
                : "bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300"
            }`}
          >
            {sales.total}
          </span>
        </button>
      </div>

      {/* Cotizaciones */}
      {tab === "cotizaciones" && (
        <section>
          <div className="mb-4 flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-neutral-900 dark:text-white">
              <FileTextIcon className="h-5 w-5 text-blue-500" />
              Historial de cotizaciones
            </h2>
            <SearchField
              value={quotes.search}
              onChange={quotes.setSearch}
              placeholder="Buscar por código (xcvg45) o cliente…"
            />
          </div>

          {quotes.items.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {quotes.search
                ? `No se encontraron cotizaciones para «${quotes.search}».`
                : "No hay cotizaciones."}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {quotes.items.map((quote) => (
                <article
                  key={quote.id}
                  className={`overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition hover:border-blue-200 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-blue-900 ${
                    quotes.loading ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex flex-col gap-4 p-5">
                    {/* Encabezado */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                          <FileTextIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
                            Code {quote.code ?? quote.followNumber ?? quote.number}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                              Cotización
                            </span>
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">
                              {quote.items.length}{" "}
                              {quote.items.length === 1 ? "artículo" : "artículos"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <StatusPill status={quote.status} />
                        <div className="text-right">
                          <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                            Total
                          </p>
                          <p className="text-xl font-bold text-neutral-900 dark:text-white">
                            {formatMoney(quote.total)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Cliente y fechas */}
                    <div className="grid grid-cols-1 gap-2 rounded-lg bg-neutral-50 p-3 text-sm sm:grid-cols-2 dark:bg-neutral-800/50">
                      <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
                        <UserIcon className="h-4 w-4 shrink-0 text-neutral-400" />
                        <span className="truncate">{quote.clientName}</span>
                      </div>
                      <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
                        <CalendarIcon className="h-4 w-4 shrink-0 text-neutral-400" />
                        <span className="truncate">
                          Creada {formatDateTime(quote.createdAt)} · Vence{" "}
                          {new Date(quote.expiresAt).toLocaleDateString("es-MX")}
                        </span>
                      </div>
                    </div>

                    <p className="truncate text-sm text-neutral-500 dark:text-neutral-400">
                      {quote.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                    </p>

                    {/* Artículos: colapsados por defecto, igual que el detalle de ventas */}
                    {expandedQuoteId === quote.id && (
                      <>
                    <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-neutral-50 dark:bg-neutral-800/60">
                          <tr className="border-b border-neutral-200 dark:border-neutral-800">
                            <th className="py-2.5 pl-3 pr-4 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                              Producto
                            </th>
                            <th className="py-2.5 pr-4 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                              Cant.
                            </th>
                            <th className="py-2.5 pr-4 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                              P. unitario
                            </th>
                            <th className="py-2.5 pr-3 text-right text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                              Subtotal
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                        {quote.items.map((item, idx) => {
                          const hasDiscount =
                            item.originalPrice > 0 && item.originalPrice > item.unitPrice;
                          const discountPct = hasDiscount
                            ? Math.round((1 - item.unitPrice / item.originalPrice) * 100)
                            : 0;
                          return (
                            <tr
                              key={`${item.productId ?? "svc"}-${item.sku ?? item.name}-${idx}`}
                              className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
                            >
                              <td className="py-2 pl-3 pr-4">
                                <span className="block font-medium">{item.name}</span>
                                {item.sku && (
                                  <span className="block font-mono text-xs text-neutral-500 dark:text-neutral-400">
                                    {item.sku}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 pr-4">×{item.quantity}</td>
                              <td className="py-2 pr-4">
                                {formatMoney(item.unitPrice)}
                                {hasDiscount && (
                                  <>
                                    <span className="text-xs text-neutral-400 line-through">
                                      {formatMoney(item.originalPrice)}
                                    </span>
                                    <span className="rounded-full bg-gold-100 px-1.5 py-px text-[10px] font-bold text-gold-700 dark:bg-gold-900 dark:text-gold-300">
                                      −{discountPct}%
                                    </span>
                                  </>
                                )}
                                {(item.precioProveedor ?? 0) > 0 && (
                                  <span className="block text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                                    Prov: {formatMoney(item.precioProveedor!)}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 pr-3 text-right font-medium">
                                {formatMoney(item.subtotal)}
                              </td>
                            </tr>
                          );
                        })}
                          <tr className="border-t border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-800/40">
                            <td className="py-2 pl-3 pr-4" colSpan={3}>
                              Subtotal
                            </td>
                            <td className="py-2 pr-3 text-right">{formatMoney(quote.subtotal)}</td>
                          </tr>
                          <tr className="border-t border-neutral-200 dark:border-neutral-800">
                            <td className="py-2.5 pl-3 pr-4 font-bold" colSpan={3}>
                              Total
                            </td>
                            <td className="py-2.5 pr-3 text-right text-base font-bold">
                              {formatMoney(quote.total)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Ahorro */}
                    {quote.discount > 0 && (
                      <div className="flex items-center justify-between rounded-lg bg-gold-50 px-3 py-2 text-sm dark:bg-gold-950/40">
                        <span className="text-gold-700 dark:text-gold-400">Ahorro aplicado</span>
                        <span className="font-bold text-gold-700 dark:text-gold-400">
                          −{formatMoney(quote.discount)}
                        </span>
                      </div>
                    )}
                      </>
                    )}

                    {/* Acciones */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-neutral-200 pt-4 dark:border-neutral-800">
                      <button
                        onClick={() => loadQuoteToCart(quote)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gold-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-gold-700"
                      >
                        <CartIcon className="h-4 w-4" />
                        Cargar a cotización
                      </button>
                      <button
                        onClick={() => router.push(`/admin/productos?tipo=kit&desde=quote:${quote.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <KitIcon className="h-4 w-4" />
                        Crear kit
                      </button>
                      <button
                        onClick={() => handleGeneratePdf(quote.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                      >
                        <PdfIcon className="h-4 w-4" />
                        Descargar PDF
                      </button>
                      <button
                        onClick={() => handleQuoteImage(quote.id, "jpg")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50 dark:border-sky-700 dark:text-sky-400 dark:hover:bg-sky-950"
                      >
                        <ImageIcon className="h-4 w-4" />
                        JPG
                      </button>
                      <button
                        onClick={() => handleQuoteImage(quote.id, "png")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50 dark:border-sky-700 dark:text-sky-400 dark:hover:bg-sky-950"
                      >
                        <ImageIcon className="h-4 w-4" />
                        PNG
                      </button>
                      <button
                        onClick={() => handleQuoteExcel(quote.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gold-300 px-3 py-1.5 text-sm font-medium text-gold-700 transition hover:bg-gold-50 dark:border-gold-700 dark:text-gold-400 dark:hover:bg-gold-950"
                      >
                        <ExcelIcon className="h-4 w-4" />
                        Excel
                      </button>
                      <button
                        onClick={() => handleQuoteXml(quote.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 px-3 py-1.5 text-sm font-medium text-orange-700 transition hover:bg-orange-50 dark:border-orange-700 dark:text-orange-400 dark:hover:bg-orange-950"
                      >
                        <XmlIcon className="h-4 w-4" />
                        XML
                      </button>
                      {quote.status === "borrador" && (
                        <button
                          onClick={() => handleStatus(quote.id, "enviada")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 px-3 py-1.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950"
                        >
                          <SendIcon className="h-4 w-4" />
                          Enviar
                        </button>
                      )}
                      {(quote.status === "borrador" || quote.status === "enviada") && (
                        <>
                          <button
                            onClick={() => handleConvert(quote.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gold-300 px-3 py-1.5 text-sm font-semibold text-gold-700 transition hover:bg-gold-50 dark:border-gold-800 dark:text-gold-400 dark:hover:bg-gold-950"
                          >
                            <ConvertIcon className="h-4 w-4" />
                            Convertir en venta
                          </button>
                          <button
                            onClick={() => handleStatus(quote.id, "perdida")}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950"
                          >
                            <XIcon className="h-4 w-4" />
                            Perder
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setExpandedQuoteId(expandedQuoteId === quote.id ? null : quote.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-600 transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <EyeIcon className="h-4 w-4" />
                        {expandedQuoteId === quote.id ? "Ocultar detalle" : "Ver detalle"}
                      </button>
                      <span className="ml-auto text-xs text-neutral-400">
                        Creada por {quote.createdBy ?? "—"}
                      </span>
                    </div>
                  </div>
                </article>
              ))}

              <Pagination
                page={quotes.page}
                totalPages={quotes.totalPages}
                onPage={quotes.goToPage}
              />
              {quotes.loading && (
                <p className="text-center text-xs text-neutral-400">Cargando…</p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Ventas */}
      {tab === "ventas" && (
        <section>
          <div className="mb-4 flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-neutral-900 dark:text-white">
              <CartIcon className="h-5 w-5 text-gold-500" />
              Historial de ventas
            </h2>
            <SearchField
              value={sales.search}
              onChange={sales.setSearch}
              placeholder="Buscar por código (xcvg45) o cliente…"
            />
          </div>

          {sales.items.length === 0 ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {sales.search
                ? `No se encontraron ventas para «${sales.search}».`
                : "No hay ventas."}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {sales.items.map((sale) => (
                <article
                  key={sale.id}
                  className={`overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition hover:border-gold-200 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-gold-900 ${
                    sales.loading ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex flex-col gap-3 p-5">
                    {/* Encabezado */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold-50 text-gold-700 dark:bg-gold-950 dark:text-gold-400">
                          <CartIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
                            Code {sale.code ?? sale.followNumber ?? sale.number}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-bold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                              Venta
                            </span>
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">
                              {formatDateTime(sale.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
                          Total
                        </p>
                        <p className="text-xl font-bold text-neutral-900 dark:text-white">
                          {formatMoney(sale.total)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <p className="flex flex-wrap items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                        <UserIcon className="h-4 w-4 shrink-0 text-neutral-400" />
                        <span className="truncate">{clientNameForSale(sale)}</span>
                        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                          {sale.items.length} {sale.items.length === 1 ? "artículo" : "artículos"}
                        </span>
                      </p>
                      <p className="truncate text-sm text-neutral-500 dark:text-neutral-400">
                        {sale.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                      </p>
                      <p className="text-xs text-neutral-400">
                        Registrada por {sale.createdBy ?? "—"}
                      </p>
                    </div>

                    {/* Acciones */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-neutral-200 pt-3 sm:pt-4 dark:border-neutral-800">
                      <button
                        onClick={() => loadSaleToPosCart(sale)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gold-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-gold-700"
                      >
                        <CartIcon className="h-4 w-4" />
                        Cargar al carrito POS
                      </button>
                      <button
                        onClick={() => router.push(`/admin/productos?tipo=kit&desde=sale:${sale.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <KitIcon className="h-4 w-4" />
                        Crear kit
                      </button>
                      <button
                        onClick={() => handleSalePdf(sale.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                      >
                        <PdfIcon className="h-4 w-4" />
                        Descargar PDF
                      </button>
                      <button
                        onClick={() => handleSaleImage(sale.id, "jpg")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50 dark:border-sky-700 dark:text-sky-400 dark:hover:bg-sky-950"
                      >
                        <ImageIcon className="h-4 w-4" />
                        JPG
                      </button>
                      <button
                        onClick={() => handleSaleImage(sale.id, "png")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 px-3 py-1.5 text-sm font-medium text-sky-700 transition hover:bg-sky-50 dark:border-sky-700 dark:text-sky-400 dark:hover:bg-sky-950"
                      >
                        <ImageIcon className="h-4 w-4" />
                        PNG
                      </button>
                      <button
                        onClick={() => handleSaleExcel(sale.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gold-300 px-3 py-1.5 text-sm font-medium text-gold-700 transition hover:bg-gold-50 dark:border-gold-700 dark:text-gold-400 dark:hover:bg-gold-950"
                      >
                        <ExcelIcon className="h-4 w-4" />
                        Excel
                      </button>
                      <button
                        onClick={() => handleSaleXml(sale.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-orange-300 px-3 py-1.5 text-sm font-medium text-orange-700 transition hover:bg-orange-50 dark:border-orange-700 dark:text-orange-400 dark:hover:bg-orange-950"
                      >
                        <XmlIcon className="h-4 w-4" />
                        XML
                      </button>
                      <button
                        onClick={() => setExpandedSaleId(expandedSaleId === sale.id ? null : sale.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-600 transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                      >
                        <EyeIcon className="h-4 w-4" />
                        {expandedSaleId === sale.id ? "Ocultar detalle" : "Ver detalle"}
                      </button>
                    </div>

                    {/* Detalle */}
                    {expandedSaleId === sale.id && (
                      <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-neutral-50 dark:bg-neutral-800/60">
                            <tr className="border-b border-neutral-200 dark:border-neutral-800">
                              <th className="py-2.5 pl-3 pr-4 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                Producto
                              </th>
                              <th className="py-2.5 pr-4 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                Cant.
                              </th>
                              <th className="py-2.5 pr-4 text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                P. unitario
                              </th>
                              <th className="py-2.5 pr-3 text-right text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                                Subtotal
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {sale.items.map((item) => (
                              <tr
                                key={item.id}
                                className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
                              >
                                <td className="py-2 pl-3 pr-4">
                                  <span className="block font-medium">{item.name}</span>
                                  <span className="font-mono text-xs text-neutral-500 dark:text-neutral-400">
                                    {item.sku}
                                  </span>
                                </td>
                                <td className="py-2 pr-4">{item.quantity}</td>
                                <td className="py-2 pr-4">
                                  {formatMoney(item.unitPrice)}
                                  {(item.precioProveedor ?? 0) > 0 && (
                                    <span className="block text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                                      Prov: {formatMoney(item.precioProveedor!)}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 pr-3 text-right font-medium">
                                  {formatMoney(item.subtotal)}
                                </td>
                              </tr>
                            ))}
                            <tr className="border-t border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-800/40">
                              <td className="py-2 pl-3 pr-4" colSpan={3}>
                                Subtotal
                              </td>
                              <td className="py-2 pr-3 text-right">{formatMoney(sale.subtotal)}</td>
                            </tr>
                            {sale.discount > 0 && (
                              <tr className="border-t border-neutral-100 dark:border-neutral-800">
                                <td className="py-2 pl-3 pr-4" colSpan={3}>
                                  Descuento
                                </td>
                                <td className="py-2 pr-3 text-right">
                                  −{formatMoney(sale.discount)}
                                </td>
                              </tr>
                            )}
                            <tr className="border-t border-neutral-200 dark:border-neutral-800">
                              <td className="py-2.5 pl-3 pr-4 font-bold" colSpan={3}>
                                Total
                              </td>
                              <td className="py-2.5 pr-3 text-right text-base font-bold">
                                {formatMoney(sale.total)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </article>
              ))}

              <Pagination
                page={sales.page}
                totalPages={sales.totalPages}
                onPage={sales.goToPage}
              />
              {sales.loading && (
                <p className="text-center text-xs text-neutral-400">Cargando…</p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}