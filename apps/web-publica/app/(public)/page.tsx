import type { Metadata } from "next";
import Hero from "./components/Hero";
import BrandsCarousel from "./components/BrandsCarousel";
import HowWeWork from "./components/HowWeWork";
import KitsDestacados from "./components/KitsDestacados";
import { SITE_URL } from "../sitemap";

export const metadata: Metadata = {
  title: "Videovigilancia, alarmas y control de acceso",
  description:
    "Protege tu casa o negocio con videovigilancia y alarmas. Kits listos para instalar, equipos con garantía y arma tu cotización en minutos.",
  alternates: { canonical: SITE_URL },
};

const SECCIONES = [
  {
    href: "/necesidades",
    titulo: "Qué necesitas",
    texto:
      "Dinos qué quieres proteger: hogar, tienda u oficina, o un espacio exterior. Te guiamos al equipo correcto.",
    cta: "Elegir mi caso",
  },
  {
    href: "/kits",
    titulo: "Kits",
    texto:
      "Paquetes completos de cámaras, grabador y disco duro, listos para instalar con el cableado incluido.",
    cta: "Ver kits",
  },
  {
    href: "/catalogo",
    titulo: "Catálogo",
    texto:
      "Equipos sueltos para armar tu consulta: cámaras IP, DVR, NVR, discos duros y accesorios.",
    cta: "Ver catálogo",
  },
  {
    href: "/contacto",
    titulo: "Contacto",
    texto:
      "Cuéntanos tu proyecto y te enviamos una cotización detallada con materiales e instalación.",
    cta: "Pedir cotización",
  },
];

export default function PublicHomePage() {
  return (
    <div className="flex flex-col">
      <Hero />

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold">Empieza por <span className="text-accent">donde quieras</span></h2>
          <p className="mt-3 text-muted">
            Cada sección tiene su propia página, con el mismo menú y la misma
            lista de cotización siempre a mano.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SECCIONES.map((s) => (
            <a
              key={s.href}
              href={s.href}
              className="group flex flex-col rounded-2xl border border-line bg-surface p-6 transition hover:-translate-y-0.5 hover:border-muted hover:shadow-md"
            >
              <h3 className="text-lg font-bold">{s.titulo}</h3>
              <p className="mt-2 flex-1 text-sm text-muted">
                {s.texto}
              </p>
              <span className="text-accent mt-5 text-sm font-semibold">
                {s.cta} →
              </span>
            </a>
          ))}
        </div>
      </section>

      <KitsDestacados />

      <BrandsCarousel />

      <HowWeWork />
    </div>
  );
}
