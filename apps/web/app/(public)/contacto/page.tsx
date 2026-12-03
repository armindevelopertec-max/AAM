import type { Metadata } from "next";
import { SITE_URL } from "../../sitemap";
import CompanyInfo from "../components/CompanyInfo";
import ContactForm from "../components/ContactForm";

export const metadata: Metadata = {
  title: "Contacto y cotización",
  description:
    "Escríbenos para una cotización de videovigilancia, alarmas o control de acceso. Atención local en Bolivia, respuesta rápida.",
  alternates: { canonical: `${SITE_URL}/contacto` },
};

export default function ContactoPage() {
  return (
    <div className="flex flex-col">
      <section className="border-b border-neutral-200 bg-gradient-to-b from-white to-neutral-50 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700 dark:bg-gold-950 dark:text-gold-400">
              Te respondemos a la brevedad
            </span>
            <h1 className="marcas-texto mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Contáctanos
            </h1>
            <div aria-hidden className="marcas-filo mx-auto mt-5 h-1 w-24 rounded-full" />
            <p className="mt-3 text-neutral-600 dark:text-neutral-400">
              ¿Interesado en un kit? ¿Necesitas instalación? Escríbenos y te
              respondemos con una propuesta detallada.
            </p>
          </div>
        </div>
      </section>

      <CompanyInfo />
      <ContactForm conEncabezado={false} />
    </div>
  );
}
