"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { CartLine } from "./CartDrawer";
import {
  getVentaProductos,
  type Kit,
  type Product,
  type VentaProducto,
} from "../lib/api";
import { addProductLine, mergeCartLines } from "../lib/cartLines";

export type PosCart = {
  lines: CartLine[];
  clientId: string | null;
  withInstallation: boolean;
  installDate: string;
  installTime: string;
  installPoints: string;
  installPricePerPoint: string;
  withMaintenance: boolean;
  maintenanceDate: string;
  maintenanceTime: string;
  maintenancePrice: string;
};

export type QuoteCart = {
  lines: CartLine[];
  clientId: string | null;
  validDays: string;
  advancePayment: string;
  withInstallation: boolean;
  installDate: string;
  installTime: string;
  installPoints: string;
  installPricePerPoint: string;
  withMaintenance: boolean;
  maintenanceDate: string;
  maintenanceTime: string;
  maintenancePrice: string;
};

const DEFAULT_POS: PosCart = {
  lines: [],
  clientId: null,
  withInstallation: false,
  installDate: "",
  installTime: "",
  installPoints: "1",
  installPricePerPoint: "100",
  withMaintenance: false,
  maintenanceDate: "",
  maintenanceTime: "",
  maintenancePrice: "0",
};

export type KitCart = {
  lines: CartLine[];
  name: string;
  description: string;
  priceOverride: string;
  editingId: string | null;
  imageUrl: string | null;
};

export const defaultKitCart = (): KitCart => ({
  lines: [],
  name: "",
  description: "",
  priceOverride: "",
  editingId: null,
  imageUrl: null,
});

export const defaultQuoteCart = (): QuoteCart => ({
  lines: [],
  clientId: null,
  validDays: "7",
  advancePayment: "",
  withInstallation: false,
  installDate: "",
  installTime: "",
  installPoints: "1",
  installPricePerPoint: "100",
  withMaintenance: false,
  maintenanceDate: "",
  maintenanceTime: "",
  maintenancePrice: "0",
});

const POS_KEY = "segtecam_pos_cart_v1";
const QUOTE_KEY = "segtecam_quote_cart_v1";
const KIT_KEY = "segtecam_kit_cart_v1";

/** Cada usuario tiene sus propios carritos (clave de localStorage por usuario). */
function currentUserId(): string {
  if (typeof window === "undefined") return "anon";
  try {
    const raw = window.localStorage.getItem("auth_user");
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: string };
      if (parsed?.id) return parsed.id;
    }
  } catch {
    // sesión ilegible: se usa la clave compartida de respaldo
  }
  return "anon";
}

function userKey(base: string): string {
  return `${base}__${currentUserId()}`;
}

