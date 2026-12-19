import { redirect } from "next/navigation";

// La página de productos vive en /admin/productos (selector POS /
// Cotización / Kit). Este redirect preserva ?tipo= y ?desde= por si
// alguien tiene guardada la URL vieja /admin/pos.
export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; desde?: string }>;
}) {
  const { tipo, desde } = await searchParams;
  const params = new URLSearchParams();
  if (tipo) params.set("tipo", tipo);
  if (desde) params.set("desde", desde);
  const qs = params.toString();
  redirect(qs ? `/admin/productos?${qs}` : "/admin/productos");
}
