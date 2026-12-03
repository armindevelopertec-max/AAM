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
      <section className="border-b border-neutral-200 bg-gradient-to-b from-white to-neutral-50 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700 dark:bg-gold-950 dark:text-gold-400">
              Paquetes completos
            </span>
            <h1 className="marcas-texto mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Kits listos para instalar
            </h1>
            <div aria-hidden className="marcas-filo mx-auto mt-5 h-1 w-24 rounded-full" />
            <p className="mt-3 text-neutral-600 dark:text-neutral-400">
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
