import { redirect } from "next/navigation";

// El historial de ventas se unificó en Seguimiento (pestaña Ventas: paginado,
// búsqueda, PDF y cargar a POS). Esta ruta queda como redirect por si
// alguien tiene el enlace viejo guardado.
export default function SalesPage() {
  redirect("/admin/seguimiento");
}
