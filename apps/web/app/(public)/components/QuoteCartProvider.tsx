"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { SolicitudItemInput } from "../../lib/api";

export type QuoteCartItem = SolicitudItemInput;

type QuoteCartContextValue = {
  items: QuoteCartItem[];
  count: number;
  open: boolean;
  /** Tipo de lugar elegido en las tarjetas del inicio */
  escenario: string | null;
  setEscenario: (escenario: string | null) => void;
  addItem: (item: QuoteCartItem) => void;
  removeItem: (key: string) => void;
  setQuantity: (key: string, cantidad: number) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
};

const QuoteCartContext = createContext<QuoteCartContextValue | null>(null);

export function itemKey(item: Pick<QuoteCartItem, "tipo" | "refId">) {
  return `${item.tipo}:${item.refId}`;
}

export default function QuoteCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<QuoteCartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [escenario, setEscenario] = useState<string | null>(null);

  // La lista y el tipo de lugar elegido se conservan al recargar la página
  // (el visitante arma su consulta en varias visitas y puede elegir "hogar"
  // en /necesidades y ver esa misma seleccion en /kits).
  useEffect(() => {
    try {
      const raw = localStorage.getItem("segtecam-quote-cart");
      if (raw) setItems(JSON.parse(raw) as QuoteCartItem[]);

      const escenarioGuardado = localStorage.getItem("segtecam-escenario");
      if (escenarioGuardado) setEscenario(escenarioGuardado);
    } catch {
      // localStorage no disponible: se sigue sin persistencia
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("segtecam-quote-cart", JSON.stringify(items));
    } catch {
      // ignorado
    }
  }, [items]);

  const addItem = useCallback((item: QuoteCartItem) => {
    const key = itemKey(item);
    setItems((current) => {
      const existing = current.find((i) => itemKey(i) === key);
      if (existing) {
        return current.map((i) =>
          itemKey(i) === key
            ? { ...i, cantidad: Math.min(i.cantidad + item.cantidad, 99) }
            : i,
        );
      }
      return [...current, item];
    });
  }, []);

  const setEscenarioPersistido = useCallback((key: string | null) => {
    setEscenario(key);
    try {
      if (key) localStorage.setItem("segtecam-escenario", key);
      else localStorage.removeItem("segtecam-escenario");
    } catch {
      // ignorado
    }
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((i) => itemKey(i) !== key));
  }, []);

  const setQuantity = useCallback((key: string, cantidad: number) => {
    setItems((current) =>
      current.map((i) =>
        itemKey(i) === key
          ? { ...i, cantidad: Math.max(1, Math.min(cantidad, 99)) }
          : i,
      ),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(
    () => items.reduce((sum, i) => sum + i.cantidad, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      count,
      open,
      escenario,
      setEscenario: setEscenarioPersistido,
      addItem,
      removeItem,
      setQuantity,
      clear,
      setOpen,
    }),
    [items, count, open, escenario, setEscenarioPersistido, addItem, removeItem, setQuantity, clear],
  );

  return (
    <QuoteCartContext.Provider value={value}>
      {children}
    </QuoteCartContext.Provider>
  );
}

export function useQuoteCart() {
  const ctx = useContext(QuoteCartContext);
  if (!ctx) {
    throw new Error("useQuoteCart debe usarse dentro de QuoteCartProvider");
  }
  return ctx;
}
