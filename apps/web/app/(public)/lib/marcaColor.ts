/**
 * Color de marca de un producto del catalogo.
 *
 * El nombre de la marca viene del catalogo maestro (ej. "Hikvision",
 * "Dahua", "imou", "Dimax"). Se mapea al color oficial de la marca para
 * mostrarlo como etiqueta en el catalogo publico.
 *
 * Se usan las variantes "-texto" (marcadas para texto) porque los tonos
 * puros de marca no cumplen contraste AA sobre fondo blanco.
 */
const MARCA_COLOR: Record<string, string> = {
  dahua: "text-marca-dahua-texto dark:text-marca-dahua-texto-dark",
  hikvision: "text-marca-hikvision-texto dark:text-marca-hikvision-texto-dark",
  imou: "text-marca-imou-texto dark:text-marca-imou-texto-dark",
  dimax: "text-marca-dimax-texto dark:text-marca-dimax-texto-dark",
};

/** Devuelve la clase de color para una marca, o null si no la conocemos. */
export function marcaColorClass(marca: string | null | undefined): string | null {
  if (!marca) return null;
  const clave = marca.trim().toLowerCase();
  if (clave.includes("dahua")) return MARCA_COLOR.dahua;
  if (clave.includes("hikvision")) return MARCA_COLOR.hikvision;
  if (clave.includes("imou")) return MARCA_COLOR.imou;
  if (clave.includes("dimax")) return MARCA_COLOR.dimax;
  return null;
}
