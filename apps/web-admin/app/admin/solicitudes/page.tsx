"use client";

import SolicitudesManager from "../../components/SolicitudesManager";
import PageHeader from "../../components/ui/PageHeader";

export default function SolicitudesPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Solicitudes"
        description="Pedidos de cotización que llegan desde la web pública"
      />
      <SolicitudesManager />
    </div>
  );
}
