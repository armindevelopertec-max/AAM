// Estilos compartidos de botones de acción del panel.
// Sin padding a propósito: cada uso agrega el suyo (px-3 py-1.5 en tablas,
// px-4 py-2 en encabezados/modales) para no pelear con la especificidad.
const btnBase =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50";

export const btnPrimary = `${btnBase} bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200`;

export const btnSecondary = `${btnBase} border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800`;

export const btnView = `${btnBase} border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60`;

export const btnDanger = `${btnBase} border border-red-300 bg-red-50 text-red-600 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-900/60`;

export const btnAmber = `${btnBase} border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/60`;

export const btnGold = `${btnBase} border border-gold-300 bg-gold-50 text-gold-700 hover:bg-gold-100 dark:border-gold-800 dark:bg-gold-950/50 dark:text-gold-300 dark:hover:bg-gold-900/60`;
