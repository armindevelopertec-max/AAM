import { redirect } from "next/navigation";

// El catálogo maestro (colección separada) se eliminó en la Fase C:
// la única fuente de productos es el catálogo de venta (scraping),
// que ya alimenta POS, cotizaciones, kits y la web pública.
export default function CatalogoPage() {
  redirect("/admin/products");
}
