import type { ReactNode } from "react";

// Encabezado estándar de página del panel (título + descripción).
// `children` = acciones a la derecha en pantallas anchas (botones, buscador).
export default function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        {description && (
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{description}</p>
        )}
      </div>
      {children}
    </header>
  );
}
