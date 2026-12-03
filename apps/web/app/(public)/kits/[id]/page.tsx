import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getProductImageServer, getProductImageUrl, SERVER_API_URL, type Kit, type KitItem } from "../../../lib/api";
import PublicKitDetail from "../../components/PublicKitDetail";
import { SITE_URL } from "../../../sitemap";

/** Título y descripción propios de cada kit (lo que ve el buscador). */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  try {
    const res = await fetch(`${SERVER_API_URL}/public/kits/${id}`, {
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return { title: "Kit no encontrado" };

    const kit = (await res.json()) as Kit;
    const descripcion =
      kit.description ??
      `Kit de seguridad con ${kit.items.length} equipos listos para instalar.`;

    return {
      title: kit.name,
      description: descripcion.slice(0, 160),
      alternates: { canonical: `${SITE_URL}/kits/${kit.id}` },
      openGraph: {
        title: `${kit.name} | SEGTECAM`,
        description: descripcion.slice(0, 160),
        url: `${SITE_URL}/kits/${kit.id}`,
        type: "article",
      },
    };
  } catch {
    return { title: "Kit | SEGTECAM" };
  }
}

async function fetchItemImages(items: KitItem[]): Promise<Record<string, string>> {
  const itemsWithProduct = items.filter((item) => item.productId != null && item.fuente);
  if (itemsWithProduct.length === 0) return {};

  const results = await Promise.all(
    itemsWithProduct.map(async (item) => {
      try {
        const { imageUrl } = await getProductImageServer(item.fuente!, item.productId!);
        // La API devuelve una ruta relativa ("/scraping/images/..."). Hay que
        // prefijarla con /api porque el navegador pide las imágenes al
        // servidor web, no al backend (solo /api está proxificado).
        return { itemId: item.id, imageUrl: getProductImageUrl(imageUrl ?? null) };
      } catch {
        return { itemId: item.id, imageUrl: null };
      }
    })
  );

  const map: Record<string, string> = {};
  results.forEach(({ itemId, imageUrl }) => {
    if (imageUrl) map[itemId] = imageUrl;
  });
  return map;
}

export const revalidate = 0;

export default async function PublicKitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let kit: Kit | null = null;
  try {
    const apiUrl = `${SERVER_API_URL}/public/kits/${id}`;
    console.log('[PublicKitDetailPage] Fetching from:', apiUrl);
    const res = await fetch(apiUrl, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    });
    console.log('[PublicKitDetailPage] Response status:', res.status);
    if (res.ok) {
      const data = (await res.json()) as Kit;
      kit = data;
      console.log('[PublicKitDetailPage] Kit fetched:', data.name);
    } else {
      console.error('[PublicKitDetailPage] Error response:', await res.text());
    }
  } catch (err) {
    console.error('[PublicKitDetailPage] Error:', err);
  }

  // notFound() debe quedar fuera del try/catch: dentro, su excepcion
  // NEXT_NOT_FOUND se capturaba y la pagina respondia 200 con el HTML
  // de "no encontrado" en vez de un 404 real.
  if (!kit) {
    notFound();
  }

  const itemImagesPromise = fetchItemImages(kit.items);

  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-16 animate-pulse">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
        </div>
        <div className="space-y-4">
          <div className="h-8 bg-neutral-200 rounded w-3/4 dark:bg-neutral-800" />
          <div className="h-4 bg-neutral-200 rounded w-1/2 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
            <div className="relative aspect-square w-full overflow-hidden bg-neutral-200 dark:bg-neutral-800" />
            <div className="flex flex-1 flex-col gap-1.5 p-4">
              <div className="h-5 bg-neutral-200 rounded w-3/4 dark:bg-neutral-800" />
              <div className="h-4 bg-neutral-200 rounded w-1/2 dark:bg-neutral-800" />
            </div>
          </div>
        ))}
      </div>
    </div>}>
      <PublicKitDetail kit={kit} itemImages={await itemImagesPromise} />
    </Suspense>
  );
}