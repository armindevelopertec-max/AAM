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

/** Botón flotante de WhatsApp: el canal más usado en Bolivia. */
export function WhatsAppButton() {
  const { whatsappUrl, store } = useStoreContact();
  if (!whatsappUrl) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir a SEGTECAM por WhatsApp"
      className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gold-500 text-neutral-950 shadow-lg shadow-gold-500/20 transition hover:scale-105 hover:bg-gold-400 dark:bg-gold-400 dark:shadow-gold-400/20 dark:hover:bg-gold-300 sm:bottom-6"
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.28.17-1.41-.07-.13-.27-.2-.57-.35z" />
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.02h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.37c0-4.54 3.7-8.23 8.25-8.23a8.24 8.24 0 0 1 0 16.46z" />
      </svg>
    </a>
  );
}
