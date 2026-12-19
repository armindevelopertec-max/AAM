import { redirect } from "next/navigation";

// Las cotizaciones viven ahora en la página única de productos:
// /admin/productos?tipo=quote (selector superior POS / Cotización / Kit).
export default function QuotesPage() {
  redirect("/admin/productos?tipo=quote");
}
