"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import CartWorkspace from "./CartWorkspace";
import KitsManager from "./KitsManager";
import PageHeader from "./ui/PageHeader";

type Mode = "pos" | "quote" | "kit";

const MODE_META: Record<
  Mode,
  { label: string; description: string; badge: string; accent: string; activeClass: string }
> = {
  pos: {
    label: "POS",
    description: "Venta directa: armá la venta y cobrala en el momento.",
    badge: "Cobro inmediato",
    accent: "bg-gold-500",
    activeClass: "bg-gold-500 text-white",
  },
  quote: {
    label: "Cotización",
    description: "Arma cotizaciones y conviértelas en ventas.",
    badge: "Vigencia y anticipo",
    accent: "bg-amber-500",
    activeClass: "bg-amber-500 text-white",
  },
  kit: {
    label: "Kit",
    description: "Armá kits de equipos y cargalos desde cotizaciones o ventas.",
    badge: "Plantilla reutilizable",
    accent: "bg-indigo-500",
    activeClass: "bg-indigo-500 text-white",
  },
};

const MODE_ORDER: Mode[] = ["pos", "quote", "kit"];

// Una sola página de productos: el selector de arriba decide a qué carrito
// van los productos que se agregan (POS, cotización o kit). El modo vive en
// ?tipo= para que los enlaces profundos (redirects desde /admin/quotes y
// /admin/kits, y el ?desde= de kits) sigan funcionando.
export default function UnifiedCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tipoParam = searchParams.get("tipo");
  const [mode, setMode] = useState<Mode>(
    tipoParam === "quote" || tipoParam === "kit" ? tipoParam : "pos",
  );
  const meta = MODE_META[mode];

  function selectMode(next: Mode) {
    setMode(next);
    router.replace(next === "pos" ? pathname : `${pathname}?tipo=${next}`, {
      scroll: false,
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Productos"
        description={meta.description}
        badge={meta.badge}
        accent={meta.accent}
      >
        <div
          className="flex w-full rounded-full border border-neutral-300 bg-white p-1 sm:w-auto dark:border-neutral-700 dark:bg-neutral-900"
          role="tablist"
          aria-label="Tipo de documento"
        >
          {MODE_ORDER.map((kind) => {
            const m = MODE_META[kind];
            const active = mode === kind;
            return (
              <button
                key={kind}
                role="tab"
                aria-selected={active}
                onClick={() => selectMode(kind)}
                className={`flex-1 rounded-full px-3 py-1.5 text-center text-sm font-semibold transition sm:flex-none sm:px-3.5 ${
                  active
                    ? m.activeClass
                    : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </PageHeader>

      {mode === "kit" ? <KitsManager /> : <CartWorkspace kind={mode} />}
    </div>
  );
}
