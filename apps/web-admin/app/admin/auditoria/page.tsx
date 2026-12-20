"use client";

import AuditoriaManager from "../../components/AuditoriaManager";
import PageHeader from "../../components/ui/PageHeader";

export default function AuditoriaPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Auditoría"
        description="Historial de acciones del sistema: quién realizó cada venta, cotización o cambio en productos, kits, catálogo y usuarios."
      />
      <AuditoriaManager />
    </div>
  );
}
