import type { Metadata } from "next";
import { SITE_URL } from "../../sitemap";
import PublicCatalog from "../components/PublicCatalog";

export const metadata: Metadata = {
  title: "Catálogo técnico de cámaras y alarmas",
  description:
    "Cámaras IP, DVR, NVR, discos duros y accesorios de videovigilancia y alarmas. Arma tu lista y recibe una cotización personalizada.",
  alternates: { canonical: `${SITE_URL}/catalogo` },
};

export default function CatalogoPage() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-neutral-200 bg-gradient-to-b from-white to-neutral-50 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="marca-fondo-azul inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold marca-texto-azul">
              Equipos individuales
            </span>
            <h1 className="marcas-texto mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Catálogo técnico
            </h1>
            <div aria-hidden className="mx-auto mt-5 h-1 w-24 rounded-full bg-gold-400" />
            <p className="mt-3 text-gold-700 dark:text-gold-400">
              Equipos que puedes sumar a tu consulta. Sin precios: arma tu lista
              y te cotizamos según tu proyecto.
            </p>
          </div>
        </div>
      </section>

      <PublicCatalog conEncabezado={false} />
    </div>
  );
}
