"use client";

import { useQuoteCart } from "./QuoteCartProvider";

type Escenario = {
  key: string;
  titulo: string;
  texto: string;
  bullets: string[];
  icono: React.ReactNode;
};

export const ESCENARIOS: Escenario[] = [
  {
    key: "hogar",
    titulo: "Hogar o departamento",
    texto: "Protección discreta para tu casa, sin cables desordenados ni cámaras que llenan el living.",
    bullets: [
      "Discreción en espacios comunes",
      "Visión nocturna para la noche",
      "Audio bidireccional para hablar",
      "Aviso directo al celular",
    ],
    icono: (
      <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z" />
    ),
  },
  {
    key: "negocio",
    titulo: "Tienda u oficina",
    texto: "Controla el acceso de tu personal y la caja, y enterate de todo fuera del horario de trabajo.",
    bullets: [
      "Control de caja y accesos",
      "Grabación continua 24/7",
      "Alerta fuera de horario",
      "Hasta 8 o más cámaras",
    ],
    icono: (
      <>
        <path d="M3 21h18M5 21V7l7-4 7 4v14" />
        <path d="M9 21v-5h6v5" />
      </>
    ),
  },
  {
    key: "exterior",
    titulo: "Galpón, exterior o condominio",
    texto: "Cobertura amplia y disuasión activa para espacios abiertos y zonas con poco mantenimiento.",
    bullets: [
      "Largo alcance y cobertura amplia",
      "Resistencia al clima",
      "Luz y sirena disuasivas",
      "Cámaras perimetrales",
    ],
    icono: (
      <>
        <path d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7z" />
        <path d="M12 8v4M12 16h.01" />
      </>
    ),
  },
];

export default function TypeOfPlace({
  alElegir,
}: {
  /** Callback al elegir un escenario. Por defecto desplaza a la seccion de kits. */
  alElegir?: (key: string) => void;
}) {
  const { escenario, setEscenario } = useQuoteCart();

  const elegir = (key: string) => {
    setEscenario(key);
    if (alElegir) {
      alElegir(key);
      return;
    }
    const destino = document.getElementById("kits");
    destino?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="tipo-de-lugar" className="mx-auto max-w-6xl px-4 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold">¿Qué quieres <span className="marca-texto-rojo">proteger</span>?</h2>
        <p className="mt-3 text-neutral-600 dark:text-neutral-400">
          No hace falta que sepas de cámaras. Elegí el tipo de lugar y te
          mostramos los kits y equipos indicados para ese caso.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {ESCENARIOS.map((esc) => {
          const activo = escenario === esc.key;
          return (
            <button
              key={esc.key}
              onClick={() => elegir(esc.key)}
              className={`group flex flex-col rounded-2xl border p-6 text-left transition ${
                activo
                  ? "border-gold-600 bg-gold-50/60 shadow-lg dark:border-gold-500 dark:bg-gold-950/40"
                  : "border-neutral-200 bg-white hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
              }`}
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  activo
                    ? "bg-gold-600 text-white"
                    : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                }`}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {esc.icono}
                </svg>
              </span>

              <h3 className="mt-4 text-lg font-bold">{esc.titulo}</h3>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                {esc.texto}
              </p>

              <ul className="mt-4 space-y-1.5">
                {esc.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-2 text-sm text-neutral-700 dark:text-neutral-300"
                  >
                    <span className="marca-texto-azul mt-0.5">
                      ✓
                    </span>
                    {b}
                  </li>
                ))}
              </ul>

              <span className="mt-5 text-sm font-semibold text-gold-700 dark:text-gold-400">
                {activo ? "Mostrando kits para este caso →" : "Ver kits →"}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
