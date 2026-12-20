import { redirect } from "next/navigation";

// Los kits viven ahora en la página única de productos: /admin/productos?tipo=kit.
// Se preserva ?desde= (semilla desde Seguimiento: quote:<id> | sale:<id>).
export default async function KitsPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string }>;
}) {
  const { desde } = await searchParams;
  redirect(
    desde
      ? `/admin/productos?tipo=kit&desde=${encodeURIComponent(desde)}`
      : "/admin/productos?tipo=kit",
  );
}
