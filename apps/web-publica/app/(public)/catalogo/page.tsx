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
      <section className="border-b border-line bg-background">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
              Equipos individuales
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Catálogo <span className="text-accent">técnico</span>
            </h1>
            <div aria-hidden className="mx-auto mt-5 h-1 w-24 rounded-full bg-gold-400" />
            <p className="mt-3 text-muted">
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
