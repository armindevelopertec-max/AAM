import type { Metadata } from "next";
import AppShell from "../components/AppShell";

// El panel interno no debe indexarse: es la parte privada de la tienda.
// El layout es un Server Component (no puede ser "use client") para poder
// exportar `metadata`.
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
