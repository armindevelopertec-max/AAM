"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "../../components/ThemeProvider";
import { LogoLockup } from "../../components/BrandLogo";
import { useEffect, useState } from "react";
import { useQuoteCart } from "./QuoteCartProvider";

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/necesidades", label: "Qué necesitas" },
  { href: "/kits", label: "Kits" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/contacto", label: "Contacto" },
];

export default function PublicNavbar() {
  const { preference, cycle } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const { count, setOpen: setCartOpen } = useQuoteCart();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Cierra el menú móvil al cambiar de tamaño (vuelve a desktop).
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (mq.matches) setOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const labels: Record<string, string> = {
    light: "Modo claro",
    dark: "Modo oscuro",
    system: "Automático",
  };

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/85 backdrop-blur-md supports-[backdrop-filter]:bg-white/70 dark:border-neutral-800 dark:bg-neutral-950/85 dark:supports-[backdrop-filter]:bg-neutral-950/70">
      {/* Filete dorado bajo la barra: marca la identidad sin recargar */}
      <div
        aria-hidden
        className="h-0.5 w-full bg-gradient-to-r from-gold-600 via-gold-400 to-transparent"
      />

      <nav className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-xl font-bold text-neutral-900 transition hover:opacity-90 dark:text-white"
          onClick={() => setMounted(true)}
        >
          <LogoLockup />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => {
            const activo = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={activo ? "page" : undefined}
                className={`group relative rounded-lg px-3 py-2 text-base font-medium transition ${
                  activo
                    ? "text-gold-700 dark:text-gold-400"
                    : "text-neutral-600 hover:bg-gold-50 hover:text-gold-800 dark:text-neutral-400 dark:hover:bg-gold-950/50 dark:hover:text-gold-300"
                }`}
              >
                {link.label}
                {/* Subrayado: siempre visible en la pagina actual */}
                <span
                  className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold-500 transition-all duration-200 ${
                    activo
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-70"
                  }`}
                />
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {count > 0 && (
            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-gold-500 px-3.5 py-2 text-base font-semibold text-neutral-950 shadow-sm transition hover:bg-gold-400 dark:bg-gold-400 dark:hover:bg-gold-300"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              Tu lista ({count})
            </button>
          )}
          <ThemeToggle mounted={mounted} preference={preference} cycle={cycle} labels={labels} />
        </div>

        <button
          className="rounded-lg p-2 text-neutral-700 transition hover:bg-gold-50 hover:text-gold-800 md:hidden dark:text-neutral-200 dark:hover:bg-gold-950/50 dark:hover:text-gold-300"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? (
              <>
                <line x1="6" y1="6" x2="18" y2="18" />
                <line x1="18" y1="6" x2="6" y2="18" />
              </>
            ) : (
              <>
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </>
            )}
          </svg>
        </button>
      </nav>

      {/* Menú móvil */}
      {open && (
        <div className="border-t border-neutral-200 bg-white px-6 py-4 md:hidden dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex flex-col gap-1">
            {LINKS.map((link) => {
              const activo = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={close}
                  aria-current={activo ? "page" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-base font-medium transition ${
                    activo
                      ? "bg-gold-50 text-gold-800 dark:bg-gold-950/60 dark:text-gold-300"
                      : "text-neutral-700 hover:bg-gold-50 hover:text-gold-800 dark:text-neutral-300 dark:hover:bg-gold-950/50 dark:hover:text-gold-300"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {count > 0 && (
              <button
                onClick={() => {
                  close();
                  setCartOpen(true);
                }}
                className="mt-2 flex w-fit items-center gap-2 rounded-lg bg-gold-500 px-3.5 py-2 text-base font-semibold text-neutral-950 dark:bg-gold-400"
              >
                Tu lista ({count})
              </button>
            )}
            <div className="mt-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
              <ThemeToggle mounted={mounted} preference={preference} cycle={cycle} labels={labels} />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function ThemeToggle({ mounted, preference, cycle, labels }: {
  mounted: boolean;
  preference: string;
  cycle: () => void;
  labels: Record<string, string>;
}) {
  return (
    <button
      onClick={cycle}
      title={mounted ? `Tema: ${labels[preference]}. Clic para cambiar.` : "Cambiar tema"}
      aria-label="Cambiar tema"
      className="rounded-lg border border-neutral-300 p-2 text-neutral-600 transition hover:border-gold-400 hover:bg-gold-50 hover:text-gold-700 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-gold-600 dark:hover:bg-gold-950/50 dark:hover:text-gold-300"
    >
      {(!mounted || preference === "light") && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      )}
      {mounted && preference === "dark" && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
      {mounted && preference === "system" && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      )}
    </button>
  );
}
