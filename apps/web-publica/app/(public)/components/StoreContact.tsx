"use client";

import { useEffect, useState } from "react";
import { getPublicStoreInfo, type PublicStoreInfo } from "../../lib/api";

/**
 * Datos de contacto de la tienda (WhatsApp, teléfono, email, dirección).
 *
 * Se cargan una sola vez y se comparten por contexto para que el navbar, el
 * pie de página y el botón flotante de WhatsApp usen siempre los mismos
 * datos (vienen de las variables STORE_* del backend).
 */

type StoreContactContextValue = {
  store: PublicStoreInfo | null;
  whatsappUrl: string | null;
};

import { createContext, useContext } from "react";

const StoreContactContext = createContext<StoreContactContextValue>({
  store: null,
  whatsappUrl: null,
});

export function useStoreContact() {
  return useContext(StoreContactContext);
}

export function StoreContactProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PublicStoreInfo | null>(null);

  useEffect(() => {
    let active = true;
    getPublicStoreInfo()
      .then((result) => {
        if (active) setStore(result);
      })
      .catch(() => {
        // Sin datos de contacto: la web sigue funcionando igual.
      });
    return () => {
      active = false;
    };
  }, []);

  const whatsappUrl = store?.whatsapp
    ? `https://wa.me/${store.whatsapp}`
    : null;

  return (
    <StoreContactContext.Provider value={{ store, whatsappUrl }}>
      {children}
    </StoreContactContext.Provider>
  );
}
