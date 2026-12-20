"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getPublicKits, formatMoney, getKitImageUrl, type Kit } from "../../lib/api";
import { useQuoteCart } from "./QuoteCartProvider";
import { friendlyError } from "../../lib/api";
import { LogoIcon } from "../../components/BrandLogo";

export default function PublicKits() {
  const { addItem, setOpen, escenario } = useQuoteCart();
  const [kits, setKits] = useState<Kit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getPublicKits()
      .then((result) => {
        if (active) setKits(result);
      })
      .catch((err) => {
        if (active) setError(friendlyError(err) || "Error al cargar kits");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const kitTotal = (kit: Kit) =>
    kit.priceOverride != null && kit.priceOverride > 0 ? kit.priceOverride : kit.subtotal;

  // Si el kit no tiene etiquetas, se muestra siempre (no queda fuera del filtro).
  const visibles = escenario
    ? kits.filter(
        (kit) =>
          !kit.escenarios ||
          kit.escenarios.length === 0 ||
          kit.escenarios.includes(escenario),
      )
    : kits;

  const agregar = (kit: Kit) => {
    addItem({
      tipo: "kit",
      refId: kit.id,
      nombre: kit.name,
      sku: kit.items[0]?.sku ?? "",
      cantidad: 1,
      imagenUrl: kit.imageUrl ?? undefined,
    });
    setOpen(true);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white animate-pulse dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="h-40 bg-neutral-200 dark:bg-neutral-800" />
            <div className="flex flex-1 flex-col gap-1.5 p-4">
              <div className="h-4 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-4 w-1/2 rounded bg-neutral-200 dark:bg-neutral-800" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
        {error}
      </div>
    );
  }

  if (kits.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line py-16 text-center">
        <LogoIcon className="h-12 w-12 text-gold-500 opacity-40" />
        <p className="text-sm text-muted">
          No hay kits disponibles en este momento.
        </p>
      </div>
    );
  }

  if (visibles.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line py-16 text-center">
        <LogoIcon className="h-12 w-12 text-gold-500 opacity-40" />
        <p className="text-sm text-muted">
          No hay kits cargados para este tipo de lugar. Puedes armar tu consulta
          con los equipos sueltos del catálogo técnico.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {visibles.map((kit) => {
        const total = kitTotal(kit);
        const currency = kit.items[0]?.moneda ?? "BOB";
        const hasFixedPrice = kit.priceOverride != null && kit.priceOverride > 0;
        const imageUrl = getKitImageUrl(kit.imageUrl);
        const unidades = kit.items.reduce(
          (sum, it) => sum + (it.unidad === "metro" ? 1 : it.quantity),
          0,
        );

        return (
          <article
            key={kit.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-shadow hover:shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="relative h-40 w-full overflow-hidden">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={kit.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-surface">
                  <LogoIcon className="h-12 w-12 text-muted opacity-40" />
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold leading-tight">{kit.name}</h3>
                {hasFixedPrice && (
                  <span className="rounded-full border border-gold-500/40 bg-gold-50 px-2 py-0.5 text-[10px] font-bold text-gold-700 dark:border-gold-400/40 dark:bg-gold-950/40 dark:text-gold-300">
                    Precio fijo
                  </span>
                )}
              </div>

              {kit.description && (
                <p className="line-clamp-3 text-sm text-muted">
                  {kit.description}
                </p>
              )}

              <p className="text-xs text-muted">
                Incluye {unidades} {unidades === 1 ? "equipo" : "equipos"} ·{" "}
                {kit.items.length}{" "}
                {kit.items.length === 1 ? "producto" : "productos"}
              </p>

              <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                <span className="text-lg font-bold text-gold-700 dark:text-gold-400">
                  {formatMoney(total, currency)}
                </span>
                {hasFixedPrice && (
                  <span className="text-xs text-neutral-400 line-through">
                    {formatMoney(kit.subtotal, currency)}
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={() => agregar(kit)}
                  className="flex-1 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-gold-400 dark:bg-gold-400 dark:hover:bg-gold-300"
                >
                  Agregar a mi consulta
                </button>
                <Link
                  href={`/kits/${kit.id}`}
                  className="rounded-lg border border-neutral-300 px-4 py-2 text-center text-sm font-semibold transition hover:border-neutral-400 dark:border-neutral-700"
                >
                  Ver detalle
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
