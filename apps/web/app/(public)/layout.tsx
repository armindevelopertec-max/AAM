"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PublicNavbar from "./components/PublicNavbar";
import QuoteCartProvider from "./components/QuoteCartProvider";
import QuoteCartDock from "./components/QuoteCartDock";
import QuoteCartDrawer from "./components/QuoteCartDrawer";
import {
  StoreContactProvider,
  WhatsAppButton,
  useStoreContact,
} from "./components/StoreContact";
import { useAuth } from "../components/AuthProvider";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/admin/dashboard");
    }
  }, [user, loading, router]);

  // No se bloquea el render mientras `loading` es true: AuthProvider arranca
  // con loading=true, asi que devolver null aqui dejaba el HTML del sitio
  // publico vacio (sin <h1>, <nav>, <footer>...) hasta que hidrataba el
  // cliente. La redireccion de usuarios con sesion sigue siendo por effect.
  return (
    <QuoteCartProvider>
      <StoreContactProvider>
        <div className="flex min-h-full flex-1 flex-col">
          <PublicNavbar />
          <main className="flex w-full flex-1 flex-col">{children}</main>
          <PublicFooter />
          <WhatsAppButton />
          <QuoteCartDock />
          <QuoteCartDrawer />
        </div>
      </StoreContactProvider>
    </QuoteCartProvider>
  );
}

function PublicFooter() {
  const { store, whatsappUrl } = useStoreContact();

  return (
    <footer className="border-t border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-bold">SEGTECAM</p>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            {store?.subtitle ??
              "Sistemas de videovigilancia, alarmas y control de acceso."}
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold">Navegación</p>
          <ul className="mt-3 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
            <li>
              <Link href="/necesidades" className="transition hover:text-neutral-900 dark:hover:text-white">
                Qué necesitas
              </Link>
            </li>
            <li>
              <Link href="/kits" className="transition hover:text-neutral-900 dark:hover:text-white">
                Kits listos para instalar
              </Link>
            </li>
            <li>
              <Link href="/catalogo" className="transition hover:text-neutral-900 dark:hover:text-white">
                Catálogo técnico
              </Link>
            </li>
            <li>
              <Link href="/contacto" className="transition hover:text-neutral-900 dark:hover:text-white">
                Contacto
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold">Contacto</p>
          <ul className="mt-3 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
            {whatsappUrl && (
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-neutral-900 dark:hover:text-white"
                >
                  WhatsApp
                </a>
              </li>
            )}
            {store?.phone && (
              <li>
                <a href={`tel:${store.phone}`} className="transition hover:text-neutral-900 dark:hover:text-white">
                  {store.phone}
                </a>
              </li>
            )}
            {store?.email && (
              <li>
                <a href={`mailto:${store.email}`} className="transition hover:text-neutral-900 dark:hover:text-white">
                  {store.email}
                </a>
              </li>
            )}
            {store?.address && <li>{store.address}</li>}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold">Horario</p>
          <ul className="mt-3 space-y-1 text-sm text-neutral-600 dark:text-neutral-400">
            <li>Lunes a viernes: 08:00 - 18:00</li>
            <li>Sábados: 09:00 - 13:00</li>
            <li>Domingos: cerrado</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-neutral-200 py-6 text-center text-sm text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
        © {new Date().getFullYear()} SEGTECAM. Todos los derechos reservados.
      </div>
    </footer>
  );
}
