import { Suspense } from "react";
import KitsManager from "../../components/KitsManager";
import PageHeader from "../../components/ui/PageHeader";

export default function KitsPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Kits"
        description="Armá kits de equipos y cargalos desde cotizaciones o ventas"
        badge="Plantilla reutilizable"
        accent="bg-indigo-500"
      />
      <Suspense fallback={<p className="text-sm text-neutral-400">Cargando…</p>}>
        <KitsManager />
      </Suspense>
    </div>
  );
}