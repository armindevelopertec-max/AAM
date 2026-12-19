import CatalogoMaestroManager from "../../components/CatalogoMaestroManager";

// Catálogo maestro (Mongo): precios, nombres e imágenes de los productos
// que salen en POS/cotizaciones. El scraping de tiendas vive en
// /admin/products (CatalogManager).
export default function CatalogoPage() {
  return <CatalogoMaestroManager />;
}
