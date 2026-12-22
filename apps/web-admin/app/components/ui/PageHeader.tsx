import type { ReactNode } from "react";

// Encabezado estándar de página del panel (título + descripción).
// `children` = acciones a la derecha en pantallas anchas (botones, buscador).
export default function PageHeader({
  title,
  description,
  children,
  accent,
  badge,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  /** Clase de fondo para la barra de acento (p. ej. "bg-gold-500"). */
  accent?: string;
  /** Distintivo corto junto al título (p. ej. "Cobro inmediato"). */
  badge?: string;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {accent && (
          <span className={`mt-1.5 h-9 w-1.5 shrink-0 rounded-full ${accent}`} aria-hidden="true" />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
            {badge && (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="mt-1 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">{description}</p>
          )}
        </div>
      </div>
      {children && <div className="w-full sm:w-auto">{children}</div>}
    </header>
  );
}
