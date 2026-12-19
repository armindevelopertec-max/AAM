"use client";

import SolicitudesManager from "../../components/SolicitudesManager";

export default function SolicitudesPage() {
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-3xl font-bold">Solicitudes</h1>
        <p className="mt-1 text-neutral-600 dark:text-neutral-400">
          Pedidos de cotización que llegan desde la web pública
        </p>
      </header>
      <SolicitudesManager />
    </div>
  );
}
