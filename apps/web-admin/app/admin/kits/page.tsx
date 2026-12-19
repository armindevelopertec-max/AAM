import { redirect } from "next/navigation";

// Los kits viven ahora en la página única de productos: /admin/pos?tipo=kit.
// Se preserva ?desde= (semilla desde Seguimiento: quote:<id> | sale:<id>).
export default async function KitsPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string }>;
}) {
  const { desde } = await searchParams;
  redirect(
    desde
      ? `/admin/pos?tipo=kit&desde=${encodeURIComponent(desde)}`
      : "/admin/pos?tipo=kit",
  );
}
