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
      <section className="border-b border-line bg-background">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
              Empieza por aquí
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              ¿Qué quieres <span className="text-accent">proteger</span>?
            </h1>
            <div aria-hidden className="mx-auto mt-5 h-1 w-24 rounded-full bg-gold-400" />
            <p className="mt-3 text-muted">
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
