import type { Metadata } from "next";
import { SITE_URL } from "../../sitemap";
import NecesidadesSelector from "../components/NecesidadesSelector";

export const metadata: Metadata = {
  title: "Qué necesitas: cámaras para casa, negocio o exterior",
  description:
    "Elige qué quieres proteger —hogar, tienda u oficina, o exteriores— y te mostramos los kits y equipos indicados para ese caso.",
  alternates: { canonical: `${SITE_URL}/necesidades` },
};

export default function NecesidadesPage() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-neutral-200 bg-gradient-to-b from-white to-neutral-50 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="marca-fondo-azul inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold marca-texto-azul">
              Empieza por aquí
            </span>
            <h1 className="marcas-texto mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              ¿Qué quieres proteger?
            </h1>
            <div aria-hidden className="mx-auto mt-5 h-1 w-24 rounded-full bg-gold-400" />
            <p className="mt-3 text-gold-700 dark:text-gold-400">
              No hace falta que sepas de cámaras. Elige el tipo de lugar y te
              mostramos los kits y equipos indicados para ese caso.
            </p>
          </div>
        </div>
      </section>

      <NecesidadesSelector />
    </div>
  );
}
