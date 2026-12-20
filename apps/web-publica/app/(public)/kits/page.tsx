import type { Metadata } from "next";
import { SITE_URL } from "../../sitemap";
import PublicKits from "../components/PublicKits";
import EscenarioFiltro from "../components/EscenarioFiltro";

export const metadata: Metadata = {
  title: "Kits de videovigilancia listos para instalar",
  description:
    "Kits de cámaras, grabadores y discos duros listos para instalar, con cableado e instalación profesional en Bolivia.",
  alternates: { canonical: `${SITE_URL}/kits` },
};

export default function KitsPage() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-line bg-background">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
              Paquetes completos
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Kits listos para <span className="text-accent">instalar</span>
            </h1>
            <div aria-hidden className="mx-auto mt-5 h-1 w-24 rounded-full bg-gold-400" />
            <p className="mt-3 text-muted">
              Paquetes completos que puedes pedir tal cual: cámaras, grabador,
              disco duro y la instalación base.
            </p>
          </div>
        </div>
      </section>

      <section id="kits" className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-8">
          <EscenarioFiltro />
        </div>
        <PublicKits />
      </section>
    </div>
  );
}
