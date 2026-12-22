"use client";

import { useState } from "react";
import { usePagedList } from "../lib/usePagedList";
import Pagination from "./ui/Pagination";
import SearchField from "./ui/SearchField";
import {
  getVentaProductos,
  getProductImageUrl,
  formatMoney,
  type VentaProducto,
} from "../lib/api";

const PAGE_SIZE = 20;

export default function ProductCatalog({
  onAdd,
  inCartQty,
  showOriginalPrice = false,
}: {
  onAdd: (product: VentaProducto) => void;
  inCartQty?: (productId: number) => number;
  showOriginalPrice?: boolean;
}) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [categories, setCategories] = useState<string[]>([]);
  const {
    items: products, page, totalPages, total, loading, error,
    search: query, setSearch: setQuery, goToPage: goTo,
  } = usePagedList<VentaProducto>(
    (page, search) =>
      getVentaProductos({
        buscar: search || undefined,
        categoria: activeCategory === "all" ? undefined : activeCategory,
        conStock: true,
        page,
        limit: PAGE_SIZE,
      }).then((venta) => {
        setCategories((prev) => (prev.length ? prev : venta.categorias ?? []));
        return {
          items: venta.products,
          total: venta.total,
          totalPages: venta.totalPages,
        };
      }),
    { debounceMs: 350, deps: [activeCategory] },
  );

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <section>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="min-w-0 flex-1">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar producto, SKU o categoría…"
          />
        </div>
        {/* Móvil: selector nativo (una sola línea) */}
        <select
          value={activeCategory}
          onChange={(e) => { setActiveCategory(e.target.value); goTo(1); }}
          aria-label="Filtrar por categoría"
          className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm font-semibold text-neutral-700 outline-none focus:border-blue-500 sm:hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
        >
          <option value="all">Todos ({total})</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        {/* Tablet / escritorio: píldoras */}
        <div className="hidden flex-wrap gap-2 sm:flex">
          <button
            onClick={() => { setActiveCategory("all"); goTo(1); }}
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              activeCategory === "all"
                ? "border-blue-500 bg-blue-500 text-white"
                : "border-neutral-300 bg-white text-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
            }`}
          >
            Todos{" "}
            <span className="ml-0.5 opacity-60">
              {activeCategory === "all" ? total : "…"}
            </span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => { setActiveCategory(cat); goTo(1); }}
              className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                activeCategory === cat
                  ? "border-blue-500 bg-blue-500 text-white"
                  : "border-neutral-300 bg-white text-neutral-500 hover:text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-sm text-neutral-400">
          Cargando productos…
        </p>
      ) : products.length === 0 ? (
        <p className="py-12 text-center text-sm text-neutral-400">
          Sin productos.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-5">
          {products.map((product) => {
            const inCartQtyVal = inCartQty?.(product.id) ?? 0;
            const available = (product.stock ?? 0) - inCartQtyVal;
            return (
              <div
                key={product.id}
                onClick={() => {
                  // En móvil toda la tarjeta agrega al carrito (el botón "+" está oculto)
                  if (available <= 0) return;
                  if (
                    typeof window !== "undefined" &&
                    window.matchMedia("(max-width: 639px)").matches
                  ) {
                    onAdd(product);
                  }
                }}
                className={`flex min-w-0 flex-col overflow-hidden border transition max-sm:cursor-pointer max-sm:active:scale-[0.98] ${
                  available <= 0
                    ? "border-neutral-200 opacity-50 dark:border-neutral-800"
                    : "border-neutral-200 hover:border-blue-400 dark:border-neutral-800 dark:hover:border-blue-600"
                } rounded-xl bg-white dark:bg-neutral-900`}
              >
                {product.imagenUrl ? (
                  <img
                    src={getProductImageUrl(product.imagenUrl)!}
                    alt={product.nombre}
                    className="aspect-square w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="aspect-square w-full bg-neutral-100 dark:bg-neutral-800" />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-1 p-2 sm:p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                    {product.categoria || "General"}
                  </span>
                  <p className="line-clamp-2 break-words text-[13px] font-medium leading-tight">
                    {product.nombre}
                  </p>
                  <p className="truncate font-mono text-[11px] text-neutral-400">{product.sku}</p>
                  {inCartQtyVal > 0 && (
                    <span className="self-start rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-900 dark:text-blue-300">
                      En carrito: {inCartQtyVal}
                    </span>
                  )}
                  {available > 0 && (
                    <span className="self-start rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-bold text-gold-700 dark:bg-gold-900 dark:text-gold-300">
                      {available} disp.
                    </span>
                  )}
                  {available <= 0 && (
                    <span className="self-start rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-900 dark:text-red-300">
                      Agotado
                    </span>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-1 pt-1">
                    <div>
                      {showOriginalPrice &&
                        (product.precioRegular ?? 0) > 0 &&
                        (product.precioRegular ?? 0) > (product.precioVenta ?? 0) && (
                          <span className="block text-[11px] text-neutral-400 line-through dark:text-neutral-500">
                            {formatMoney(product.precioRegular ?? 0, product.moneda)}
                          </span>
                        )}
                      <span className="text-sm font-bold text-gold-700 sm:text-base dark:text-gold-400">
                        {formatMoney(product.precioVenta ?? 0, product.moneda)}
                        {product.unidad === "metro" && (
                          <small className="ml-1 align-middle text-[11px] font-bold text-neutral-500 dark:text-neutral-400">
                            /m
                          </small>
                        )}
                      </span>
                      {(product.precioProveedor ?? 0) > 0 && (
                        <span className="mt-0.5 block text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                          Prov: {formatMoney(product.precioProveedor!, product.moneda)}
                        </span>
                      )}
                      {product.unidad === "metro" && product.metros ? (
                        <span className="block text-[10px] text-neutral-400">
                          Rollo de {product.metros} m
                        </span>
                      ) : null}
                    </div>
                    <button
                      onClick={() => onAdd(product)}
                      disabled={available <= 0}
                      className="hidden rounded-lg bg-blue-500 px-2.5 py-1.5 text-sm font-bold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-40 sm:block"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6">
        <Pagination
          page={page}
          totalPages={totalPages}
          onPage={goTo}
          caption={`Mostrando ${from}–${to} de ${total} · Página ${page} de ${totalPages}`}
        />
      </div>
    </section>
  );
}