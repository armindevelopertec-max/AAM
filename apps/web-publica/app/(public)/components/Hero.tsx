import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line bg-background">
      {/* Degradados de fondo: manchas suaves del dorado de la marca */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-gold-300/30 blur-3xl dark:bg-gold-600/15" />
        <div className="absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-gold-200/25 blur-3xl dark:bg-gold-600/10" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-gold-300/25 blur-3xl dark:bg-gold-600/10" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:py-24 lg:grid-cols-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
            Instalación y monitoreo local
          </span>

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Protege tu casa o negocio con{" "}
            <span className="text-accent">videovigilancia</span> y alarmas en
            tiempo real
          </h1>

          <p className="mt-5 max-w-xl text-lg text-muted">
            Equipos confiables, instalación profesional y avisos directo a tu
            celular. Arma tu cotización en minutos, sin llamadas ni plazos de
            espera.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/catalogo"
              className="rounded-lg bg-gold-500 px-6 py-3 text-center font-semibold text-neutral-950 transition hover:bg-gold-400 dark:bg-gold-400 dark:hover:bg-gold-300"
            >
              Armar mi cotización
            </Link>
            <Link
              href="/kits"
              className="rounded-lg border border-line bg-surface px-6 py-3 text-center font-semibold text-foreground transition hover:border-muted"
            >
              Ver kits recomendados
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-1.5">
              <span className="text-accent">✓</span>
              Precios claros, sin sorpresas
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-accent">✓</span>
              Garantía y soporte local
            </li>
            <li className="flex items-center gap-1.5">
              <span className="text-accent">✓</span>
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
      {/* Halos de color detras de la tarjeta: dan profundidad al bloque */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10"
      >
        <div className="absolute -left-4 -top-6 h-48 w-48 rounded-full bg-gold-400/25 blur-3xl dark:bg-gold-500/20" />
        <div className="absolute -right-2 top-10 h-56 w-56 rounded-full bg-gold-300/20 blur-3xl dark:bg-gold-500/15" />
        <div className="absolute -bottom-8 left-12 h-40 w-40 rounded-full bg-gold-400/20 blur-3xl dark:bg-gold-500/15" />
      </div>

      <div className="rounded-3xl border border-line bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-accent">
            En vivo
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-700 dark:bg-gold-950 dark:text-gold-400">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-500" />
            Conectado
          </span>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-background">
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
            <p className="text-xs text-muted">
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

        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-gold-50 to-neutral-50 p-3 dark:from-gold-950/60 dark:to-neutral-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 text-neutral-950">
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
          tono === "green" ? "bg-gold-500" : "bg-gold-400"
        }`}
      />
      <p className="flex-1 text-sm font-medium">{titulo}</p>
      <span className="text-xs text-muted">{hora}</span>
    </div>
  );
}
