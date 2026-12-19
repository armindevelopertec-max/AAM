import { Suspense } from "react";
import UnifiedCatalog from "../../components/UnifiedCatalog";

// Página única de productos (POS / Cotización / Kit según ?tipo=).
// Suspense obligatorio: UnifiedCatalog usa useSearchParams.
export default function PosPage() {
  return (
    <Suspense fallback={<p className="text-sm text-neutral-400">Cargando…</p>}>
      <UnifiedCatalog />
    </Suspense>
  );
}
