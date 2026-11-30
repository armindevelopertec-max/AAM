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
import { getVentaProductos, type Kit, type VentaProducto } from "../lib/api";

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
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  // Las claves se calculan al montar: siguen al usuario de la sesión activa.
  const [posKey] = useState(() => userKey(POS_KEY));
  const [quoteKey] = useState(() => userKey(QUOTE_KEY));
  const [kitKey] = useState(() => userKey(KIT_KEY));

  const [pos, setPos] = useState<PosCart>(() => load(posKey, () => ({ ...DEFAULT_POS })));
  const [quote, setQuote] = useState<QuoteCart>(() => load(quoteKey, defaultQuoteCart));
  const [kit, setKit] = useState<KitCart>(() => load(kitKey, defaultKitCart));
  const [kitRevision, setKitRevision] = useState(0);

  const hydratedPos = useRef(false);
  const hydratedQuote = useRef(false);
  const hydratedKit = useRef(false);
  useEffect(() => {
    if (hydratedPos.current) localStorage.setItem(posKey, JSON.stringify(pos));
    hydratedPos.current = true;
  }, [pos, posKey]);
  useEffect(() => {
    if (hydratedQuote.current) localStorage.setItem(quoteKey, JSON.stringify(quote));
    hydratedQuote.current = true;
  }, [quote, quoteKey]);
  useEffect(() => {
    if (hydratedKit.current) localStorage.setItem(kitKey, JSON.stringify(kit));
    hydratedKit.current = true;
  }, [kit, kitKey]);

  const setPosLines = useCallback((updater: SetStateAction<CartLine[]>) => {
    setPos((prev) => ({
      ...prev,
      lines: typeof updater === "function" ? updater(prev.lines) : updater,
    }));
  }, []);

  const setPosClientId = useCallback((id: string | null) => {
    setPos((prev) => ({ ...prev, clientId: id }));
  }, []);

  const setPosField = useCallback(
    <K extends keyof PosCart>(key: K, value: PosCart[K]) => {
      setPos((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const setQuoteLines = useCallback((updater: SetStateAction<CartLine[]>) => {
    setQuote((prev) => ({
      ...prev,
      lines: typeof updater === "function" ? updater(prev.lines) : updater,
    }));
  }, []);

  const setQuoteClientId = useCallback((id: string | null) => {
    setQuote((prev) => ({ ...prev, clientId: id }));
  }, []);

  const setQuoteField = useCallback(
    <K extends keyof QuoteCart>(key: K, value: QuoteCart[K]) => {
      setQuote((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const resetQuote = useCallback(() => {
    setQuote(defaultQuoteCart());
  }, []);

  const setKitLines = useCallback((updater: SetStateAction<CartLine[]>) => {
    setKit((prev) => ({
      ...prev,
      lines: typeof updater === "function" ? updater(prev.lines) : updater,
    }));
  }, []);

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

  const setKitName = useCallback((value: string) => {
    setKit((prev) => ({ ...prev, name: value }));
  }, []);

  const setKitDescription = useCallback((value: string) => {
    setKit((prev) => ({ ...prev, description: value }));
  }, []);

  const setKitPriceOverride = useCallback((value: string) => {
    setKit((prev) => ({ ...prev, priceOverride: value }));
  }, []);

  const setKitImageUrl = useCallback((value: string | null) => {
    setKit((prev) => ({ ...prev, imageUrl: value }));
  }, []);

  const loadKit = useCallback((source: Kit) => {
    setKit({
      lines: [],
      name: source.name,
      description: source.description ?? "",
      priceOverride:
        source.priceOverride != null ? String(source.priceOverride) : "",
      editingId: source.id,
      imageUrl: source.imageUrl,
    });
  }, []);

  const resetKit = useCallback(() => {
    setKit(defaultKitCart());
  }, []);

  const bumpKitRevision = useCallback(() => {
    setKitRevision((current) => current + 1);
  }, []);

  const [documentsRevision, setDocumentsRevision] = useState(0);
  const bumpDocuments = useCallback(() => {
    setDocumentsRevision((current) => current + 1);
  }, []);

  const [dockOpen, setDockOpen] = useState<"pos" | "quote" | "kit" | null>(null);
  const openDock = useCallback(
    (tipo: "pos" | "quote" | "kit") => setDockOpen(tipo),
    [],
  );
  const closeDock = useCallback(() => setDockOpen(null), []);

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