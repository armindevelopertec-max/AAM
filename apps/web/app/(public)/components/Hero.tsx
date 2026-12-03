"use client";

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-neutral-200 bg-gradient-to-b from-white to-neutral-50 dark:border-neutral-800 dark:from-neutral-900 dark:to-neutral-950">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-950 dark:text-green-400">
            Instalación y monitoreo local
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Protege tu casa o negocio con{" "}
            <span className="text-green-600 dark:text-green-400">
              videovigilancia y alarmas
            </span>{" "}
            en tiempo real
          </h1>

          <p className="mt-5 max-w-xl text-lg text-neutral-600 dark:text-neutral-400">
            Equipos confiables, instalación profesional y avisos directo a tu
            celular. Arma tu cotización en minutos, sin llamadas ni plazos de
            espera.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#catalogo"
              onClick={() => {
                document
                  .getElementById("catalogo")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="rounded-lg bg-green-600 px-6 py-3 text-center font-semibold text-white transition hover:bg-green-700"
            >
              Armar mi cotización
            </a>
            <a
              href="#kits"
              className="rounded-lg border border-neutral-300 bg-white px-6 py-3 text-center font-semibold text-neutral-900 transition hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-neutral-500"
            >
              Ver kits recomendados
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-500 dark:text-neutral-400">
            <li className="flex items-center gap-1.5">
              <span className="text-green-600 dark:text-green-400">✓</span>
              Precios claros, sin sorpresas
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-green-600 dark:text-green-400">✓</span>
              Garantía y soporte local
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-green-600 dark:text-green-400">✓</span>
              Instalación con cableado incluido
            </li>
          </ul>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="relative">
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            En vivo
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-950 dark:text-green-400">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            Conectado
          </span>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-800">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-neutral-600 dark:text-neutral-300"
            >
              <path d="M2 8l14-4 6 4v8l-6 4-14-4z" />
              <path d="M2 8l14 4 6-4" />
              <path d="M16 12v8" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">Cámara exterior</p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Entrada principal · Visión nocturna 25 m
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <AlertRow
            titulo="Movimiento detectado"
            hora="Hace 2 min"
            tono="green"
          />
          <AlertRow titulo="Alerta de alarma" hora="Hace 1 h" tono="amber" />
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-600 text-white">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.7 21a2 2 0 0 1-3.4 0" />
            </svg>
          </div>
          <p className="text-xs text-neutral-600 dark:text-neutral-300">
            Te avisamos al celular y tú decides qué hacer.
          </p>
        </div>
      </div>
    </div>
  );
}

function AlertRow({
  titulo,
  hora,
  tono,
}: {
  titulo: string;
  hora: string;
  tono: "green" | "amber";
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${
          tono === "green" ? "bg-green-500" : "bg-amber-500"
        }`}
      />
      <p className="flex-1 text-sm font-medium">{titulo}</p>
      <span className="text-xs text-neutral-500 dark:text-neutral-400">{hora}</span>
    </div>
  );
}
