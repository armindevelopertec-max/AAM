"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "./Navbar";
import { CartProvider } from "./CartStore";
import CartDock from "./CartDock";
import { useAuth } from "./AuthProvider";

/**
 * Contenido del panel interno. Vive aparte del layout para que ese pueda
 * ser un Server Component (necesario para exportar `metadata`).
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return null;
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <CartProvider>
        <Navbar />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <CartDock />
      </CartProvider>
    </div>
  );
}
