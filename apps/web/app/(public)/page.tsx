import type { Metadata } from "next";
import Hero from "./components/Hero";
import BrandsCarousel from "./components/BrandsCarousel";
import HowWeWork from "./components/HowWeWork";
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
          <h2 className="text-3xl font-bold">Empieza por <span className="marca-texto-rojo">donde quieras</span></h2>
          <p className="mt-3 text-neutral-600 dark:text-neutral-400">
            Cada sección tiene su propia página, con el mismo menú y la misma
            lista de cotización siempre a mano.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SECCIONES.map((s) => (
            <a
              key={s.href}
              href={s.href}
              className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
            >
              <h3 className="text-lg font-bold">{s.titulo}</h3>
              <p className="mt-2 flex-1 text-sm text-neutral-600 dark:text-neutral-400">
                {s.texto}
              </p>
              <span className="marca-texto-azul mt-5 text-sm font-semibold">
                {s.cta} →
              </span>
            </a>
          ))}
        </div>
      </section>

      <BrandsCarousel />

      <HowWeWork />
    </div>
  );
}
