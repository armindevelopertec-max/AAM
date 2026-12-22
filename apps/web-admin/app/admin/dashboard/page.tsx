"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCartStore } from "../../components/CartStore";
import type { CartLine } from "../../components/CartDrawer";
import PageHeader from "../../components/ui/PageHeader";
import { CartIcon, FileTextIcon, KitIcon } from "../../components/ui/icons";
import { formatDateTime } from "../../lib/format";
import {
  formatMoney,
  getKits,
  getProductImage,
  getQuotesPage,
  type Kit,
  type Quote,
  type QuoteStatus,
} from "../../lib/api";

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

export default function DashboardPage() {
  const router = useRouter();
  const { loadKit, setKitLines, loadLinesToCart, openDock } = useCartStore();
  const [kits, setKits] = useState<Kit[] | null>(null);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getKits(), getQuotesPage({ page: 1, limit: 6 })])
      .then(([kitsResult, quotesResult]) => {
        if (active) {
          setKits(kitsResult.slice(0, 6));
          setQuotes(quotesResult.items);
        }
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Error desconocido");
      });
    return () => {
      active = false;
    };
  }, []);

  async function resolveImages(lines: CartLine[]): Promise<CartLine[]> {
    return Promise.all(
      lines.map(async (line) => {
        if (line.imageUrl || line.isInstall || !line.fuente) return line;
        try {
          const { imageUrl } = await getProductImage(line.fuente, line.productId);
          return imageUrl ? { ...line, imageUrl } : line;
        } catch {
          return line;
        }
      }),
    );
  }

  async function loadKitToCart(kit: Kit) {
    loadKit(kit);
    const lines: CartLine[] = kit.items.map((item, index) => ({
      productId: item.productId ?? -(index + 1),
      fuente: item.fuente ?? "",
      moneda: "BOB",
      name: item.name,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      originalPrice: item.originalPrice,
      costPrice: 0,
      precioProveedor: item.precioProveedor ?? 0,
      imageUrl: null,
      isInstall: item.productId == null,
      unidad: item.unidad ?? null,
    }));
    const resolved = await resolveImages(lines);
    setKitLines(resolved);
    openDock("kit");
    router.push("/admin/productos?tipo=kit");
  }

  async function loadQuoteToCart(quote: Quote) {
    const lines: CartLine[] = quote.items.flatMap((item) =>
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
    const resolved = await resolveImages(lines);
    loadLinesToCart("quote", resolved);
    openDock("quote");
    router.push("/admin/productos?tipo=quote");
  }

  const loading = kits === null || quotes === null;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Dashboard"
        description="Tus kits y cotizaciones más usados, listos para cargar al carrito"
        accent="bg-gold-500"
      >
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
          <Link
            href="/admin/seguimiento"
            className="inline-flex items-center justify-center rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium transition hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            Ver seguimiento
          </Link>
          <Link
            href="/admin/productos?tipo=quote"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            <CartIcon className="h-4 w-4" />
            Crear cotización
          </Link>
        </div>
      </PageHeader>

      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-neutral-500 dark:text-neutral-400">Cargando…</p>
      ) : (
        <>
          {/* Kits frecuentes */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <KitIcon className="h-5 w-5 text-indigo-500" />
                Kits frecuentes
              </h2>
              <Link
                href="/admin/productos?tipo=kit"
                className="text-sm text-neutral-500 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              >
                Ver todos
              </Link>
            </div>
            {kits && kits.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {kits.map((kit) => (
                  <article
                    key={kit.id}
                    className="flex min-w-0 flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-indigo-900"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                        <KitIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{kit.name}</p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                          {kit.items.length}{" "}
                          {kit.items.length === 1 ? "artículo" : "artículos"}
                        </p>
                      </div>
                      <span className="shrink-0 pl-1 text-sm font-bold">
                        {formatMoney(kit.priceOverride ?? kit.subtotal)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {kit.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                    </p>
                    {kit.escenarios.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {kit.escenarios.map((e) => (
                          <span
                            key={e}
                            className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
                          >
                            {e.charAt(0).toUpperCase() + e.slice(1)}
                          </span>
                        ))}
                      </div>
                    )}
                    <button
                      onClick={() => void loadKitToCart(kit)}
                      className="mt-auto inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-500"
                    >
                      <KitIcon className="h-4 w-4" />
                      Cargar kit
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                Todavía no hay kits. Créalo desde Productos → Kit.
              </p>
            )}
          </section>

          {/* Cotizaciones recientes */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <FileTextIcon className="h-5 w-5 text-blue-500" />
                Cotizaciones recientes
              </h2>
              <Link
                href="/admin/seguimiento"
                className="text-sm text-neutral-500 transition hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
              >
                Ver historial
              </Link>
            </div>
            {quotes && quotes.length > 0 ? (
              <ul className="divide-y divide-neutral-100 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
                {quotes.map((quote) => (
                  <li
                    key={quote.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold">
                          {quote.code ?? quote.followNumber ?? quote.number}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[quote.status]}`}
                        >
                          {STATUS_LABELS[quote.status]}
                        </span>
                        <span className="text-xs text-neutral-400">
                          {formatDateTime(quote.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium">{quote.clientName}</p>
                      <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                        {quote.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:contents">
                      <span className="shrink-0 font-bold">{formatMoney(quote.total)}</span>
                      <button
                        onClick={() => void loadQuoteToCart(quote)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-gold-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-gold-700"
                      >
                        <CartIcon className="h-4 w-4" />
                        Cargar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700 dark:text-neutral-400">
                Todavía no hay cotizaciones. Crea la primera desde Productos → Cotización.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
