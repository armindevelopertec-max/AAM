import type { Metadata } from "next";
import Hero from "./components/Hero";
import TypeOfPlace from "./components/TypeOfPlace";
import PublicKits from "./components/PublicKits";
import PublicCatalog from "./components/PublicCatalog";
import HowWeWork from "./components/HowWeWork";
import CompanyInfo from "./components/CompanyInfo";
import ContactForm from "./components/ContactForm";
import { SITE_URL } from "../sitemap";

export const metadata: Metadata = {
  title: "Videovigilancia, alarmas y control de acceso",
  description:
    "Protege tu casa o negocio con videovigilancia y alarmas. Kits listos para instalar, equipos con garantía y arma tu cotización en minutos.",
  alternates: { canonical: SITE_URL },
};

export default function PublicHomePage() {
  return (
    <div className="flex flex-col">
      <Hero />

      <TypeOfPlace />

      <section id="kits" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold">Kits listos para instalar</h2>
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">
            Paquetes completos que puedes pedir tal cual: cámaras, grabador,
            disco duro y la instalación base.
          </p>
        </div>

        <div className="mt-10">
          <PublicKits />
        </div>
      </section>

      <PublicCatalog />

      <HowWeWork />

      <CompanyInfo />

      <section className="border-t border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
        <ContactForm />
      </section>
    </div>
  );
}
