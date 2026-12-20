"use client";

import { useCallback, useRef, useState } from "react";
import Modal from "./Modal";

// Reemplaza window.confirm/alert: 
//   const { confirm, dialog } = useConfirmDialog();
//   if (!(await confirm("¿Eliminar...?", "Eliminar", true))) return;
//   ...render {dialog} una vez en el componente.
export function useConfirmDialog() {
  const [state, setState] = useState<{
    message: string;
    confirmLabel: string;
    danger: boolean;
  } | null>(null);
  const resolverRef = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback(
    (message: string, confirmLabel = "Confirmar", danger = false) =>
      new Promise<boolean>((resolve) => {
        resolverRef.current = resolve;
        setState({ message, confirmLabel, danger });
      }),
    [],
  );

  const settle = useCallback((value: boolean) => {
    resolverRef.current?.(value);
    resolverRef.current = null;
    setState(null);
  }, []);

  const dialog = state ? (
    <Modal onClose={() => settle(false)} panelClassName="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-sm text-neutral-800 dark:text-neutral-100">{state.message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          onClick={() => settle(false)}
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm transition hover:border-neutral-400 dark:border-neutral-700"
        >
          Cancelar
        </button>
        <button
          onClick={() => settle(true)}
          className={
            state.danger
              ? "rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-red-700"
              : "rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-blue-700"
          }
        >
          {state.confirmLabel}
        </button>
      </div>
    </Modal>
  ) : null;

  return { confirm, dialog };
}
