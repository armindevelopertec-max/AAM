"use client";

import type { ReactNode } from "react";

// Modal centrado compartido. Reemplaza el overlay `fixed inset-0` rearmado
// a mano en cada pantalla. Click en el fondo cierra; click adentro no.
export default function Modal({
  onClose,
  children,
  panelClassName = "max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-900",
  bottomOnMobile = false,
}: {
  onClose: () => void;
  children: ReactNode;
  panelClassName?: string;
  bottomOnMobile?: boolean;
}) {
  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/50 p-4 ${
        bottomOnMobile ? "items-end sm:items-center" : "items-center"
      }`}
      onClick={onClose}
    >
      <div className={panelClassName} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
