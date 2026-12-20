import type { UserRole } from "../../lib/api";

// Clases y etiquetas compartidas entre las secciones de Usuarios y Clientes.
export const inputClass =
  "rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800";
export const labelClass = "text-sm text-neutral-600 dark:text-neutral-400";

export const roleLabels: Record<UserRole, string> = {
  root: "Root",
  admin: "Administrador",
  ventas: "Ventas",
};
