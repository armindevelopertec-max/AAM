"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  getPublicCatalog,
  getProductImageUrl,
  type CatalogGroup,
  type PublicCatalogItem,
} from "../../lib/api";
import { useQuoteCart } from "./QuoteCartProvider";
import { friendlyError } from "../../lib/api";
import { LogoIcon } from "../../components/BrandLogo";
import { marcaColorClass } from "../lib/marcaColor";

export default function PublicCatalog({ conEncabezado = true }: { conEncabezado?: boolean }) {
  const { addItem, setOpen } = useQuoteCart();
  const [grupos, setGrupos] = useState<Array<{ key: CatalogGroup; label: string }>>([]);
  const [items, setItems] = useState<PublicCatalogItem[]>([]);
  const [grupo, setGrupo] = useState<CatalogGroup | "todos">("todos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandido, setExpandido] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPublicCatalog(grupo === "todos" ? undefined : grupo)
      .then((result) => {
        if (!active) return;
        setGrupos(result.grupos);
        setItems(result.items);
        setError(null);
      })
      .catch((err) => {
        if (active)
          setError(friendlyError(err) || "Error al cargar el catálogo");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [grupo]);

  const agregar = (item: PublicCatalogItem) => {
    addItem({
      tipo: "producto",
      refId: item.id,
      nombre: item.nombre,
      sku: item.sku,
      cantidad: 1,
      imagenUrl: item.imagenUrl ?? undefined,
      fuente: item.fuente,
      productId: item.productId,
    });
    setOpen(true);
  };

  return (
    <section id="catalogo" className={conEncabezado ? "border-t border-line" : ""}>
      <div className="mx-auto max-w-6xl px-4 py-16">
        {conEncabezado && (
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold">Catálogo <span className="text-accent">técnico</span></h2>
            <p className="mt-3 text-muted">
              Equipos que puedes sumar a tu consulta. Sin precios: arma tu lista
              y te cotizamos según tu proyecto.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <Filtro
            activo={grupo === "todos"}
            onClick={() => setGrupo("todos")}
            label="Todos"
          />
          {grupos.map((g) => (
            <Filtro
              key={g.key}
              activo={grupo === g.key}
              onClick={() => setGrupo(g.key)}
              label={g.label}
            />
          ))}
        </div>

        {error && (
          <p className="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-red-600 dark:border-red-800 dark:bg-red-950 dark:text-red-400">
            {error}
          </p>
        )}

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-neutral-200 bg-white animate-pulse dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="h-40 bg-neutral-200 dark:bg-neutral-800" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="h-3 w-full rounded bg-neutral-200 dark:bg-neutral-800" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line py-16 text-center">
            <LogoIcon className="h-12 w-12 text-gold-500 opacity-40" />
            <p className="text-sm text-muted">
              Todavía no publicamos equipos en esta categoría.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => {
              const imagen = getProductImageUrl(item.imagenUrl);
              const abierto = expandido === item.id;
              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-shadow hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                    {imagen ? (
                      <Image
                        src={imagen}
                        alt={item.nombre}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <LogoIcon className="h-12 w-12 text-muted opacity-40" />
                      </div>
                    )}
                    {item.recomendado && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-muted">
                        <span className="h-1 w-1 rounded-full bg-gold-500" />
                        Recomendado
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h3 className="text-sm font-bold leading-snug">{item.nombre}</h3>

                    {item.marca && (
                      <span
                        className={`w-fit text-[10px] font-bold uppercase tracking-wide ${marcaColorClass(item.marca) ?? "text-muted"}`}
                      >
                        {item.marca}
                      </span>
                    )}

                    {item.beneficios.length > 0 ? (
                      <ul className="space-y-1">
                        {item.beneficios.map((b) => (
                          <li
                            key={b}
                            className="flex items-start gap-1.5 text-xs text-muted"
                          >
                            <span className="text-accent mt-0.5">
                              ✓
                            </span>
                            {b}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="line-clamp-2 text-xs text-muted">
                        {item.descripcion ?? "Especificación disponible al consultar."}
                      </p>
                    )}

                    {item.descripcion && item.beneficios.length > 0 && (
                      <button
                        onClick={() => setExpandido(abierto ? null : item.id)}
                        className="self-start text-xs font-semibold text-neutral-600 underline underline-offset-2 transition hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
                      >
                        {abierto ? "Ocultar ficha" : "Ver ficha técnica"}
                      </button>
                    )}

                    {abierto && item.descripcion && (
                      <p className="rounded-lg bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        {item.descripcion}
                      </p>
                    )}

                    <button
                      onClick={() => agregar(item)}
                      className="mt-auto rounded-lg border border-gold-600 px-4 py-2 text-sm font-semibold text-gold-700 transition hover:bg-gold-500 hover:text-neutral-950 dark:border-gold-400 dark:text-gold-400 dark:hover:bg-gold-400 dark:hover:text-neutral-950"
                    >
                      Añadir a consulta
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function Filtro({
  activo,
  onClick,
  label,
}: {
  activo: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
        activo
          ? "border-gold-500 bg-gold-50 text-gold-700 dark:border-gold-400 dark:bg-gold-950/40 dark:text-gold-300"
          : "border-line text-muted hover:border-muted"
      }`}
    >
      {label}
    </button>
  );
}
