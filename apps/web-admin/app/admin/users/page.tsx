"use client";

import UsersManager from "../../components/UsersManager";
import PageHeader from "../../components/ui/PageHeader";

export default function UsersPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Usuarios"
        description="Usuarios del sistema (con acceso) y clientes de la tienda, sin mezclarlos."
      />
      <UsersManager />
    </div>
  );
}