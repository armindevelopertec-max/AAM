import type { CartLine } from "../components/CartDrawer";
import type { VentaProducto } from "./api";

// Lógica pura de líneas de carrito, única para POS, cotización y kit.
// (Antes existía una copia de esto en PosManager, QuotesManager y KitsManager,
// y otra variante de merge en SeguimientoManager.)

export function productToCartLine(product: VentaProducto): CartLine {
  const price = product.precioVenta ?? 0;
  return {
    productId: product.id,
    fuente: product.fuente ?? "",
    moneda: product.moneda ?? "BOB",
    name: product.nombre,
    sku: product.sku,
    quantity: 1,
    unitPrice: price,
    originalPrice: product.precioRegular || price,
    costPrice: product.precioRegular ?? 0,
    precioProveedor: product.precioProveedor ?? 0,
    imageUrl: product.imagenUrl,
    unidad: product.unidad ?? null,
  };
}

/** Agrega un producto: si ya está, suma 1 con tope en el stock del catálogo. */
export function addProductLine(lines: CartLine[], product: VentaProducto): CartLine[] {
  const existing = lines.find((l) => l.productId === product.id);
  if (existing) {
    return lines.map((l) =>
      l.productId === product.id
        ? { ...l, quantity: Math.min(l.quantity + 1, product.stock ?? 0) }
        : l,
    );
  }
  return [...lines, productToCartLine(product)];
}

/** Fusiona líneas (p. ej. al recargar una cotización/venta al carrito). */
export function mergeCartLines(current: CartLine[], extra: CartLine[]): CartLine[] {
  const result = [...current];
  for (const line of extra) {
    const idx = result.findIndex(
      (l) => l.productId === line.productId && l.fuente === line.fuente,
    );
    if (idx >= 0) {
      result[idx] = { ...result[idx], quantity: result[idx].quantity + line.quantity };
    } else {
      result.push(line);
    }
  }
  return result;
}