function load<T>(key: string, fallback: () => T): T {
  if (typeof window === "undefined") return fallback();
  try {
    const raw =
      window.localStorage.getItem(key) ??
      // migración: si el usuario aún no tiene carrito propio, hereda el carrito antiguo compartido
      window.localStorage.getItem(key.split("__")[0] ?? key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as T;
    const fallbackVal = fallback();
    const merged = { ...fallbackVal, ...parsed };
    return merged;
  } catch {
    return fallback();
  }
}

export type CartKind = "pos" | "quote" | "kit";

type CartContextValue = {
  pos: PosCart;
  setPosLines: React.Dispatch<SetStateAction<CartLine[]>>;
  setPosClientId: (id: string | null) => void;
  setPosField: <K extends keyof PosCart>(key: K, value: PosCart[K]) => void;
  quote: QuoteCart;
  setQuoteLines: React.Dispatch<SetStateAction<CartLine[]>>;
  setQuoteClientId: (id: string | null) => void;
  setQuoteField: <K extends keyof QuoteCart>(key: K, value: QuoteCart[K]) => void;
  resetQuote: () => void;
  kit: KitCart;
  setKitLines: React.Dispatch<SetStateAction<CartLine[]>>;
  setKitName: (value: string) => void;
  setKitDescription: (value: string) => void;
  setKitPriceOverride: (value: string) => void;
  setKitImageUrl: (value: string | null) => void;
  loadKit: (kit: Kit) => void;
  resetKit: () => void;
  kitRevision: number;
  bumpKitRevision: () => void;
  /**
   * Se incrementa cada vez que se crea una cotización o una venta.
   * Las listas (seguimiento, ventas) lo escuchan para recargarse solas
   * sin necesidad de recargar la página.
   */
  documentsRevision: number;
  bumpDocuments: () => void;
  dockOpen: "pos" | "quote" | "kit" | null;
  openDock: (tipo: "pos" | "quote" | "kit") => void;
  closeDock: () => void;
  /** Agrega un producto del catálogo al carrito indicado (abre el dock si estaba vacío). */
  addProductToCart: (kind: CartKind, product: Product) => void;
  /** Fusiona líneas ya armadas (recargar cotización/venta) y abre el dock. */
  loadLinesToCart: (kind: "pos" | "quote", lines: CartLine[]) => void;
};

const CartContext = createContext<CartContextValue | null>(null);


/**
 * Un carrito persistido en localStorage (clave por usuario, misma semántica
 * que antes: no escribe en el primer montaje). POS, cotización y kit son
 * instancias de esta fábrica; solo cambian clave, defaults y campos extra.
 */
function useStoredCart<T extends { lines: CartLine[] }>(
  key: string,
  defaults: () => T,
) {
  const [state, setState] = useState<T>(() => load(key, defaults));
  const hydrated = useRef(false);
  useEffect(() => {
    if (hydrated.current) localStorage.setItem(key, JSON.stringify(state));
    hydrated.current = true;
  }, [key, state]);

  const setLines = useCallback((updater: SetStateAction<CartLine[]>) => {
    setState((prev) => ({
      ...prev,
      lines: typeof updater === "function" ? updater(prev.lines) : updater,
    }));
  }, []);

  const setField = useCallback(
    <K extends keyof T>(field: K, value: T[K]) => {
      setState((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  return { state, setState, setLines, setField };
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Las claves se calculan al montar: siguen al usuario de la sesión activa.
  const [posKey] = useState(() => userKey(POS_KEY));
  const [quoteKey] = useState(() => userKey(QUOTE_KEY));
  const [kitKey] = useState(() => userKey(KIT_KEY));

  const posCart = useStoredCart(posKey, () => ({ ...DEFAULT_POS }));
  const quoteCart = useStoredCart(quoteKey, defaultQuoteCart);
  const kitCart = useStoredCart(kitKey, defaultKitCart);
  const { state: pos, setLines: setPosLines, setField: setPosField } = posCart;
  const { state: quote, setLines: setQuoteLines, setField: setQuoteField } = quoteCart;
  const { state: kit, setLines: setKitLines, setField: setKitField } = kitCart;

  const [kitRevision, setKitRevision] = useState(0);
  const [documentsRevision, setDocumentsRevision] = useState(0);
  const [dockOpen, setDockOpen] = useState<CartKind | null>(null);

  const setPosClientId = useCallback(
    (id: string | null) => setPosField("clientId", id),
    [setPosField],
  );
  const setQuoteClientId = useCallback(
    (id: string | null) => setQuoteField("clientId", id),
    [setQuoteField],
  );
  const resetQuote = useCallback(() => {
    quoteCart.setState(defaultQuoteCart());
  }, [quoteCart]);


  /**
   * Las líneas guardadas antes de que existiera el precio de proveedor no lo
   * traen. Al montar, una sola vez, se rellenan desde el catálogo (por SKU)
   * para que el carrito también muestre "Prov:".
   */
  const provHealed = useRef(false);
  useEffect(() => {
    if (provHealed.current) return;
    provHealed.current = true;
    const needsProv = (l: CartLine) =>
      l.precioProveedor == null && !l.isInstall && l.productId > 0 && !!l.sku;
    const pending = [...pos.lines, ...quote.lines, ...kit.lines].filter(needsProv);
    if (pending.length === 0) return;
    const skus = [...new Set(pending.map((l) => l.sku))];
    void Promise.all(
      skus.map((sku) =>
        getVentaProductos({ buscar: sku, limit: 20 })
          .then((r) => [sku, r.products] as const)
          .catch(() => [sku, [] as VentaProducto[]] as const),
      ),
    ).then((results) => {
      const bySku = new Map(results);
      const fill = (lines: CartLine[]) =>
        lines.map((line) => {
          if (!needsProv(line)) return line;
          const match = bySku.get(line.sku)?.find(
            (p) => p.sku === line.sku && (!line.fuente || p.fuente === line.fuente),
          );
          return match
            ? { ...line, precioProveedor: match.precioProveedor ?? 0 }
            : line;
        });
      setPosLines(fill);
      setQuoteLines(fill);
      setKitLines(fill);
    });
  }, [pos.lines, quote.lines, kit.lines, setPosLines, setQuoteLines, setKitLines]);

  const setKitName = useCallback(
    (value: string) => setKitField("name", value),
    [setKitField],
  );
  const setKitDescription = useCallback(
    (value: string) => setKitField("description", value),
    [setKitField],
  );
  const setKitPriceOverride = useCallback(
    (value: string) => setKitField("priceOverride", value),
    [setKitField],
  );
  const setKitImageUrl = useCallback(
    (value: string | null) => setKitField("imageUrl", value),
    [setKitField],
  );

  const loadKit = useCallback(
    (source: Kit) => {
      kitCart.setState({
        lines: [],
        name: source.name,
        description: source.description ?? "",
        priceOverride:
          source.priceOverride != null ? String(source.priceOverride) : "",
        editingId: source.id,
        imageUrl: source.imageUrl,
      });
    },
    [kitCart],
  );

  const resetKit = useCallback(() => {
    kitCart.setState(defaultKitCart());
  }, [kitCart]);

  const bumpKitRevision = useCallback(() => {
    setKitRevision((current) => current + 1);
  }, []);

  const bumpDocuments = useCallback(() => {
    setDocumentsRevision((current) => current + 1);
  }, []);

  const openDock = useCallback(
    (tipo: CartKind) => setDockOpen(tipo),
    [],
  );
  const closeDock = useCallback(() => setDockOpen(null), []);

  function addProductToCart(kind: CartKind, product: Product) {
    const lines =
      kind === "pos" ? pos.lines : kind === "quote" ? quote.lines : kit.lines;
    if (lines.length === 0) setDockOpen(kind);
    const setLines =
      kind === "pos" ? setPosLines : kind === "quote" ? setQuoteLines : setKitLines;
    setLines((current) => addProductLine(current, product));
  }

  function loadLinesToCart(kind: "pos" | "quote", lines: CartLine[]) {
    if (lines.length === 0) return;
    (kind === "pos" ? setPosLines : setQuoteLines)((current) =>
      mergeCartLines(current, lines),
    );
    setDockOpen(kind);
  }

  return (
    <CartContext.Provider
      value={{
        pos,
        setPosLines,
        setPosClientId,
        setPosField,
        quote,
        setQuoteLines,
        setQuoteClientId,
        setQuoteField,
        resetQuote,
        kit,
        setKitLines,
        setKitName,
        setKitDescription,
        setKitPriceOverride,
        setKitImageUrl,
        loadKit,
        resetKit,
        kitRevision,
        bumpKitRevision,
        documentsRevision,
        bumpDocuments,
        dockOpen,
        openDock,
        closeDock,
        addProductToCart,
        loadLinesToCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCartStore() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCartStore debe usarse dentro de <CartProvider>");
  }
  return ctx;
}