"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  formatMoney,
  getKitImageUrl,
  getPublicKits,
  type Kit,
} from "../../lib/api";
import { LogoIcon } from "../../components/BrandLogo";

/**
 * Fila horizontal de kits (estilo "filas" de streaming) para la portada.
 * Usa las imagenes reales que vienen de la API; si un kit no tiene imagen,
 * cae al icono de la marca en lugar de un emoji.
 */
export default function KitsDestacados() {
  const [kits, setKits] = useState<Kit[]>([]);

  useEffect(() => {
    let active = true;
    getPublicKits()
      .then((resultado) => {
        if (active) setKits(resultado.slice(0, 8));
      })
      .catch(() => {
        if (active) setKits([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (kits.length === 0) return null;

  return (
    <section className="border-y border-line bg-surface py-14">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Kits listos para <span className="text-accent">instalar</span>
            </h2>
            <p className="mt-2 text-sm text-muted">
              Cámaras, grabador y disco duro en un solo paquete. Desliza para
              verlos todos.
            </p>
          </div>
          <Link
            href="/kits"
            className="shrink-0 text-sm font-semibold text-gold-700 transition hover:underline dark:text-gold-400"
          >
            Ver todos los kits →
          </Link>
        </div>

        <div className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
          {kits.map((kit) => {
            const imagen = getKitImageUrl(kit.imageUrl);
            const moneda = kit.items[0]?.moneda ?? "BOB";
            const total =
              kit.priceOverride != null && kit.priceOverride > 0
                ? kit.priceOverride
                : kit.subtotal;

            return (
              <Link
                key={kit.id}
                href={`/kits/${kit.id}`}
                className="group relative h-64 w-[260px] shrink-0 snap-start overflow-hidden rounded-2xl border border-line bg-background sm:w-[300px]"
              >
                {imagen ? (
                  <Image
                    src={imagen}
                    alt={kit.name}
                    fill
                    sizes="(max-width: 640px) 260px, 300px"
                    className="object-cover saturate-[0.8] sepia-[0.18] contrast-[1.05] brightness-105 transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <LogoIcon className="h-20 w-20 text-gold-500 opacity-30" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/75 via-neutral-950/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h3 className="line-clamp-2 text-sm font-bold text-white">
                    {kit.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-gold-400">
                    {formatMoney(total, moneda)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
