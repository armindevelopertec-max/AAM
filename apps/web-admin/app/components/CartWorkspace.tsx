"use client";

import { useCallback } from "react";
import ProductCatalog from "./ProductCatalog";
import { useCartStore } from "./CartStore";

// Selector de productos para POS y cotizaciones: misma pantalla, distinto
// carrito destino. Reemplaza a PosManager/QuotesManager (copias idénticas).
export default function CartWorkspace({ kind }: { kind: "pos" | "quote" }) {
  const store = useCartStore();
  const lines = kind === "pos" ? store.pos.lines : store.quote.lines;

  const inCart = useCallback(
    (productId: number) =>
      lines.find((l) => l.productId === productId)?.quantity ?? 0,
    [lines],
  );

  return (
    <div className="flex w-full flex-col gap-5">
      <ProductCatalog
        onAdd={(product) => store.addProductToCart(kind, product)}
        inCartQty={inCart}
        showOriginalPrice={kind === "quote"}
      />
    </div>
  );
}
